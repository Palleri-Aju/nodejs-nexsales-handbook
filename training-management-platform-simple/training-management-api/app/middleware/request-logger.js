const { randomUUID } = require("node:crypto");
const logger = require("../configs/logger");

module.exports = (req, res, next) => {
    const requestId = req.get("X-Request-Id") ?? randomUUID();
    const startTime = process.hrtime.bigint();

    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    logger.info("HTTP request received", {
        requestId,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip
    });

    res.on("finish", () => {
        const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;
        const metadata = {
            requestId,
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: Number(durationMs.toFixed(2))
        };

        if (res.statusCode >= 500) {
            logger.error("HTTP request completed", metadata);
        } else if (res.statusCode >= 400) {
            logger.warn("HTTP request completed", metadata);
        } else {
            logger.info("HTTP request completed", metadata);
        }
    });

    next();
};
