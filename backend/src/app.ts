import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { connectMongoDB, connectRedis, closeDatabaseConnections } from '@/config/database';
import { corsMiddleware, handlePreflight } from '@/middleware/cors';
import { errorHandler, notFoundHandler } from '@/middleware/errorHandler';
import { setupApiMiddleware, getApiStatistics } from '@/middleware/apiMiddleware';

// 导入路由
import fortuneRoutes from '@/routes/fortune';
import productsRoutes from '@/routes/products';
import i18nRoutes from '@/routes/i18n';

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 全局变量
let redisClient: any = null;

// 基础中间件
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS处理
app.use(handlePreflight);
app.use(corsMiddleware);

// API中间件
setupApiMiddleware(app);

// 健康检查端点
app.get('/health', async (req, res) => {
  try {
    const { checkDatabaseHealth } = await import('@/config/database');
    const health = await checkDatabaseHealth(redisClient);
    const apiStats = getApiStatistics();
    
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services: health,
      statistics: apiStats,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
    });
  }
});

// API路由
const apiPrefix = process.env.API_PREFIX || '/api';
app.use(`${apiPrefix}/fortune`, fortuneRoutes);
app.use(`${apiPrefix}/products`, productsRoutes);
app.use(`${apiPrefix}/admin/products`, productsRoutes); // 管理接口
app.use(`${apiPrefix}/i18n`, i18nRoutes);

// 根路径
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

// 错误处理中间件
app.use(notFoundHandler);
app.use(errorHandler);

// 启动服务器
async function startServer() {
  try {
    // 连接数据库（开发环境可选）
    console.log('🔄 正在连接数据库...');
    try {
      await connectMongoDB();
      console.log('✅ MongoDB连接成功');
    } catch (error: any) {
      console.warn('⚠️ MongoDB连接失败，继续启动服务器（仅演示模式）:', error.message);
    }
    
    try {
      redisClient = await connectRedis();
    } catch (error: any) {
      console.warn('⚠️ Redis连接失败，继续启动服务器（仅演示模式）:', error.message);
    }

    // 启动HTTP服务器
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

    // 优雅关闭处理
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n🔄 收到${signal}信号，正在优雅关闭服务器...`);
      
      server.close(async () => {
        console.log('🔄 HTTP服务器已关闭');
        
        try {
          await closeDatabaseConnections(redisClient);
          console.log('✅ 所有连接已关闭，服务器已安全退出');
          process.exit(0);
        } catch (error) {
          console.error('❌ 关闭数据库连接时出错:', error);
          process.exit(1);
        }
      });

      // 强制退出超时
      setTimeout(() => {
        console.error('❌ 强制退出：优雅关闭超时');
        process.exit(1);
      }, 10000);
    };

    // 监听退出信号
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // 监听未捕获的异常
    process.on('uncaughtException', (error) => {
      console.error('❌ 未捕获的异常:', error);
      gracefulShutdown('uncaughtException');
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ 未处理的Promise拒绝:', reason, 'at:', promise);
      gracefulShutdown('unhandledRejection');
    });

  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 启动服务器
if (require.main === module) {
  startServer();
}

export default app; 