"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeDatabaseConnections = exports.checkDatabaseHealth = exports.connectRedis = exports.connectMongoDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const redis_1 = require("redis");
const connectMongoDB = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bengqian_dev';
        await mongoose_1.default.connect(mongoUri, {
            dbName: process.env.MONGODB_DB_NAME || 'bengqian_dev',
        });
        console.log('✅ MongoDB连接成功');
        mongoose_1.default.connection.on('error', (error) => {
            console.error('❌ MongoDB连接错误:', error);
        });
        mongoose_1.default.connection.on('disconnected', () => {
            console.warn('⚠️ MongoDB连接断开');
        });
        mongoose_1.default.connection.on('reconnected', () => {
            console.log('🔄 MongoDB重新连接成功');
        });
    }
    catch (error) {
        console.error('❌ MongoDB连接失败:', error);
        process.exit(1);
    }
};
exports.connectMongoDB = connectMongoDB;
const connectRedis = async () => {
    try {
        const redisClient = (0, redis_1.createClient)({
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
    }
    catch (error) {
        console.error('❌ Redis连接失败:', error);
        console.warn('⚠️ 继续运行，但缓存功能将不可用');
        return null;
    }
};
exports.connectRedis = connectRedis;
const checkDatabaseHealth = async (redisClient) => {
    const health = {
        mongodb: false,
        redis: false,
        timestamp: new Date().toISOString(),
    };
    try {
        await mongoose_1.default.connection.db?.admin().ping();
        health.mongodb = true;
    }
    catch (error) {
        console.error('MongoDB健康检查失败:', error);
    }
    try {
        if (redisClient) {
            await redisClient.ping();
            health.redis = true;
        }
    }
    catch (error) {
        console.error('Redis健康检查失败:', error);
    }
    return health;
};
exports.checkDatabaseHealth = checkDatabaseHealth;
const closeDatabaseConnections = async (redisClient) => {
    console.log('🔄 正在关闭数据库连接...');
    try {
        if (redisClient) {
            await redisClient.quit();
            console.log('✅ Redis连接已关闭');
        }
        await mongoose_1.default.connection.close();
        console.log('✅ MongoDB连接已关闭');
    }
    catch (error) {
        console.error('❌ 关闭数据库连接时出错:', error);
    }
};
exports.closeDatabaseConnections = closeDatabaseConnections;
//# sourceMappingURL=database.js.map