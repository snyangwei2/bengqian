import { recommendationEngine } from './recommendationEngine';
import Product from '@/models/Product';
import Fortune from '@/models/Fortune';
import { Language } from '@/types/api';

// 缓存优化配置
export interface CacheOptimizationConfig {
  maxCacheSize: number;
  defaultTTL: number;
  preloadPopularProducts: boolean;
  preloadRecentFortunes: boolean;
  optimizationInterval: number;
}

// 缓存统计信息
export interface CacheStatistics {
  totalEntries: number;
  hitRate: number;
  missRate: number;
  averageResponseTime: number;
  memoryUsage: number;
  lastOptimization: string;
}

// 缓存优化器类
export class CacheOptimizer {
  private static instance: CacheOptimizer;
  private config: CacheOptimizationConfig;
  private statistics: CacheStatistics;
  private optimizationTimer?: NodeJS.Timeout;

  constructor(config?: Partial<CacheOptimizationConfig>) {
    this.config = {
      maxCacheSize: 1000,
      defaultTTL: 300000, // 5分钟
      preloadPopularProducts: true,
      preloadRecentFortunes: true,
      optimizationInterval: 600000, // 10分钟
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

  static getInstance(config?: Partial<CacheOptimizationConfig>): CacheOptimizer {
    if (!this.instance) {
      this.instance = new CacheOptimizer(config);
    }
    return this.instance;
  }

  // 启动定期优化
  private startOptimizationTimer(): void {
    if (this.optimizationTimer) {
      clearInterval(this.optimizationTimer);
    }

    this.optimizationTimer = setInterval(() => {
      this.performOptimization();
    }, this.config.optimizationInterval);
  }

  // 执行缓存优化
  async performOptimization(): Promise<void> {
    console.log('🔄 开始执行缓存优化...');
    
    try {
      // 1. 清理过期缓存
      await this.clearExpiredCache();
      
      // 2. 预加载热门内容
      if (this.config.preloadPopularProducts) {
        await this.preloadPopularProducts();
      }
      
      // 3. 预加载最近运势
      if (this.config.preloadRecentFortunes) {
        await this.preloadRecentFortunes();
      }
      
      // 4. 更新统计信息
      await this.updateStatistics();
      
      console.log('✅ 缓存优化完成');
      
    } catch (error) {
      console.error('❌ 缓存优化失败:', error);
    }
  }

  // 清理过期缓存
  private async clearExpiredCache(): Promise<void> {
    recommendationEngine.clearExpiredCache();
    console.log('🗑️ 过期缓存已清理');
  }

  // 预加载热门商品
  private async preloadPopularProducts(): Promise<void> {
    try {
      // 获取热门商品
      const popularProducts = await Product.find({ status: 'active' })
        .sort({ 'inventory.sales': -1 })
        .limit(50)
        .select('productId');

      // 为每个热门商品预生成推荐
      const languages: Language[] = ['zh-CN', 'zh-TW', 'en-US'];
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
            // 创建测试运势ID
            const testFortuneId = `preload_${product.productId}_${language}`;
            
            // 预加载推荐（这会缓存结果）
            await recommendationEngine.getRecommendations(
              testFortuneId,
              undefined,
              {
                limit: 10,
                language,
                minMatchScore: 60
              }
            );
            
            preloadedCount++;
          } catch (error) {
            // 忽略预加载错误，继续处理其他商品
            continue;
          }
        }
      }

      console.log(`📦 预加载了 ${preloadedCount} 个商品推荐`);
      
    } catch (error) {
      console.error('预加载热门商品失败:', error);
    }
  }

  // 预加载最近运势
  private async preloadRecentFortunes(): Promise<void> {
    try {
      // 获取最近的运势记录
      const recentFortunes = await Fortune.find({
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // 最近24小时
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .select('fortuneId userId');

      let preloadedCount = 0;

      for (const fortune of recentFortunes) {
        try {
          // 预加载运势推荐
          await recommendationEngine.getRecommendations(
            fortune.fortuneId,
            fortune.userId,
            {
              limit: 10,
              minMatchScore: 60
            }
          );
          
          preloadedCount++;
        } catch (error) {
          // 忽略预加载错误
          continue;
        }
      }

      console.log(`🔮 预加载了 ${preloadedCount} 个运势推荐`);
      
    } catch (error) {
      console.error('预加载最近运势失败:', error);
    }
  }

  // 更新统计信息
  private async updateStatistics(): Promise<void> {
    try {
      const engineStats = recommendationEngine.getStatistics();
      
      this.statistics = {
        totalEntries: engineStats.cacheSize + engineStats.userBehaviorCacheSize,
        hitRate: engineStats.cacheHitRate,
        missRate: 1 - engineStats.cacheHitRate,
        averageResponseTime: 0, // 需要实现响应时间统计
        memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024, // MB
        lastOptimization: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('更新统计信息失败:', error);
    }
  }

  // 获取缓存统计信息
  getStatistics(): CacheStatistics {
    return { ...this.statistics };
  }

  // 获取优化配置
  getConfig(): CacheOptimizationConfig {
    return { ...this.config };
  }

  // 更新优化配置
  updateConfig(newConfig: Partial<CacheOptimizationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // 重启优化定时器
    this.startOptimizationTimer();
    
    console.log('🔧 缓存优化配置已更新:', this.config);
  }

  // 手动触发优化
  async triggerOptimization(): Promise<CacheStatistics> {
    await this.performOptimization();
    return this.getStatistics();
  }

  // 停止优化定时器
  stop(): void {
    if (this.optimizationTimer) {
      clearInterval(this.optimizationTimer);
      this.optimizationTimer = undefined;
    }
    console.log('⏹️ 缓存优化器已停止');
  }

  // 重启优化定时器
  restart(): void {
    this.stop();
    this.startOptimizationTimer();
    console.log('🔄 缓存优化器已重启');
  }

  // 分析缓存性能
  async analyzeCachePerformance(): Promise<{
    recommendations: string[];
    issues: string[];
    metrics: Record<string, number>;
  }> {
    const recommendations: string[] = [];
    const issues: string[] = [];
    const metrics: Record<string, number> = {};

    try {
      const stats = this.getStatistics();
      const engineStats = recommendationEngine.getStatistics();

      // 分析命中率
      metrics.hitRate = stats.hitRate;
      if (stats.hitRate < 0.7) {
        issues.push('缓存命中率过低（< 70%）');
        recommendations.push('考虑增加缓存TTL或预加载更多内容');
      }

      // 分析内存使用
      metrics.memoryUsage = stats.memoryUsage;
      if (stats.memoryUsage > 500) { // 500MB
        issues.push('内存使用过高（> 500MB）');
        recommendations.push('考虑减少缓存大小或增加清理频率');
      }

      // 分析缓存大小
      metrics.cacheSize = stats.totalEntries;
      if (stats.totalEntries > this.config.maxCacheSize) {
        issues.push('缓存条目数超过限制');
        recommendations.push('增加缓存清理频率或减少缓存大小');
      }

      // 分析可用策略
      metrics.availableStrategies = engineStats.availableStrategies.length;
      
      if (issues.length === 0) {
        recommendations.push('缓存性能良好，无需优化');
      }

      return {
        recommendations,
        issues,
        metrics
      };

    } catch (error) {
      return {
        recommendations: ['分析缓存性能时出错，建议检查系统状态'],
        issues: ['缓存性能分析失败'],
        metrics: {}
      };
    }
  }

  // 生成缓存报告
  async generateCacheReport(): Promise<{
    summary: string;
    statistics: CacheStatistics;
    performance: {
      recommendations: string[];
      issues: string[];
      metrics: Record<string, number>;
    };
    config: CacheOptimizationConfig;
    timestamp: string;
  }> {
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

// 导出缓存优化器实例
export const cacheOptimizer = CacheOptimizer.getInstance();

// 便捷函数
export async function optimizeCache(): Promise<CacheStatistics> {
  return cacheOptimizer.triggerOptimization();
}

export function getCacheStatistics(): CacheStatistics {
  return cacheOptimizer.getStatistics();
}

export async function generateCacheReport() {
  return cacheOptimizer.generateCacheReport();
}

// 启动时自动初始化
console.log('🚀 缓存优化器已启动');

export default CacheOptimizer; 