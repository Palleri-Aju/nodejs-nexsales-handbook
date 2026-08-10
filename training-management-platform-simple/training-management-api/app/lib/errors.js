class AppError extends Error {
    constructor(statusCode, code, message, details = []) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}
class BadRequestError extends AppError {
    constructor(message = "Invalid request.", details = []) {
        super(400, "INVALID_REQUEST", message, details);
    }
}
class NotFoundError extends AppError {
    constructor(message = "Resource not found.") {
        super(404, "NOT_FOUND", message);
    }
}
class ConflictError extends AppError {
    constructor(message) {
        super(409, "CONFLICT", message);
    }
}
class UnauthorizedError extends AppError {
    constructor(message = "Authentication required.") {
        super(401, "UNAUTHORIZED", message);
    }
}
class ForbiddenError extends AppError {
    constructor(message = "You do not have permission to perform this action.") {
        super(403, "FORBIDDEN", message);
    }
}
module.exports = {
    AppError,
    BadRequestError,
    NotFoundError,
    ConflictError,
    UnauthorizedError,
    ForbiddenError
};
