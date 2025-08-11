"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.asyncHandler = exports.notFoundHandler = exports.errorHandler = exports.CacheError = exports.DatabaseError = exports.NotFoundError = exports.ValidationError = exports.AppError = void 0;
class AppError extends Error {
    constructor(message, statusCode = 500, errorType = 'INTERNAL_ERROR', field) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        this.errorType = errorType;
        this.field = field;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message, field) {
        super(message, 400, 'VALIDATION_ERROR', field);
    }
}
exports.ValidationError = ValidationError;
class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404, 'NOT_FOUND');
    }
}
exports.NotFoundError = NotFoundError;
class DatabaseError extends AppError {
    constructor(message) {
        super(message, 500, 'DATABASE_ERROR');
    }
}
exports.DatabaseError = DatabaseError;
class CacheError extends AppError {
    constructor(message) {
        super(message, 500, 'CACHE_ERROR');
    }
}
exports.CacheError = CacheError;
const errorHandler = (error, req, res, next) => {
    let statusCode = 500;
    let errorType = 'INTERNAL_ERROR';
    let message = 'Internal server error';
    let field;
    if (error instanceof AppError) {
        statusCode = error.statusCode;
        errorType = error.errorType;
        message = error.message;
        field = error.field;
    }
    else if (error.name === 'ValidationError') {
        statusCode = 400;
        errorType = 'VALIDATION_ERROR';
        message = Object.values(error.errors).map((e) => e.message).join(', ');
    }
    else if (error.name === 'MongoServerError' && error.code === 11000) {
        statusCode = 409;
        errorType = 'DUPLICATE_ERROR';
        message = 'Resource already exists';
        const keyValue = error.keyValue;
        if (keyValue) {
            field = Object.keys(keyValue)[0];
            message = `${field} already exists`;
        }
    }
    else if (error.name === 'CastError') {
        statusCode = 400;
        errorType = 'INVALID_ID';
        message = 'Invalid resource ID';
    }
    else if (error instanceof SyntaxError && 'body' in error) {
        statusCode = 400;
        errorType = 'INVALID_JSON';
        message = 'Invalid JSON format';
    }
    const errorResponse = {
        code: statusCode,
        message,
        error: {
            type: errorType,
            details: error.message,
            field,
        },
        timestamp: new Date().toISOString(),
    };
    if (process.env.NODE_ENV === 'development') {
        console.error('🔥 Error Details:', {
            message: error.message,
            stack: error.stack,
            statusCode,
            errorType,
            field,
        });
        errorResponse.error.stack = error.stack;
    }
    res.status(statusCode).json(errorResponse);
};
exports.errorHandler = errorHandler;
const notFoundHandler = (req, res, next) => {
    const error = new NotFoundError(`Route ${req.originalUrl} not found`);
    next(error);
};
exports.notFoundHandler = notFoundHandler;
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
exports.asyncHandler = asyncHandler;
//# sourceMappingURL=errorHandler.js.map