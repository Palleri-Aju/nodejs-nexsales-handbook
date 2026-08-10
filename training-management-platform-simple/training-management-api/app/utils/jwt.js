const jwt = require("jsonwebtoken");

const getJwtSettings = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured.");
    }

    return {
        secret: process.env.JWT_SECRET,
        expiresIn: process.env.JWT_EXPIRES_IN || "1h"
    };
};

const generateToken = (payload) => {
    const { secret, expiresIn } = getJwtSettings();
    return jwt.sign(payload, secret, { expiresIn });
};

const verifyToken = (token) => {
    const { secret } = getJwtSettings();
    return jwt.verify(token, secret);
};

module.exports = { generateToken, verifyToken };
