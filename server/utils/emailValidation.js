const isEmail = require('validator/lib/isEmail');

function isValidEmail(value) {
    if (typeof value !== 'string') {
        return false;
    }
    return isEmail(value, { allow_utf8_local_part: false, blacklisted_chars: '"' });
}

function readEmail(value) {
    if (typeof value !== 'string' || !isValidEmail(value.trim())) {
        throw new Error('Enter a valid email address.');
    }
    return value.trim();
}

module.exports = { isValidEmail, readEmail };
