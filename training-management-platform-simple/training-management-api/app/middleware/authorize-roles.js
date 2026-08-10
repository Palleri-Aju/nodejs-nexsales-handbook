const { ForbiddenError } = require("../lib/errors");
const logger = require("../configs/logger");

const authorizeRoles =
    (...allowedRoles) =>
    (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            const error = new ForbiddenError();

            logger.warn("Authorization rejected", {
                requestId: req.requestId,
                userId: req.user?.userId,
                role: req.user?.role,
                method: req.method,
                path: req.originalUrl,
                allowedRoles
            });

            error.isLogged = true;
            return next(error);
        }

        return next();
    };

module.exports = authorizeRoles;
