const mongoose = require('mongoose');
const User = require('../models/User');
const Device = require('../models/Device');
const Order = require('../models/Order');

function checkoutError(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function readItems(items) {
    if (!Array.isArray(items) || items.length === 0) throw checkoutError('Cart is empty or invalid.');
    const ids = new Set();
    return items.map(item => {
        if (!item || typeof item.productId !== 'string' || !/^[a-f\d]{24}$/i.test(item.productId)) {
            throw checkoutError('Choose a valid product for every cart item.');
        }
        const productId = item.productId.toLowerCase();
        if (ids.has(productId)) throw checkoutError('Each product must appear only once in the cart.');
        if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
            throw checkoutError('Quantity must be a positive whole number.');
        }
        ids.add(productId);
        return { productId, quantity: item.quantity };
    });
}

function readDelivery(delivery, paymentMethod) {
    if (!delivery || typeof delivery !== 'object' || Array.isArray(delivery)) {
        throw checkoutError('Enter your delivery details.');
    }
    const fields = { fullName: [2, 100], phone: [9, 30], city: [2, 100], address: [5, 300] };
    const result = {};
    for (const [field, [min, max]] of Object.entries(fields)) {
        if (typeof delivery[field] !== 'string') throw checkoutError('Enter all delivery details.');
        const value = delivery[field].trim();
        if (value.length < min || value.length > max) {
            throw checkoutError('Check the name, phone, city and delivery address.');
        }
        result[field] = value;
    }
    if (paymentMethod !== 'cash') throw checkoutError('Only cash on delivery is supported.');
    return result;
}

function checkRepeatedOrder(order, items, delivery, paymentMethod) {
    const sameItems = order.items.length === items.length && items.every(item =>
        order.items.some(saved => String(saved.device) === item.productId && saved.quantity === item.quantity)
    );
    const sameDelivery = order.delivery && Object.keys(delivery).every(field => order.delivery[field] === delivery[field]);
    if (!sameItems || !sameDelivery || order.paymentMethod !== paymentMethod) {
        throw checkoutError('This checkout was already completed with different details.', 409);
    }
    return order;
}

exports.checkout = async (userId, body = {}) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw checkoutError('Invalid checkout details.');
    const localCart = Object.prototype.hasOwnProperty.call(body, 'items');
    let requestedItems;
    let delivery;
    let requestId;
    if (localCart) {
        requestedItems = readItems(body.items);
        delivery = readDelivery(body.delivery, body.paymentMethod);
        if (body.requestId !== undefined) {
            if (typeof body.requestId !== 'string' || !/^[a-z\d-]{16,100}$/i.test(body.requestId)) {
                throw checkoutError('Invalid checkout request. Please try again.');
            }
            requestId = body.requestId;
        }
    }

    if (requestId) await Order.init();
    try {
        return await mongoose.connection.transaction(async session => {
            const user = await User.findById(userId).session(session);
            if (!user) throw checkoutError('Account not found.', 404);
            let items = requestedItems;
            if (!localCart) {
                items = readItems(user.cart.map(item => ({ productId: String(item.device), quantity: item.quantity })));
            }
            if (requestId) {
                const existing = await Order.findOne({ user: userId, requestId }).session(session);
                if (existing) return checkRepeatedOrder(existing, items, delivery, body.paymentMethod);
            }

            const orderItems = [];
            let totalCents = 0;
            for (const item of items) {
                const device = await Device.findById(item.productId).session(session);
                if (!device) throw checkoutError('A product in your cart is no longer available.');
                if (device.quantity < item.quantity) {
                    throw checkoutError(`Not enough stock for ${device.brand} ${device.model}`);
                }
                const lineCents = Math.round(device.price * 100) * item.quantity;
                if (!Number.isSafeInteger(lineCents) || lineCents < 0 || !Number.isSafeInteger(totalCents + lineCents)) {
                    throw checkoutError('The order total could not be calculated.');
                }
                totalCents += lineCents;
                orderItems.push({ device: device._id, quantity: item.quantity });
            }

            for (const item of items) {
                const result = await Device.updateOne(
                    { _id: item.productId, quantity: { $gte: item.quantity } },
                    { $inc: { quantity: -item.quantity } },
                    { session }
                );
                if (result.modifiedCount !== 1) throw checkoutError('Stock changed. Please check your cart and try again.', 409);
            }

            const orderData = { user: userId, items: orderItems, totalPrice: totalCents / 100 };
            if (localCart) {
                orderData.delivery = delivery;
                orderData.paymentMethod = body.paymentMethod;
                if (requestId) orderData.requestId = requestId;
            }
            const [order] = await Order.create([orderData], { session });
            if (!localCart) {
                await User.updateOne({ _id: userId }, { $set: { cart: [] } }, { session });
            }
            return order;
        }, { readPreference: 'primary', readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    } catch (error) {
        if (error.code === 11000 && requestId) {
            const existing = await Order.findOne({ user: userId, requestId });
            if (existing) return checkRepeatedOrder(existing, requestedItems, delivery, body.paymentMethod);
        }
        throw error;
    }
};
