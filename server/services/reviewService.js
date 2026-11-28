const Review = require('../models/Review');
const Device = require('../models/Device');

exports.recalculateAverageRating = async (deviceId) => {
    const reviews = await Review.find({ device: deviceId });
    let averageRating = 0;
    if (reviews.length > 0) {
        averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    }

    return Device.findByIdAndUpdate(deviceId, {
        averageRating: Number(averageRating.toFixed(1))
    });
};
