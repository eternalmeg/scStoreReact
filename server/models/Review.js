const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Types.ObjectId,
        ref: 'User',
        required: true
    },
    device: {
        type: mongoose.Types.ObjectId,
        ref: 'Device',
        required: true
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    comment: {
        type: String,
        required: true,
        minLength: 3
    },
    imageUrl: {
        type: String,
        trim: true
    },
}, { timestamps: true });

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
