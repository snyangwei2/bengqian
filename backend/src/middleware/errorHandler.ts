import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '@/types/api';

// 自定义错误类
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public errorType: string;
  public field?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    errorType: string = 'INTERNAL_ERROR',
    field?: string
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.errorType = errorType;
    this.field = field;

    Error.captureStackTrace(this, this.constructor);
  }
}

// 验证错误
export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 400, 'VALIDATION_ERROR', field);
  }
}

// 未找到错误
export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

// 数据库错误
export class DatabaseError extends AppError {
  constructor(message: string) {
    super(message, 500, 'DATABASE_ERROR');
  }
}

// 缓存错误
export class CacheError extends AppError {
  constructor(message: string) {
    super(message, 500, 'CACHE_ERROR');
  }
}

// 错误处理中间件
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let errorType = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let field: string | undefined;

  // 处理自定义错误
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    errorType = error.errorType;
    message = error.message;
    field = error.field;
  }
  // 处理Mongoose验证错误
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    errorType = 'VALIDATION_ERROR';
    message = Object.values((error as any).errors).map((e: any) => e.message).join(', ');
  }
  // 处理Mongoose重复键错误
  else if (error.name === 'MongoServerError' && (error as any).code === 11000) {
    statusCode = 409;
    errorType = 'DUPLICATE_ERROR';
    message = 'Resource already exists';
    const keyValue = (error as any).keyValue;
    if (keyValue) {
      field = Object.keys(keyValue)[0];
      message = `${field} already exists`;
    }
  }
  // 处理Mongoose转换错误
  else if (error.name === 'CastError') {
    statusCode = 400;
    errorType = 'INVALID_ID';
    message = 'Invalid resource ID';
  }
  // 处理JSON解析错误
  else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400;
    errorType = 'INVALID_JSON';
    message = 'Invalid JSON format';
  }

  // 构建错误响应
  const errorResponse: ErrorResponse = {
    code: statusCode,
    message,
    error: {
      type: errorType,
      details: error.message,
      field,
    },
    timestamp: new Date().toISOString(),
  };

  // 开发环境显示完整错误堆栈
  if (process.env.NODE_ENV === 'development') {
    console.error('🔥 Error Details:', {
      message: error.message,
      stack: error.stack,
      statusCode,
      errorType,
      field,
    });
    (errorResponse.error as any).stack = error.stack;
  }

  res.status(statusCode).json(errorResponse);
};

// 404处理中间件
export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = new NotFoundError(`Route ${req.originalUrl} not found`);
  next(error);
};

// 异步错误捕获包装器
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}; 