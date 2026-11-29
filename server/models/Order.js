const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true, minLength: 2, maxLength: 100 },
    phone: { type: String, required: true, trim: true, minLength: 9, maxLength: 30 },
    city: { type: String, required: true, trim: true, minLength: 2, maxLength: 100 },
    address: { type: String, required: true, trim: true, minLength: 5, maxLength: 300 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Types.ObjectId,
        ref: 'User',
        required: true
    },

    items: [{
        device: {
            type: mongoose.Types.ObjectId,
            ref: 'Device',
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        }
    }],

    totalPrice: {
        type: Number,
        required: true
    },

    delivery: {
        type: deliverySchema,
        default: undefined
    },

    paymentMethod: {
        type: String,
        enum: ['cash']
    },

    requestId: {
        type: String,
        maxLength: 100
    },

    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'cancelled'],
        default: 'pending'
    }

}, { timestamps: true });

orderSchema.index({ user: 1, requestId: 1 }, {
    unique: true,
    partialFilterExpression: { requestId: { $type: 'string' } }
});

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
