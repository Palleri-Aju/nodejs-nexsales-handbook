const { UnauthorizedError } = require("../lib/errors");
const { verifyToken } = require("../utils/jwt");

module.exports = (req, res, next) => {
    const authorizationHeader = req.get("Authorization");

    if (!authorizationHeader) {
        return next(new UnauthorizedError("Authentication required."));
    }

    const [scheme, token, extraPart] = authorizationHeader.split(" ");
    if (scheme !== "Bearer" || !token || extraPart) {
        return next(new UnauthorizedError("Invalid authorization header."));
    }

    try {
        req.user = verifyToken(token);
        return next();
    } catch (error) {
        return next(new UnauthorizedError("Invalid or expired token."));
    }
};
