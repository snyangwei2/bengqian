"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupApiMiddleware = exports.getApiStatistics = exports.statisticsMiddleware = exports.bodySizeLimitMiddleware = exports.healthCheckMiddleware = exports.securityHeadersMiddleware = exports.responseFormatterMiddleware = exports.rateLimitMiddleware = exports.clientInfoMiddleware = exports.performanceMiddleware = exports.requestIdMiddleware = exports.apiVersionMiddleware = void 0;
const perf_hooks_1 = require("perf_hooks");
const apiVersionMiddleware = (req, res, next) => {
    const apiVersion = req.headers['x-api-version'] ||
        req.query.version ||
        'v1.0';
    req.apiVersion = apiVersion;
    res.setHeader('X-API-Version', apiVersion);
    res.setHeader('X-API-Server', 'bengqian-api');
    next();
};
exports.apiVersionMiddleware = apiVersionMiddleware;
const requestIdMiddleware = (req, res, next) => {
    const requestId = req.headers['x-request-id'] ||
        `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    req.requestId = requestId;
    res.setHeader('X-Request-ID', requestId);
    next();
};
exports.requestIdMiddleware = requestIdMiddleware;
const performanceMiddleware = (req, res, next) => {
    req.startTime = perf_hooks_1.performance.now();
    res.on('finish', () => {
        if (req.startTime) {
            const duration = perf_hooks_1.performance.now() - req.startTime;
            const statusCode = res.statusCode;
            console.log(`📊 [${req.requestId}] ${req.method} ${req.originalUrl} - ${statusCode} - ${duration.toFixed(2)}ms`);
            res.setHeader('X-Response-Time', `${duration.toFixed(2)}ms`);
            if (duration > 1000) {
                console.warn(`⚠️ 慢请求警告: ${req.method} ${req.originalUrl} - ${duration.toFixed(2)}ms`);
            }
        }
    });
    next();
};
exports.performanceMiddleware = performanceMiddleware;
const clientInfoMiddleware = (req, res, next) => {
    req.clientInfo = {
        userAgent: req.headers['user-agent'],
        ip: req.ip || req.connection.remoteAddress,
        language: req.headers['accept-language']?.split(',')[0]?.trim()
    };
    next();
};
exports.clientInfoMiddleware = clientInfoMiddleware;
const requestCounts = new Map();
const rateLimitMiddleware = (options = {}) => {
    const { windowMs = 15 * 60 * 1000, maxRequests = 100, message = 'Too many requests, please try again later' } = options;
    return (req, res, next) => {
        const clientId = req.clientInfo?.ip || 'unknown';
        const now = Date.now();
        let clientRecord = requestCounts.get(clientId);
        if (!clientRecord || now > clientRecord.resetTime) {
            clientRecord = {
                count: 0,
                resetTime: now + windowMs
            };
            requestCounts.set(clientId, clientRecord);
        }
        clientRecord.count++;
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
exports.rateLimitMiddleware = rateLimitMiddleware;
const responseFormatterMiddleware = (req, res, next) => {
    const originalJson = res.json;
    res.json = function (data) {
        if (data && typeof data === 'object' && 'code' in data) {
            return originalJson.call(this, data);
        }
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
exports.responseFormatterMiddleware = responseFormatterMiddleware;
const securityHeadersMiddleware = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
};
exports.securityHeadersMiddleware = securityHeadersMiddleware;
const healthCheckMiddleware = (req, res, next) => {
    if (req.path === '/health') {
        req.startTime = perf_hooks_1.performance.now();
    }
    next();
};
exports.healthCheckMiddleware = healthCheckMiddleware;
const bodySizeLimitMiddleware = (limit = '10mb') => {
    return (req, res, next) => {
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
exports.bodySizeLimitMiddleware = bodySizeLimitMiddleware;
const apiStats = {
    totalRequests: 0,
    requestsByEndpoint: new Map(),
    requestsByMethod: new Map(),
    errorCount: 0,
    averageResponseTime: 0,
    responseTimes: []
};
const statisticsMiddleware = (req, res, next) => {
    apiStats.totalRequests++;
    const endpoint = `${req.method} ${req.route?.path || req.path}`;
    apiStats.requestsByEndpoint.set(endpoint, (apiStats.requestsByEndpoint.get(endpoint) || 0) + 1);
    apiStats.requestsByMethod.set(req.method, (apiStats.requestsByMethod.get(req.method) || 0) + 1);
    res.on('finish', () => {
        if (req.startTime) {
            const duration = perf_hooks_1.performance.now() - req.startTime;
            apiStats.responseTimes.push(duration);
            if (apiStats.responseTimes.length > 1000) {
                apiStats.responseTimes = apiStats.responseTimes.slice(-1000);
            }
            apiStats.averageResponseTime = apiStats.responseTimes.reduce((sum, time) => sum + time, 0) / apiStats.responseTimes.length;
            if (res.statusCode >= 400) {
                apiStats.errorCount++;
            }
        }
    });
    next();
};
exports.statisticsMiddleware = statisticsMiddleware;
const getApiStatistics = () => {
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
exports.getApiStatistics = getApiStatistics;
const setupApiMiddleware = (app) => {
    app.use(exports.requestIdMiddleware);
    app.use(exports.clientInfoMiddleware);
    app.use(exports.apiVersionMiddleware);
    app.use(exports.securityHeadersMiddleware);
    app.use(exports.performanceMiddleware);
    app.use(exports.statisticsMiddleware);
    app.use(exports.healthCheckMiddleware);
    if (process.env.ENABLE_RATE_LIMIT === 'true') {
        app.use((0, exports.rateLimitMiddleware)({
            windowMs: 15 * 60 * 1000,
            maxRequests: 100,
            message: 'Too many requests from this IP, please try again later'
        }));
    }
    console.log('🔧 API中间件已配置完成');
};
exports.setupApiMiddleware = setupApiMiddleware;
//# sourceMappingURL=apiMiddleware.js.map