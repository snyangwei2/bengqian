import Product from '@/models/Product';
import Fortune from '@/models/Fortune';
import User from '@/models/User';
import { Language } from '@/types/api';

// 推荐策略枚举
export enum RecommendationStrategy {
  FORTUNE_BASED = 'fortune_based',           // 基于运势的推荐
  COLLABORATIVE = 'collaborative',           // 协同过滤推荐
  CONTENT_BASED = 'content_based',          // 基于内容的推荐
  HYBRID = 'hybrid',                        // 混合推荐
  TRENDING = 'trending',                    // 热门趋势推荐
  SEASONAL = 'seasonal'                     // 季节性推荐
}

// 推荐配置接口
export interface RecommendationConfig {
  strategy: RecommendationStrategy;
  limit: number;
  minMatchScore: number;
  includeOutOfStock: boolean;
  diversityFactor: number;
  personalizedWeight: number;
  trendingWeight: number;
  language: Language;
}

// 推荐结果接口
export interface RecommendationResult {
  productId: string;
  matchScore: number;
  confidenceScore: number;
  reasons: string[];
  strategy: RecommendationStrategy;
  metadata: {
    fortuneAspects?: string[];
    userSimilarities?: number;
    contentSimilarity?: number;
    trendingScore?: number;
    seasonalScore?: number;
  };
}

// 用户行为数据接口
export interface UserBehavior {
  userId: string;
  productViews: string[];
  productPurchases: string[];
  categoryPreferences: Record<string, number>;
  fortuneHistory: string[];
  averageScores: Record<string, number>;
}

// 主推荐引擎类
export class RecommendationEngine {
  private static instance: RecommendationEngine;
  private cache: Map<string, { result: RecommendationResult[]; timestamp: number; ttl: number }>;
  private userBehaviorCache: Map<string, UserBehavior>;

  constructor() {
    this.cache = new Map();
    this.userBehaviorCache = new Map();
  }

  static getInstance(): RecommendationEngine {
    if (!this.instance) {
      this.instance = new RecommendationEngine();
    }
    return this.instance;
  }

  // 主推荐方法
  async getRecommendations(
    fortuneId: string,
    userId?: string,
    config: Partial<RecommendationConfig> = {}
  ): Promise<RecommendationResult[]> {
    const defaultConfig: RecommendationConfig = {
      strategy: RecommendationStrategy.HYBRID,
      limit: 10,
      minMatchScore: 60,
      includeOutOfStock: false,
      diversityFactor: 0.3,
      personalizedWeight: 0.4,
      trendingWeight: 0.2,
      language: 'zh-CN'
    };

    const finalConfig = { ...defaultConfig, ...config };

    // 检查缓存
    const cacheKey = this.generateCacheKey(fortuneId, userId, finalConfig);
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // 获取运势数据
    const fortune = await Fortune.findOne({ fortuneId });
    if (!fortune) {
      throw new Error(`Fortune not found: ${fortuneId}`);
    }

    // 获取用户行为数据（如果有用户ID）
    let userBehavior: UserBehavior | null = null;
    if (userId) {
      userBehavior = await this.getUserBehavior(userId);
    }

    // 根据策略生成推荐
    let recommendations: RecommendationResult[];

    switch (finalConfig.strategy) {
      case RecommendationStrategy.FORTUNE_BASED:
        recommendations = await this.getFortuneBasedRecommendations(fortune, finalConfig);
        break;
      case RecommendationStrategy.COLLABORATIVE:
        recommendations = await this.getCollaborativeRecommendations(userId!, userBehavior!, finalConfig);
        break;
      case RecommendationStrategy.CONTENT_BASED:
        recommendations = await this.getContentBasedRecommendations(fortune, userBehavior, finalConfig);
        break;
      case RecommendationStrategy.TRENDING:
        recommendations = await this.getTrendingRecommendations(finalConfig);
        break;
      case RecommendationStrategy.SEASONAL:
        recommendations = await this.getSeasonalRecommendations(fortune, finalConfig);
        break;
      case RecommendationStrategy.HYBRID:
      default:
        recommendations = await this.getHybridRecommendations(fortune, userId, userBehavior, finalConfig);
        break;
    }

    // 应用多样性过滤
    recommendations = this.applyDiversityFilter(recommendations, finalConfig.diversityFactor);

    // 缓存结果
    this.setCache(cacheKey, recommendations, 300000); // 5分钟缓存

    return recommendations;
  }

