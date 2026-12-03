const mongoose = require('mongoose');
const Device = require('../models/Device');
const User = require('../models/User');
const { readEmail } = require('../utils/emailValidation');

exports.getInfo = (userId) => User.findById(userId).populate('createdDevice').populate('preferDevice');

exports.prepareEmailUpdate = async (userId, data) => {
    const update = { ...data };
    if (update.$unset && Object.prototype.hasOwnProperty.call(update.$unset, 'email')) {
        throw new Error('Email is required.');
    }
    if (update.$rename && (Object.prototype.hasOwnProperty.call(update.$rename, 'email') || Object.values(update.$rename).includes('email'))) {
        throw new Error('Change the email address directly.');
    }
    let fields = update;
    if (update.$set && Object.prototype.hasOwnProperty.call(update.$set, 'email')) {
        update.$set = { ...update.$set };
        fields = update.$set;
    }
    if (!Object.prototype.hasOwnProperty.call(fields, 'email')) {
        return update;
    }
    const user = await User.findById(userId);
    if (!user) {
        throw new Error('User not found.');
    }
    if (fields.email === user.email) {
        delete fields.email;
    } else {
        fields.email = readEmail(fields.email);
    }
    return update;
};
