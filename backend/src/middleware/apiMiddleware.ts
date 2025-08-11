import { Request, Response, NextFunction } from 'express';
import { performance } from 'perf_hooks';

// 扩展Request类型以包含自定义属性
declare global {
  namespace Express {
    interface Request {
      startTime?: number;
      requestId?: string;
      apiVersion?: string;
      clientInfo?: {
        userAgent?: string;
        ip?: string;
        language?: string;
      };
    }
  }
}

// API版本控制中间件
export const apiVersionMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 从请求头获取API版本
  const apiVersion = req.headers['x-api-version'] as string || 
                    req.query.version as string || 
                    'v1.0';
  
  req.apiVersion = apiVersion;
  
  // 设置响应头
  res.setHeader('X-API-Version', apiVersion);
  res.setHeader('X-API-Server', 'bengqian-api');
  
  next();
};

// 请求ID生成中间件
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 生成唯一请求ID
  const requestId = req.headers['x-request-id'] as string || 
                   `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  
  next();
};

// 性能监控中间件
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction) => {
  req.startTime = performance.now();
  
  // 监听响应结束事件
  res.on('finish', () => {
    if (req.startTime) {
      const duration = performance.now() - req.startTime;
      const statusCode = res.statusCode;
      
      // 记录性能日志
      console.log(`📊 [${req.requestId}] ${req.method} ${req.originalUrl} - ${statusCode} - ${duration.toFixed(2)}ms`);
      
      // 设置性能响应头
      res.setHeader('X-Response-Time', `${duration.toFixed(2)}ms`);
      
      // 性能警告
      if (duration > 1000) {
        console.warn(`⚠️ 慢请求警告: ${req.method} ${req.originalUrl} - ${duration.toFixed(2)}ms`);
      }
    }
  });
  
  next();
};

// 客户端信息收集中间件
export const clientInfoMiddleware = (req: Request, res: Response, next: NextFunction) => {
  req.clientInfo = {
    userAgent: req.headers['user-agent'],
    ip: req.ip || req.connection.remoteAddress,
    language: req.headers['accept-language']?.split(',')[0]?.trim()
  };
  
  next();
};

// API限流中间件（简单实现）
const requestCounts = new Map<string, { count: number; resetTime: number }>();

export const rateLimitMiddleware = (options: {
  windowMs?: number;
  maxRequests?: number;
  message?: string;
} = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15分钟
    maxRequests = 100,
    message = 'Too many requests, please try again later'
  } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.clientInfo?.ip || 'unknown';
    const now = Date.now();
    
    // 获取或创建客户端请求记录
    let clientRecord = requestCounts.get(clientId);
    
    if (!clientRecord || now > clientRecord.resetTime) {
      // 创建新记录或重置过期记录
      clientRecord = {
        count: 0,
        resetTime: now + windowMs
      };
      requestCounts.set(clientId, clientRecord);
    }
    
    clientRecord.count++;
    
    // 设置限流响应头
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - clientRecord.count));
    res.setHeader('X-RateLimit-Reset', new Date(clientRecord.resetTime).toISOString());
    
    if (clientRecord.count > maxRequests) {
      return res.status(429).json({
        code: 429,
        message,
        error: {
          type: 'RATE_LIMIT_EXCEEDED',
          details: `Maximum ${maxRequests} requests per ${windowMs / 1000}s exceeded`
        },
        timestamp: new Date().toISOString()
      });
    }
    
    next();
  };
};

// API响应格式化中间件
export const responseFormatterMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 保存原始的json方法
  const originalJson = res.json;
  
  // 重写json方法以添加统一的响应格式
  res.json = function(data: any) {
    // 如果数据已经包含code字段，说明是标准格式，直接返回
    if (data && typeof data === 'object' && 'code' in data) {
      return originalJson.call(this, data);
    }
    
    // 否则包装成标准格式
    const standardResponse = {
      code: res.statusCode,
      message: res.statusCode === 200 ? 'Success' : 'Error',
      data,
      timestamp: new Date().toISOString(),
      requestId: req.requestId
    };
    
    return originalJson.call(this, standardResponse);
  };
  
  next();
};

// 安全头中间件
export const securityHeadersMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 设置安全相关的响应头
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // 开发环境不设置HSTS
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
};

// API健康检查中间件
export const healthCheckMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 为健康检查端点添加额外信息
  if (req.path === '/health') {
    req.startTime = performance.now();
  }
  
  next();
};

// 请求体大小限制中间件
export const bodySizeLimitMiddleware = (limit: string = '10mb') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = req.headers['content-length'];
    
    if (contentLength) {
      const sizeInMB = parseInt(contentLength) / (1024 * 1024);
      const limitInMB = parseFloat(limit.replace('mb', ''));
      
      if (sizeInMB > limitInMB) {
        return res.status(413).json({
          code: 413,
          message: 'Request body too large',
          error: {
            type: 'PAYLOAD_TOO_LARGE',
            details: `Request body size ${sizeInMB.toFixed(2)}MB exceeds limit of ${limitInMB}MB`
          },
          timestamp: new Date().toISOString()
        });
      }
    }
    
    next();
  };
};

// API统计中间件
const apiStats = {
  totalRequests: 0,
  requestsByEndpoint: new Map<string, number>(),
  requestsByMethod: new Map<string, number>(),
  errorCount: 0,
  averageResponseTime: 0,
  responseTimes: [] as number[]
};

export const statisticsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // 增加总请求数
  apiStats.totalRequests++;
  
  // 统计端点访问次数
  const endpoint = `${req.method} ${req.route?.path || req.path}`;
  apiStats.requestsByEndpoint.set(endpoint, (apiStats.requestsByEndpoint.get(endpoint) || 0) + 1);
  
  // 统计HTTP方法使用次数
  apiStats.requestsByMethod.set(req.method, (apiStats.requestsByMethod.get(req.method) || 0) + 1);
  
  // 监听响应结束事件以统计响应时间和错误
  res.on('finish', () => {
    if (req.startTime) {
      const duration = performance.now() - req.startTime;
      
      // 记录响应时间
      apiStats.responseTimes.push(duration);
      
      // 只保留最近1000次请求的响应时间
      if (apiStats.responseTimes.length > 1000) {
        apiStats.responseTimes = apiStats.responseTimes.slice(-1000);
      }
      
      // 计算平均响应时间
      apiStats.averageResponseTime = apiStats.responseTimes.reduce((sum, time) => sum + time, 0) / apiStats.responseTimes.length;
      
      // 统计错误数
      if (res.statusCode >= 400) {
        apiStats.errorCount++;
      }
    }
  });
  
  next();
};

// 获取API统计信息的函数
export const getApiStatistics = () => {
  return {
    totalRequests: apiStats.totalRequests,
    errorCount: apiStats.errorCount,
    errorRate: apiStats.totalRequests > 0 ? (apiStats.errorCount / apiStats.totalRequests * 100).toFixed(2) + '%' : '0%',
    averageResponseTime: apiStats.averageResponseTime.toFixed(2) + 'ms',
    requestsByEndpoint: Object.fromEntries(apiStats.requestsByEndpoint),
    requestsByMethod: Object.fromEntries(apiStats.requestsByMethod),
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    nodeVersion: process.version
  };
};

// 组合中间件
export const setupApiMiddleware = (app: any) => {
  // 按顺序应用中间件
  app.use(requestIdMiddleware);
  app.use(clientInfoMiddleware);
  app.use(apiVersionMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(performanceMiddleware);
  app.use(statisticsMiddleware);
  app.use(healthCheckMiddleware);
  
  // 可选的限流中间件（可以根据需要启用）
  if (process.env.ENABLE_RATE_LIMIT === 'true') {
    app.use(rateLimitMiddleware({
      windowMs: 15 * 60 * 1000, // 15分钟
      maxRequests: 100,
      message: 'Too many requests from this IP, please try again later'
    }));
  }
  
  console.log('🔧 API中间件已配置完成');
}; 