  // 基于运势的推荐
  private async getFortuneBasedRecommendations(
    fortune: any,
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    const { scores } = fortune;
    
    // 获取运势维度权重
    const aspectWeights = this.calculateAspectWeights(scores);
    
    // 构建聚合管道
    const pipeline = [
      // 匹配活跃商品
      { $match: { status: 'active' } },
      
      // 匹配运势维度
      { $match: { 'recommendation.fortuneAspects': { $in: Object.keys(scores) } } },
      
      // 计算匹配分数
      {
        $addFields: {
          calculatedScore: {
            $let: {
              vars: {
                aspectMatches: {
                  $map: {
                    input: '$recommendation.fortuneAspects',
                    as: 'aspect',
                    in: {
                      $multiply: [
                        { $ifNull: [{ $getField: { field: '$$aspect', input: scores } }, 0] },
                        { $ifNull: [{ $getField: { field: '$$aspect', input: aspectWeights } }, 0.1] }
                      ]
                    }
                  }
                }
              },
              in: {
                $add: [
                  '$recommendation.matchScore',
                  { $multiply: [{ $avg: '$$aspectMatches' }, 0.4] }
                ]
              }
            }
          },
          confidenceScore: {
            $multiply: [
              { $divide: [{ $size: '$recommendation.fortuneAspects' }, 5] }, // 最多5个维度
              { $divide: [{ $avg: Object.values(scores) }, 100] } // 归一化分数
            ]
          }
        }
      },
      
      // 过滤低分商品
      { $match: { calculatedScore: { $gte: config.minMatchScore } } },
      
      // 排序
      { $sort: { calculatedScore: -1, 'inventory.sales': -1, createdAt: -1 } },
      
      // 限制数量
      { $limit: config.limit * 2 }, // 获取更多以便后续多样性过滤
      
      // 投影
      {
        $project: {
          productId: 1,
          category: 1,
          name: 1,
          description: 1,
          pricing: 1,
          images: 1,
          seller: 1,
          inventory: 1,
          recommendation: 1,
          calculatedScore: 1,
          confidenceScore: 1
        }
      }
    ];

    const products = await Product.aggregate(pipeline);

    return products.map(product => ({
      productId: product.productId,
      matchScore: Math.round(product.calculatedScore),
      confidenceScore: Math.round(product.confidenceScore * 100),
      reasons: this.generateFortuneReasons(product, scores, config.language),
      strategy: RecommendationStrategy.FORTUNE_BASED,
      metadata: {
        fortuneAspects: product.recommendation.fortuneAspects
      }
    }));
  }

