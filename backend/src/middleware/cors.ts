import cors from 'cors';
import { Request, Response, NextFunction } from 'express';

// CORS配置
const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // 允许的源
    const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(',');
    
    // 开发环境允许所有源
    if (process.env.NODE_ENV === 'development') {
      callback(null, true);
      return;
    }
    
    // 检查源是否在允许列表中
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: (process.env.CORS_METHODS || 'GET,POST,PUT,DELETE,OPTIONS').split(',') as cors.CorsOptions['methods'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Accept-Language',
    'X-Forwarded-For',
    'User-Agent',
  ],
  credentials: process.env.CORS_CREDENTIALS === 'true',
  maxAge: 86400, // 24小时
};

// 导出CORS中间件
export const corsMiddleware = cors(corsOptions);

// 预检请求处理
export const handlePreflight = (req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Methods', Array.isArray(corsOptions.methods) ? corsOptions.methods.join(',') : corsOptions.methods);
    res.header('Access-Control-Allow-Headers', Array.isArray(corsOptions.allowedHeaders) ? corsOptions.allowedHeaders.join(',') : corsOptions.allowedHeaders?.toString());
    res.header('Access-Control-Allow-Credentials', corsOptions.credentials ? 'true' : 'false');
    res.header('Access-Control-Max-Age', corsOptions.maxAge?.toString());
    res.sendStatus(204);
  } else {
    next();
  }
};

export default corsMiddleware; 