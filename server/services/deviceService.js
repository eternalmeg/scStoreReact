
const Device = require("../models/Device");

exports.getLatest = () => {
    return Device.find().sort({ createdAt: -1 }).limit(3);
};

exports.getAll = () => {
    return Device.find();
};

exports.getCatalog = async ({ page, search, category, sort }) => {
    const pageSize = 20;
    const filter = {};
    if (category) {
        filter.category = category;
    }
    if (search) {
        const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$expr = {
            $regexMatch: {
                input: {
                    $concat: [
                        { $ifNull: ["$brand", ""] }, " ",
                        { $ifNull: ["$model", ""] }, " ",
                        { $ifNull: ["$category", ""] }, " ",
                        { $ifNull: ["$shortDescription", ""] }, " ",
                        { $ifNull: ["$description", ""] }
                    ]
                },
                regex: { $literal: pattern },
                options: "i"
            }
        };
    }
    let order = { _id: -1 };
    if (sort === "priceAscending") {
        order = { price: 1, _id: 1 };
    } else if (sort === "priceDescending") {
        order = { price: -1, _id: 1 };
    }
    const [items, total, categories] = await Promise.all([
        Device.find(filter).sort(order).skip((page - 1) * pageSize).limit(pageSize),
        Device.countDocuments(filter),
        Device.distinct("category")
    ]);
    const totalPages = Math.ceil(total / pageSize);
    return { items, page, pageSize, total, totalPages, hasMore: page < totalPages, categories };
};

exports.getById = (id) => {
    return Device.findById(id)
        .populate({
            path: "reviewList",
            populate: {
                path: "user",
                select: "firstName lastName avatarUrl"
            }
        });
};


exports.create = (data) => {
    return Device.create(data);
};

exports.update = (id, data) => {
    return Device.findByIdAndUpdate(id, data, { new: true, runValidators: true });
};

exports.remove = (id) => {
    return Device.findByIdAndDelete(id);
};

exports.search = (query) => {
    const regex = new RegExp(query, "i"); // i = ignore case

    return Device.find({
        $or: [
            { brand: regex },
            { model: regex },
            { sku: regex },
            { shortDescription: regex },
            { description: regex }
        ]
    });
};