  // 协同过滤推荐
  private async getCollaborativeRecommendations(
    userId: string,
    userBehavior: UserBehavior,
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    // 查找相似用户
    const similarUsers = await this.findSimilarUsers(userId, userBehavior);
    
    // 获取相似用户的商品偏好
    const recommendedProducts = new Map<string, { score: number; count: number }>();
    
    for (const similarUser of similarUsers) {
      const similarity = similarUser.similarity;
      const products = similarUser.productPreferences;
      
      products.forEach(productId => {
        if (!userBehavior.productViews.includes(productId) && 
            !userBehavior.productPurchases.includes(productId)) {
          const current = recommendedProducts.get(productId) || { score: 0, count: 0 };
          recommendedProducts.set(productId, {
            score: current.score + similarity,
            count: current.count + 1
          });
        }
      });
    }

    // 计算最终推荐分数
    const recommendations: RecommendationResult[] = [];
    
    for (const [productId, data] of recommendedProducts.entries()) {
      const avgScore = data.score / data.count;
      if (avgScore >= config.minMatchScore / 100) {
        recommendations.push({
          productId,
          matchScore: Math.round(avgScore * 100),
          confidenceScore: Math.round((data.count / similarUsers.length) * 100),
          reasons: [`${data.count}个相似用户喜欢此商品`],
          strategy: RecommendationStrategy.COLLABORATIVE,
          metadata: {
            userSimilarities: data.count
          }
        });
      }
    }

    return recommendations
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, config.limit);
  }

  // 基于内容的推荐
  private async getContentBasedRecommendations(
    fortune: any,
    userBehavior: UserBehavior | null,
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    // 分析用户的分类偏好
    const categoryPreferences = userBehavior?.categoryPreferences || {};
    const fortuneAspects = Object.keys(fortune.scores);
    
    const pipeline = [
      { $match: { status: 'active' } },
      
      // 计算内容相似度
      {
        $addFields: {
          contentSimilarity: {
            $add: [
              // 运势维度匹配
              {
                $multiply: [
                  { $size: { $setIntersection: ['$recommendation.fortuneAspects', fortuneAspects] } },
                  20 // 每个匹配维度20分
                ]
              },
              // 分类偏好匹配
              {
                $multiply: [
                  { $ifNull: [{ $getField: { field: '$category', input: categoryPreferences } }, 0] },
                  30 // 分类偏好权重
                ]
              },
              // 商品质量分数
              {
                $multiply: [
                  '$seller.rating',
                  10 // 评分权重
                ]
              }
            ]
          }
        }
      },
      
      { $match: { contentSimilarity: { $gte: config.minMatchScore } } },
      { $sort: { contentSimilarity: -1, 'inventory.sales': -1 } },
      { $limit: config.limit }
    ];

    const products = await Product.aggregate(pipeline);

    return products.map(product => ({
      productId: product.productId,
      matchScore: Math.round(product.contentSimilarity),
      confidenceScore: Math.round((product.contentSimilarity / 100) * 100),
      reasons: this.generateContentReasons(product, categoryPreferences, config.language),
      strategy: RecommendationStrategy.CONTENT_BASED,
      metadata: {
        contentSimilarity: product.contentSimilarity
      }
    }));
  }

  // 热门趋势推荐
  private async getTrendingRecommendations(
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    const pipeline = [
      { $match: { status: 'active' } },
      
      // 计算趋势分数
      {
        $addFields: {
          trendingScore: {
            $add: [
              // 销量权重 (最近销量)
              { $multiply: ['$inventory.sales', 0.4] },
              // 评分权重
              { $multiply: ['$seller.rating', 20] },
              // 时间衰减 (新商品加分)
              {
                $multiply: [
                  {
                    $divide: [
                      { $subtract: [new Date(), '$createdAt'] },
                      1000 * 60 * 60 * 24 * 30 // 30天
                    ]
                  },
                  -10 // 越新分数越高
                ]
              }
            ]
          }
        }
      },
      
      { $match: { trendingScore: { $gte: config.minMatchScore } } },
      { $sort: { trendingScore: -1 } },
      { $limit: config.limit }
    ];

    const products = await Product.aggregate(pipeline);

    return products.map(product => ({
      productId: product.productId,
      matchScore: Math.round(product.trendingScore),
      confidenceScore: Math.round((product.inventory.sales / 1000) * 100), // 基于销量的置信度
      reasons: ['热门商品', `${product.inventory.sales}人已购买`, `评分${product.seller.rating}分`],
      strategy: RecommendationStrategy.TRENDING,
      metadata: {
        trendingScore: product.trendingScore
      }
    }));
  }

  // 季节性推荐
  private async getSeasonalRecommendations(
    fortune: any,
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    const currentMonth = new Date().getMonth() + 1;
    const season = this.getCurrentSeason(currentMonth);
    const seasonalTags = this.getSeasonalTags(season);
    
    const pipeline = [
      { $match: { status: 'active' } },
      
      // 匹配季节性标签
      { $match: { 'recommendation.tags': { $in: seasonalTags } } },
      
      // 计算季节性分数
      {
        $addFields: {
          seasonalScore: {
            $add: [
              '$recommendation.matchScore',
              // 季节性标签匹配加分
              {
                $multiply: [
                  { $size: { $setIntersection: ['$recommendation.tags', seasonalTags] } },
                  15
                ]
              },
              // 运势维度匹配
              {
                $multiply: [
                  { $size: { $setIntersection: ['$recommendation.fortuneAspects', Object.keys(fortune.scores)] } },
                  10
                ]
              }
            ]
          }
        }
      },
      
      { $match: { seasonalScore: { $gte: config.minMatchScore } } },
      { $sort: { seasonalScore: -1, 'inventory.sales': -1 } },
      { $limit: config.limit }
    ];

    const products = await Product.aggregate(pipeline);

    return products.map(product => ({
      productId: product.productId,
      matchScore: Math.round(product.seasonalScore),
      confidenceScore: Math.round((seasonalTags.filter(tag => product.recommendation.tags.includes(tag)).length / seasonalTags.length) * 100),
      reasons: [`适合${season}季节`, ...this.generateSeasonalReasons(product, season, config.language)],
      strategy: RecommendationStrategy.SEASONAL,
      metadata: {
        seasonalScore: product.seasonalScore
      }
    }));
  }

  // 混合推荐策略
  private async getHybridRecommendations(
    fortune: any,
    userId: string | undefined,
    userBehavior: UserBehavior | null,
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    const recommendations = new Map<string, RecommendationResult>();
    
    // 获取不同策略的推荐结果
    const fortuneRecommendations = await this.getFortuneBasedRecommendations(fortune, config);
    const trendingRecommendations = await this.getTrendingRecommendations(config);
    const seasonalRecommendations = await this.getSeasonalRecommendations(fortune, config);
    
    // 协同过滤推荐（如果有用户数据）
    let collaborativeRecommendations: RecommendationResult[] = [];
    if (userId && userBehavior) {
      collaborativeRecommendations = await this.getCollaborativeRecommendations(userId, userBehavior, config);
    }

    // 基于内容的推荐
    const contentRecommendations = await this.getContentBasedRecommendations(fortune, userBehavior, config);

    // 合并和加权不同策略的结果
    const strategies = [
      { recommendations: fortuneRecommendations, weight: 0.4 },
      { recommendations: trendingRecommendations, weight: config.trendingWeight },
      { recommendations: seasonalRecommendations, weight: 0.2 },
      { recommendations: collaborativeRecommendations, weight: config.personalizedWeight },
      { recommendations: contentRecommendations, weight: 0.3 }
    ];

    strategies.forEach(({ recommendations: recs, weight }) => {
      recs.forEach(rec => {
        const existing = recommendations.get(rec.productId);
        if (existing) {
          // 合并分数
          existing.matchScore = Math.round(existing.matchScore * 0.6 + rec.matchScore * weight);
          existing.confidenceScore = Math.max(existing.confidenceScore, rec.confidenceScore);
          existing.reasons = [...new Set([...existing.reasons, ...rec.reasons])];
          existing.metadata = { ...existing.metadata, ...rec.metadata };
        } else {
          recommendations.set(rec.productId, {
            ...rec,
            matchScore: Math.round(rec.matchScore * weight),
            strategy: RecommendationStrategy.HYBRID
          });
        }
      });
    });

    return Array.from(recommendations.values())
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, config.limit);
  }

  // 工具方法：计算运势维度权重
  private calculateAspectWeights(scores: Record<string, number>): Record<string, number> {
    const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
    const weights: Record<string, number> = {};
    
    Object.entries(scores).forEach(([aspect, score]) => {
      weights[aspect] = score / total;
    });
    
    return weights;
  }

  // 工具方法：生成运势推荐理由
  private generateFortuneReasons(product: any, scores: Record<string, number>, language: Language): string[] {
    const reasons: string[] = [];
    const reasonMap: Record<Language, Record<string, string>> = {
      'zh-CN': {
        overall: '提升整体运势',
        love: '增强爱情运势',
        career: '助力事业发展',
        wealth: '改善财运状况',
        health: '促进健康运势'
      },
      'zh-TW': {
        overall: '提升整體運勢',
        love: '增強愛情運勢',
        career: '助力事業發展',
        wealth: '改善財運狀況',
        health: '促進健康運勢'
      },
      'en-US': {
        overall: 'Boost overall fortune',
        love: 'Enhance love fortune',
        career: 'Support career development',
        wealth: 'Improve wealth fortune',
        health: 'Promote health fortune'
      }
    };

    product.recommendation.fortuneAspects.forEach((aspect: string) => {
      if (scores[aspect] && scores[aspect] >= 60) {
        reasons.push(reasonMap[language][aspect] || aspect);
      }
    });

    if (reasons.length === 0) {
      reasons.push(language === 'zh-CN' ? '综合运势匹配' : 
                  language === 'zh-TW' ? '綜合運勢匹配' : 
                  'General fortune match');
    }

    return reasons;
  }

  // 工具方法：生成内容推荐理由
  private generateContentReasons(product: any, categoryPreferences: Record<string, number>, language: Language): string[] {
    const reasons: string[] = [];
    
    if (categoryPreferences[product.category] > 0.5) {
      reasons.push(language === 'zh-CN' ? '符合您的偏好分类' : 
                  language === 'zh-TW' ? '符合您的偏好分類' : 
                  'Matches your preferred category');
    }
    
    if (product.seller.rating >= 4.5) {
      reasons.push(language === 'zh-CN' ? '高评分商家' : 
                  language === 'zh-TW' ? '高評分商家' : 
                  'Highly rated seller');
    }
    
    if (product.inventory.sales > 100) {
      reasons.push(language === 'zh-CN' ? '热销商品' : 
                  language === 'zh-TW' ? '熱銷商品' : 
                  'Popular product');
    }
    
    return reasons;
  }

  // 工具方法：生成季节性推荐理由
  private generateSeasonalReasons(product: any, season: string, language: Language): string[] {
    const seasonMap: Record<Language, Record<string, string>> = {
      'zh-CN': {
        spring: '春季养生',
        summer: '夏日清爽',
        autumn: '秋季滋补',
        winter: '冬季温暖'
      },
      'zh-TW': {
        spring: '春季養生',
        summer: '夏日清爽',
        autumn: '秋季滋補',
        winter: '冬季溫暖'
      },
      'en-US': {
        spring: 'Spring wellness',
        summer: 'Summer freshness',
        autumn: 'Autumn nourishment',
        winter: 'Winter warmth'
      }
    };

    return [seasonMap[language][season] || season];
  }

  // 工具方法：获取当前季节
  private getCurrentSeason(month: number): string {
    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }

  // 工具方法：获取季节性标签
  private getSeasonalTags(season: string): string[] {
    const seasonalTags: Record<string, string[]> = {
      spring: ['春季', '养生', '清新', '生机', 'spring', 'wellness'],
      summer: ['夏季', '清爽', '防晒', '凉爽', 'summer', 'cool'],
      autumn: ['秋季', '滋补', '温润', '收获', 'autumn', 'nourish'],
      winter: ['冬季', '温暖', '保暖', '滋养', 'winter', 'warm']
    };
    
    return seasonalTags[season] || [];
  }

  // 工具方法：应用多样性过滤
  private applyDiversityFilter(recommendations: RecommendationResult[], diversityFactor: number): RecommendationResult[] {
    if (diversityFactor <= 0) return recommendations;
    
    const diversified: RecommendationResult[] = [];
    const usedCategories = new Set<string>();
    
    // 首先添加高分商品
    recommendations.forEach(rec => {
      if (diversified.length < recommendations.length * (1 - diversityFactor)) {
        diversified.push(rec);
      }
    });
    
    // 然后添加多样性商品
    recommendations.forEach(rec => {
      if (diversified.length >= recommendations.length) return;
      
      // 这里需要从数据库获取商品分类信息
      // 为简化，假设我们有分类信息
      const category = rec.metadata.fortuneAspects?.[0] || 'general';
      
      if (!usedCategories.has(category) || usedCategories.size < 3) {
        if (!diversified.find(d => d.productId === rec.productId)) {
          diversified.push(rec);
          usedCategories.add(category);
        }
      }
    });
    
    return diversified;
  }

  // 工具方法：查找相似用户
  private async findSimilarUsers(userId: string, userBehavior: UserBehavior): Promise<Array<{ userId: string; similarity: number; productPreferences: string[] }>> {
    // 这里应该实现用户相似度计算算法
    // 为简化，返回模拟数据
    return [
      { userId: 'user1', similarity: 0.8, productPreferences: ['prod1', 'prod2'] },
      { userId: 'user2', similarity: 0.7, productPreferences: ['prod2', 'prod3'] }
    ];
  }

  // 工具方法：获取用户行为数据
  private async getUserBehavior(userId: string): Promise<UserBehavior> {
    // 检查缓存
    const cached = this.userBehaviorCache.get(userId);
    if (cached) return cached;
    
    // 从数据库获取用户行为数据
    const user = await User.findOne({ userId });
    const userFortunes = await Fortune.find({ userId }).sort({ createdAt: -1 }).limit(10);
    
    const behavior: UserBehavior = {
      userId,
      productViews: [], // 需要实现产品浏览记录
      productPurchases: [], // 需要实现购买记录
      categoryPreferences: {}, // 需要基于历史数据计算
      fortuneHistory: userFortunes.map(f => f.fortuneId),
      averageScores: this.calculateAverageScores(userFortunes)
    };
    
    // 缓存用户行为数据
    this.userBehaviorCache.set(userId, behavior);
    
    return behavior;
  }

  // 工具方法：计算平均运势分数
  private calculateAverageScores(fortunes: any[]): Record<string, number> {
    if (fortunes.length === 0) return {};
    
    const totals: Record<string, number> = {};
    const counts: Record<string, number> = {};
    
    fortunes.forEach(fortune => {
      Object.entries(fortune.scores).forEach(([aspect, score]) => {
        totals[aspect] = (totals[aspect] || 0) + (score as number);
        counts[aspect] = (counts[aspect] || 0) + 1;
      });
    });
    
    const averages: Record<string, number> = {};
    Object.keys(totals).forEach(aspect => {
      averages[aspect] = totals[aspect] / counts[aspect];
    });
    
    return averages;
  }

  // 缓存相关方法
  private generateCacheKey(fortuneId: string, userId?: string, config?: Partial<RecommendationConfig>): string {
    return `rec_${fortuneId}_${userId || 'anonymous'}_${JSON.stringify(config)}`;
  }

  private getFromCache(key: string): RecommendationResult[] | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.result;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, result: RecommendationResult[], ttl: number): void {
    this.cache.set(key, {
      result,
      timestamp: Date.now(),
      ttl
    });
  }

  // 清理过期缓存
  public clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, cached] of this.cache.entries()) {
      if (now - cached.timestamp >= cached.ttl) {
        this.cache.delete(key);
      }
    }
  }

  // 获取推荐引擎统计信息
  public getStatistics() {
    return {
      cacheSize: this.cache.size,
      userBehaviorCacheSize: this.userBehaviorCache.size,
      availableStrategies: Object.values(RecommendationStrategy),
      cacheHitRate: this.calculateCacheHitRate()
    };
  }

  private calculateCacheHitRate(): number {
    // 这里应该实现缓存命中率计算
    return 0.85; // 模拟85%的命中率
  }
}

// 导出推荐引擎实例
export const recommendationEngine = RecommendationEngine.getInstance();

// 导出便捷函数
export async function getProductRecommendations(
  fortuneId: string,
  userId?: string,
  config?: Partial<RecommendationConfig>
): Promise<RecommendationResult[]> {
  return recommendationEngine.getRecommendations(fortuneId, userId, config);
}

export default RecommendationEngine; 