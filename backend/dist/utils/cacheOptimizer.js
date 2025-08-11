"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheOptimizer = exports.CacheOptimizer = void 0;
exports.optimizeCache = optimizeCache;
exports.getCacheStatistics = getCacheStatistics;
exports.generateCacheReport = generateCacheReport;
const recommendationEngine_1 = require("./recommendationEngine");
const Product_1 = __importDefault(require("@/models/Product"));
const Fortune_1 = __importDefault(require("@/models/Fortune"));
class CacheOptimizer {
    constructor(config) {
        this.config = {
            maxCacheSize: 1000,
            defaultTTL: 300000,
            preloadPopularProducts: true,
            preloadRecentFortunes: true,
            optimizationInterval: 600000,
            ...config
        };
        this.statistics = {
            totalEntries: 0,
            hitRate: 0,
            missRate: 0,
            averageResponseTime: 0,
            memoryUsage: 0,
            lastOptimization: new Date().toISOString()
        };
        this.startOptimizationTimer();
    }
    static getInstance(config) {
        if (!this.instance) {
            this.instance = new CacheOptimizer(config);
        }
        return this.instance;
    }
    startOptimizationTimer() {
        if (this.optimizationTimer) {
            clearInterval(this.optimizationTimer);
        }
        this.optimizationTimer = setInterval(() => {
            this.performOptimization();
        }, this.config.optimizationInterval);
    }
    async performOptimization() {
        console.log('🔄 开始执行缓存优化...');
        try {
            await this.clearExpiredCache();
            if (this.config.preloadPopularProducts) {
                await this.preloadPopularProducts();
            }
            if (this.config.preloadRecentFortunes) {
                await this.preloadRecentFortunes();
            }
            await this.updateStatistics();
            console.log('✅ 缓存优化完成');
        }
        catch (error) {
            console.error('❌ 缓存优化失败:', error);
        }
    }
    async clearExpiredCache() {
        recommendationEngine_1.recommendationEngine.clearExpiredCache();
        console.log('🗑️ 过期缓存已清理');
    }
    async preloadPopularProducts() {
        try {
            const popularProducts = await Product_1.default.find({ status: 'active' })
                .sort({ 'inventory.sales': -1 })
                .limit(50)
                .select('productId');
            const languages = ['zh-CN', 'zh-TW', 'en-US'];
            const testScores = {
                overall: 75,
                love: 70,
                career: 80,
                wealth: 85,
                health: 65
            };
            let preloadedCount = 0;
            for (const product of popularProducts) {
                for (const language of languages) {
                    try {
                        const testFortuneId = `preload_${product.productId}_${language}`;
                        await recommendationEngine_1.recommendationEngine.getRecommendations(testFortuneId, undefined, {
                            limit: 10,
                            language,
                            minMatchScore: 60
                        });
                        preloadedCount++;
                    }
                    catch (error) {
                        continue;
                    }
                }
            }
            console.log(`📦 预加载了 ${preloadedCount} 个商品推荐`);
        }
        catch (error) {
            console.error('预加载热门商品失败:', error);
        }
    }
    async preloadRecentFortunes() {
        try {
            const recentFortunes = await Fortune_1.default.find({
                createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            })
                .sort({ createdAt: -1 })
                .limit(100)
                .select('fortuneId userId');
            let preloadedCount = 0;
            for (const fortune of recentFortunes) {
                try {
                    await recommendationEngine_1.recommendationEngine.getRecommendations(fortune.fortuneId, fortune.userId, {
                        limit: 10,
                        minMatchScore: 60
                    });
                    preloadedCount++;
                }
                catch (error) {
                    continue;
                }
            }
            console.log(`🔮 预加载了 ${preloadedCount} 个运势推荐`);
        }
        catch (error) {
            console.error('预加载最近运势失败:', error);
        }
    }
    async updateStatistics() {
        try {
            const engineStats = recommendationEngine_1.recommendationEngine.getStatistics();
            this.statistics = {
                totalEntries: engineStats.cacheSize + engineStats.userBehaviorCacheSize,
                hitRate: engineStats.cacheHitRate,
                missRate: 1 - engineStats.cacheHitRate,
                averageResponseTime: 0,
                memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024,
                lastOptimization: new Date().toISOString()
            };
        }
        catch (error) {
            console.error('更新统计信息失败:', error);
        }
    }
    getStatistics() {
        return { ...this.statistics };
    }
    getConfig() {
        return { ...this.config };
    }
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.startOptimizationTimer();
        console.log('🔧 缓存优化配置已更新:', this.config);
    }
    async triggerOptimization() {
        await this.performOptimization();
        return this.getStatistics();
    }
    stop() {
        if (this.optimizationTimer) {
            clearInterval(this.optimizationTimer);
            this.optimizationTimer = undefined;
        }
        console.log('⏹️ 缓存优化器已停止');
    }
    restart() {
        this.stop();
        this.startOptimizationTimer();
        console.log('🔄 缓存优化器已重启');
    }
    async analyzeCachePerformance() {
        const recommendations = [];
        const issues = [];
        const metrics = {};
        try {
            const stats = this.getStatistics();
            const engineStats = recommendationEngine_1.recommendationEngine.getStatistics();
            metrics.hitRate = stats.hitRate;
            if (stats.hitRate < 0.7) {
                issues.push('缓存命中率过低（< 70%）');
                recommendations.push('考虑增加缓存TTL或预加载更多内容');
            }
            metrics.memoryUsage = stats.memoryUsage;
            if (stats.memoryUsage > 500) {
                issues.push('内存使用过高（> 500MB）');
                recommendations.push('考虑减少缓存大小或增加清理频率');
            }
            metrics.cacheSize = stats.totalEntries;
            if (stats.totalEntries > this.config.maxCacheSize) {
                issues.push('缓存条目数超过限制');
                recommendations.push('增加缓存清理频率或减少缓存大小');
            }
            metrics.availableStrategies = engineStats.availableStrategies.length;
            if (issues.length === 0) {
                recommendations.push('缓存性能良好，无需优化');
            }
            return {
                recommendations,
                issues,
                metrics
            };
        }
        catch (error) {
            return {
                recommendations: ['分析缓存性能时出错，建议检查系统状态'],
                issues: ['缓存性能分析失败'],
                metrics: {}
            };
        }
    }
    async generateCacheReport() {
        const statistics = this.getStatistics();
        const performance = await this.analyzeCachePerformance();
        const config = this.getConfig();
        const summary = `
缓存系统运行正常。
- 总缓存条目: ${statistics.totalEntries}
- 命中率: ${(statistics.hitRate * 100).toFixed(2)}%
- 内存使用: ${statistics.memoryUsage.toFixed(2)}MB
- 上次优化: ${statistics.lastOptimization}
${performance.issues.length > 0 ? `\n⚠️ 发现问题: ${performance.issues.join(', ')}` : ''}
${performance.recommendations.length > 0 ? `\n💡 建议: ${performance.recommendations.join(', ')}` : ''}
    `.trim();
        return {
            summary,
            statistics,
            performance,
            config,
            timestamp: new Date().toISOString()
        };
    }
}
exports.CacheOptimizer = CacheOptimizer;
exports.cacheOptimizer = CacheOptimizer.getInstance();
async function optimizeCache() {
    return exports.cacheOptimizer.triggerOptimization();
}
function getCacheStatistics() {
    return exports.cacheOptimizer.getStatistics();
}
async function generateCacheReport() {
    return exports.cacheOptimizer.generateCacheReport();
}
console.log('🚀 缓存优化器已启动');
exports.default = CacheOptimizer;
//# sourceMappingURL=cacheOptimizer.js.map