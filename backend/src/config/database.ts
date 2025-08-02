import mongoose from 'mongoose';
import { createClient } from 'redis';

// MongoDB连接配置
export const connectMongoDB = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bengqian_dev';
    
    await mongoose.connect(mongoUri, {
      dbName: process.env.MONGODB_DB_NAME || 'bengqian_dev',
    });

    console.log('✅ MongoDB连接成功');
    
    // 监听连接事件
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB连接错误:', error);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB连接断开');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB重新连接成功');
    });

  } catch (error) {
    console.error('❌ MongoDB连接失败:', error);
    process.exit(1);
  }
};

// Redis连接配置
export const connectRedis = async () => {
  try {
    const redisClient = createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
      password: process.env.REDIS_PASSWORD || undefined,
      database: parseInt(process.env.REDIS_DB || '0'),
    });

    redisClient.on('error', (error) => {
      console.error('❌ Redis连接错误:', error);
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis连接成功');
    });

    redisClient.on('ready', () => {
      console.log('✅ Redis准备就绪');
    });

    redisClient.on('end', () => {
      console.warn('⚠️ Redis连接结束');
    });

    await redisClient.connect();
    return redisClient;

  } catch (error) {
    console.error('❌ Redis连接失败:', error);
    console.warn('⚠️ 继续运行，但缓存功能将不可用');
    return null;
  }
};

// 数据库健康检查
export const checkDatabaseHealth = async (redisClient: any) => {
  const health = {
    mongodb: false,
    redis: false,
    timestamp: new Date().toISOString(),
  };

  // 检查MongoDB
  try {
    await mongoose.connection.db?.admin().ping();
    health.mongodb = true;
  } catch (error) {
    console.error('MongoDB健康检查失败:', error);
  }

  // 检查Redis
  try {
    if (redisClient) {
      await redisClient.ping();
      health.redis = true;
    }
  } catch (error) {
    console.error('Redis健康检查失败:', error);
  }

  return health;
};

// 优雅关闭数据库连接
export const closeDatabaseConnections = async (redisClient: any) => {
  console.log('🔄 正在关闭数据库连接...');
  
  try {
    // 关闭Redis连接
    if (redisClient) {
      await redisClient.quit();
      console.log('✅ Redis连接已关闭');
    }

    // 关闭MongoDB连接
    await mongoose.connection.close();
    console.log('✅ MongoDB连接已关闭');

  } catch (error) {
    console.error('❌ 关闭数据库连接时出错:', error);
  }
}; 