"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = require("@/config/database");
const cors_1 = require("@/middleware/cors");
const errorHandler_1 = require("@/middleware/errorHandler");
const apiMiddleware_1 = require("@/middleware/apiMiddleware");
const fortune_1 = __importDefault(require("@/routes/fortune"));
const products_1 = __importDefault(require("@/routes/products"));
const i18n_1 = __importDefault(require("@/routes/i18n"));
dotenv_1.default.config();
const app = (0, express_1.default)();
let redisClient = null;
app.use((0, helmet_1.default)({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));
app.use((0, morgan_1.default)(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
app.use(cors_1.handlePreflight);
app.use(cors_1.corsMiddleware);
(0, apiMiddleware_1.setupApiMiddleware)(app);
app.get('/health', async (req, res) => {
    try {
        const { checkDatabaseHealth } = await Promise.resolve().then(() => __importStar(require('@/config/database')));
        const health = await checkDatabaseHealth(redisClient);
        const apiStats = (0, apiMiddleware_1.getApiStatistics)();
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || '1.0.0',
            environment: process.env.NODE_ENV || 'development',
            services: health,
            statistics: apiStats,
        });
    }
    catch (error) {
        res.status(500).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            error: 'Health check failed',
        });
    }
});
const apiPrefix = process.env.API_PREFIX || '/api';
app.use(`${apiPrefix}/fortune`, fortune_1.default);
app.use(`${apiPrefix}/products`, products_1.default);
app.use(`${apiPrefix}/admin/products`, products_1.default);
app.use(`${apiPrefix}/i18n`, i18n_1.default);
app.get('/', (req, res) => {
    res.json({
        name: 'bengqian.com API',
        version: '1.0.0',
        description: '今日运势查询平台后端API服务',
        endpoints: {
            health: '/health',
            fortune: {
                calculate: `${apiPrefix}/fortune/calculate`,
                detail: `${apiPrefix}/fortune/:fortuneId`,
                history: `${apiPrefix}/fortune/history/:userId`,
                stats: `${apiPrefix}/fortune/stats/:userId`,
                batchCalculate: `${apiPrefix}/fortune/batch-calculate`
            },
            products: {
                list: `${apiPrefix}/products`,
                detail: `${apiPrefix}/products/:productId`,
                categories: `${apiPrefix}/products/categories`,
                search: `${apiPrefix}/products/search`,
                recommend: `${apiPrefix}/products/recommend/:fortuneId`
            },
            i18n: {
                translations: `${apiPrefix}/i18n/translations/:language`,
                languages: `${apiPrefix}/i18n/languages`,
                namespaces: `${apiPrefix}/i18n/namespaces`,
                namespace: `${apiPrefix}/i18n/translations/:language/:namespace`
            },
            admin: {
                productsReload: `${apiPrefix}/admin/products/reload`,
                i18nReload: `${apiPrefix}/i18n/reload`,
                i18nUpdate: `${apiPrefix}/i18n/update`
            }
        },
        documentation: 'https://github.com/bengqian/api-docs',
    });
});
app.use(errorHandler_1.notFoundHandler);
app.use(errorHandler_1.errorHandler);
async function startServer() {
    try {
        console.log('🔄 正在连接数据库...');
        try {
            await (0, database_1.connectMongoDB)();
            console.log('✅ MongoDB连接成功');
        }
        catch (error) {
            console.warn('⚠️ MongoDB连接失败，继续启动服务器（仅演示模式）:', error.message);
        }
        try {
            redisClient = await (0, database_1.connectRedis)();
        }
        catch (error) {
            console.warn('⚠️ Redis连接失败，继续启动服务器（仅演示模式）:', error.message);
        }
        const port = parseInt(process.env.PORT || '3001');
        const host = process.env.HOST || 'localhost';
        const server = app.listen(port, host, () => {
            console.log('🚀 bengqian.com API服务器启动成功!');
            console.log(`📍 地址: http://${host}:${port}`);
            console.log(`🔗 主要API端点:`);
            console.log(`   运势计算: POST http://${host}:${port}${apiPrefix}/fortune/calculate`);
            console.log(`   商品列表: GET  http://${host}:${port}${apiPrefix}/products`);
            console.log(`   商品推荐: GET  http://${host}:${port}${apiPrefix}/products/recommend/:fortuneId`);
            console.log(`   翻译内容: GET  http://${host}:${port}${apiPrefix}/i18n/translations/:language`);
            console.log(`   用户历史: GET  http://${host}:${port}${apiPrefix}/fortune/history/:userId`);
            console.log(`🏥 健康检查: http://${host}:${port}/health`);
            console.log('✅ 后端API现在可以接收前端请求了!');
        });
        const gracefulShutdown = async (signal) => {
            console.log(`\n🔄 收到${signal}信号，正在优雅关闭服务器...`);
            server.close(async () => {
                console.log('🔄 HTTP服务器已关闭');
                try {
                    await (0, database_1.closeDatabaseConnections)(redisClient);
                    console.log('✅ 所有连接已关闭，服务器已安全退出');
                    process.exit(0);
                }
                catch (error) {
                    console.error('❌ 关闭数据库连接时出错:', error);
                    process.exit(1);
                }
            });
            setTimeout(() => {
                console.error('❌ 强制退出：优雅关闭超时');
                process.exit(1);
            }, 10000);
        };
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        process.on('uncaughtException', (error) => {
            console.error('❌ 未捕获的异常:', error);
            gracefulShutdown('uncaughtException');
        });
        process.on('unhandledRejection', (reason, promise) => {
            console.error('❌ 未处理的Promise拒绝:', reason, 'at:', promise);
            gracefulShutdown('unhandledRejection');
        });
    }
    catch (error) {
        console.error('❌ 服务器启动失败:', error);
        process.exit(1);
    }
}
if (require.main === module) {
    startServer();
}
exports.default = app;
//# sourceMappingURL=app.js.map