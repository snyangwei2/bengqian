import { Router, Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { ValidationError, NotFoundError } from '@/middleware/errorHandler';
import { ProductRecommendResponse, Language } from '@/types/api';
import Fortune from '@/models/Fortune';
import Product from '@/models/Product';
import fs from 'fs';
import path from 'path';
import Joi from 'joi';

const router = Router();

// 加载商品配置（兼容性支持）
let productConfig: any;
try {
  const configPath = path.join(__dirname, '../config/products.json');
  const configData = fs.readFileSync(configPath, 'utf-8');
  productConfig = JSON.parse(configData);
} catch (error) {
  console.error('❌ 加载商品配置失败:', error);
  productConfig = { products: [], recommendationRules: {} };
}

// 验证Schema
const productQuerySchema = Joi.object({
  category: Joi.string().optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(50).optional(),
  language: Joi.string().valid('zh-CN', 'zh-TW', 'en-US').optional(),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  fortuneAspects: Joi.array().items(Joi.string().valid('overall', 'love', 'career', 'wealth', 'health')).optional(),
  inStock: Joi.boolean().optional()
});

const searchQuerySchema = Joi.object({
  q: Joi.string().min(1).max(100).required(),
  category: Joi.string().optional(),
  language: Joi.string().valid('zh-CN', 'zh-TW', 'en-US').optional()
});

// GET /api/products - 获取商品列表
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  // 验证查询参数
  const { error, value } = productQuerySchema.validate(req.query);
  if (error) {
    throw new ValidationError(error.details[0].message);
  }

  const {
    category,
    page = 1,
    limit = 20,
    language = 'zh-CN',
    minPrice,
    maxPrice,
    fortuneAspects,
    inStock = true
  } = value;

  // 构建查询条件
  const query: any = {};
  
  if (category) {
    query.category = category;
  }
  
  if (inStock) {
    query.status = 'active';
    query['inventory.stock'] = { $gt: 0 };
  }
  
  if (minPrice !== undefined || maxPrice !== undefined) {
    query['pricing.price'] = {};
    if (minPrice !== undefined) query['pricing.price'].$gte = minPrice;
    if (maxPrice !== undefined) query['pricing.price'].$lte = maxPrice;
  }
  
  if (fortuneAspects && fortuneAspects.length > 0) {
    query['recommendation.fortuneAspects'] = { $in: fortuneAspects };
  }

  // 执行查询
  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(query)
      .sort({ 'inventory.sales': -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(query)
  ]);

  // 格式化产品数据
  const formattedProducts = products.map(product => ({
    id: product.productId,
    name: product.getLocalizedName(language as Language),
    description: product.getLocalizedDescription(language as Language),
    category: product.category,
    price: product.getDiscountedPrice(),
    originalPrice: product.pricing.originalPrice,
    currency: product.pricing.currency,
    discount: product.pricing.discount,
    images: product.images,
    seller: product.seller,
    stock: product.inventory.stock,
    sales: product.inventory.sales,
    rating: product.seller.rating,
    fortuneAspects: product.recommendation.fortuneAspects,
    matchScore: product.recommendation.matchScore,
    tags: product.recommendation.tags,
    isAvailable: product.isAvailable()
  }));

  // 构建响应
  const response = {
    code: 200,
    message: '获取商品列表成功',
    data: {
      products: formattedProducts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      },
      filters: {
        category,
        language,
        priceRange: minPrice !== undefined || maxPrice !== undefined ? [minPrice, maxPrice] : null,
        fortuneAspects,
        inStock
      }
    }
  };

  res.json(response);
}));

// GET /api/products/categories - 获取商品分类
router.get('/categories', asyncHandler(async (req: Request, res: Response) => {
  const language = req.query.language as Language || 'zh-CN';

  // 从数据库获取分类统计
  const categories = await Product.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        avgPrice: { $avg: '$pricing.price' },
        totalSales: { $sum: '$inventory.sales' }
      }
    },
    { $sort: { count: -1 } }
  ]);

  // 分类名称映射
  const categoryNames: Record<string, Record<Language, string>> = {
    '风水摆件': {
      'zh-CN': '风水摆件',
      'zh-TW': '風水擺件',
      'en-US': 'Feng Shui Items'
    },
    '水晶饰品': {
      'zh-CN': '水晶饰品',
      'zh-TW': '水晶飾品',
      'en-US': 'Crystal Jewelry'
    },
    '珠宝首饰': {
      'zh-CN': '珠宝首饰',
      'zh-TW': '珠寶首飾',
      'en-US': 'Jewelry'
    },
    '健康养生': {
      'zh-CN': '健康养生',
      'zh-TW': '健康養生',
      'en-US': 'Health & Wellness'
    },
    '书籍文化': {
      'zh-CN': '书籍文化',
      'zh-TW': '書籍文化',
      'en-US': 'Books & Culture'
    },
    '美妆护肤': {
      'zh-CN': '美妆护肤',
      'zh-TW': '美妝護膚',
      'en-US': 'Beauty & Skincare'
    },
    '生活用品': {
      'zh-CN': '生活用品',
      'zh-TW': '生活用品',
      'en-US': 'Daily Essentials'
    }
  };

  const formattedCategories = categories.map(cat => ({
    id: cat._id,
    name: categoryNames[cat._id]?.[language] || cat._id,
    count: cat.count,
    avgPrice: Math.round(cat.avgPrice || 0),
    totalSales: cat.totalSales,
    icon: getCategoryIcon(cat._id)
  }));

  // 构建响应
  const response = {
    code: 200,
    message: '获取分类列表成功',
    data: {
      categories: formattedCategories,
      language,
      total: formattedCategories.length
    }
  };

  res.json(response);
}));

// GET /api/products/search - 搜索商品
router.get('/search', asyncHandler(async (req: Request, res: Response) => {
  // 验证查询参数
  const { error, value } = searchQuerySchema.validate(req.query);
  if (error) {
    throw new ValidationError(error.details[0].message);
  }

  const { q: query, category, language = 'zh-CN' } = value;

  // 构建搜索条件
  const searchConditions: any = {
    status: 'active',
    $or: [
      { [`name.${language}`]: { $regex: query, $options: 'i' } },
      { [`description.${language}`]: { $regex: query, $options: 'i' } },
      { 'recommendation.tags': { $regex: query, $options: 'i' } }
    ]
  };

  if (category) {
    searchConditions.category = category;
  }

  // 执行搜索
  const products = await Product.find(searchConditions)
    .sort({ 'inventory.sales': -1, 'recommendation.matchScore': -1 })
    .limit(50);

  // 格式化搜索结果
  const formattedProducts = products.map(product => ({
    id: product.productId,
    name: product.getLocalizedName(language as Language),
    description: product.getLocalizedDescription(language as Language),
    category: product.category,
    price: product.getDiscountedPrice(),
    originalPrice: product.pricing.originalPrice,
    images: product.images,
    seller: product.seller,
    stock: product.inventory.stock,
    sales: product.inventory.sales,
    matchScore: product.recommendation.matchScore,
    tags: product.recommendation.tags
  }));

  // 构建响应
  const response = {
    code: 200,
    message: '搜索完成',
    data: {
      products: formattedProducts,
      total: formattedProducts.length,
      query,
      category,
      language
    }
  };

  res.json(response);
}));

// GET /api/products/:productId - 获取商品详情
router.get('/:productId', asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.params;
  const language = req.query.language as Language || 'zh-CN';

  const product = await Product.findOne({ productId, status: 'active' });
  
  if (!product) {
    throw new NotFoundError('商品');
  }

  // 格式化商品详情
  const formattedProduct = {
    id: product.productId,
    name: product.getLocalizedName(language),
    description: product.getLocalizedDescription(language),
    category: product.category,
    pricing: {
      price: product.getDiscountedPrice(),
      originalPrice: product.pricing.originalPrice,
      currency: product.pricing.currency,
      discount: product.pricing.discount
    },
    images: product.images,
    seller: product.seller,
    inventory: {
      stock: product.inventory.stock,
      sales: product.inventory.sales,
      reserved: product.inventory.reserved
    },
    recommendation: {
      fortuneAspects: product.recommendation.fortuneAspects,
      matchScore: product.recommendation.matchScore,
      minScores: product.recommendation.minScores,
      tags: product.recommendation.tags
    },
    isAvailable: product.isAvailable(),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString()
  };

  // 构建响应
  const response = {
    code: 200,
    message: '获取商品详情成功',
    data: formattedProduct
  };

  res.json(response);
}));

// GET /api/products/recommend/:fortuneId - 获取商品推荐（增强版）
router.get('/recommend/:fortuneId', asyncHandler(async (req: Request, res: Response) => {
  const { fortuneId } = req.params;
  const language = req.query.language as Language || 'zh-CN';
  const strategy = req.query.strategy as string || 'hybrid';
  const limit = parseInt(req.query.limit as string) || 10;
  const diversityFactor = parseFloat(req.query.diversityFactor as string) || 0.3;

  // 查找运势记录
  const fortune = await Fortune.findOne({ fortuneId });
  
  if (!fortune) {
    throw new NotFoundError('运势记录');
  }

  // 检查是否过期
  if (fortune.expiresAt < new Date()) {
    throw new NotFoundError('运势记录已过期');
  }

  try {
    // 使用新的推荐引擎
    const { getProductRecommendations } = await import('@/utils/recommendationEngine');
    
    const recommendations = await getProductRecommendations(
      fortuneId,
      fortune.userId, // 传入用户ID以支持个性化推荐
      {
        strategy: strategy as any,
        limit,
        minMatchScore: 60,
        includeOutOfStock: false,
        diversityFactor,
        personalizedWeight: 0.4,
        trendingWeight: 0.2,
        language
      }
    );

    // 获取完整的商品信息
    const productIds = recommendations.map(rec => rec.productId);
    const products = await Product.find({ 
      productId: { $in: productIds },
      status: 'active'
    });

    // 创建商品映射
    const productMap = new Map(products.map(p => [p.productId, p]));

    // 格式化推荐结果
    const formattedRecommendations = recommendations
      .map(rec => {
        const product = productMap.get(rec.productId);
        if (!product) return null;

        return {
          id: product.productId,
          name: product.getLocalizedName(language),
          description: product.getLocalizedDescription(language),
          category: product.category,
          price: product.getDiscountedPrice(),
          originalPrice: product.pricing.originalPrice,
          images: product.images,
          seller: product.seller,
          stock: product.inventory.stock,
          sales: product.inventory.sales,
          matchScore: rec.matchScore,
          confidenceScore: rec.confidenceScore,
          recommendReason: rec.reasons.join('，'),
          fortuneAspects: rec.metadata.fortuneAspects || product.recommendation.fortuneAspects,
          tags: product.recommendation.tags,
          strategy: rec.strategy,
          metadata: {
            ...rec.metadata,
            algorithm: 'enhanced-recommendation-engine',
            version: 'v3.0'
          }
        };
      })
      .filter(item => item !== null);

    // 构建响应
    const response: ProductRecommendResponse = {
      code: 200,
      message: '获取推荐成功',
      data: {
        fortuneId,
        recommendations: formattedRecommendations,
        total: formattedRecommendations.length,
        recommendationMeta: {
          algorithm: 'enhanced-recommendation-engine',
          version: 'v3.0',
          strategy,
          calculatedAt: new Date().toISOString(),
          parameters: {
            limit,
            diversityFactor,
            language,
            minMatchScore: 60
          }
        },
      },
    };

    res.json(response);

  } catch (error) {
    // 降级到MongoDB聚合推荐
    console.warn('推荐引擎失败，降级到MongoDB聚合算法:', error);
    
    try {
      const recommendations = await Product.findRecommendedProducts(
        fortune.scores,
        language,
        {
          limit,
          minMatchScore: 60,
          includeOutOfStock: false,
          diversityFactor
        }
      );

      // 格式化推荐结果
      const formattedRecommendations = recommendations.map((product: any) => ({
        id: product.productId,
        name: product.name[language] || product.name['zh-CN'],
        description: product.description[language] || product.description['zh-CN'],
        category: product.category,
        price: product.pricing.discount ? 
               product.pricing.originalPrice * (1 - product.pricing.discount / 100) : 
               product.pricing.price,
        originalPrice: product.pricing.originalPrice,
        images: product.images,
        seller: product.seller,
        stock: product.inventory.stock,
        sales: product.inventory.sales,
        matchScore: Math.round(product.calculatedScore || product.recommendation.matchScore),
        confidenceScore: Math.round(product.confidenceScore || 75),
        recommendReason: generateRecommendReason(product, fortune.scores, language),
        fortuneAspects: product.recommendation.fortuneAspects,
        tags: product.recommendation.tags,
        strategy: 'mongodb-aggregation',
        metadata: {
          algorithm: 'mongodb-aggregation-v2.1',
          version: 'v2.1'
        }
      }));

      const response: ProductRecommendResponse = {
        code: 200,
        message: '获取推荐成功',
        data: {
          fortuneId,
          recommendations: formattedRecommendations,
          total: formattedRecommendations.length,
          recommendationMeta: {
            algorithm: 'mongodb-aggregation-v2.1',
            version: 'v2.1',
            calculatedAt: new Date().toISOString(),
          },
        },
      };

      res.json(response);

    } catch (mongoError) {
      // 最终降级到旧的推荐算法
      console.warn('MongoDB聚合算法也失败，降级到旧算法:', mongoError);
      
      const recommendations = recommendProductsLegacy(fortune);
      
      const response: ProductRecommendResponse = {
        code: 200,
        message: '获取推荐成功',
        data: {
          fortuneId,
          recommendations,
          total: recommendations.length,
          recommendationMeta: {
            algorithm: 'legacy-fortune-based-recommendation',
            version: 'v1.0',
            calculatedAt: new Date().toISOString(),
          },
        },
      };

      res.json(response);
    }
  }
}));

// GET /api/products/recommendation/stats - 获取推荐统计信息
router.get('/recommendation/stats', asyncHandler(async (req: Request, res: Response) => {
  try {
    // 获取推荐引擎统计
    const { recommendationEngine } = await import('@/utils/recommendationEngine');
    const engineStats = recommendationEngine.getStatistics();
    
    // 获取商品推荐统计
    const productStats = await Product.getRecommendationStats();
    
    // 获取运势维度分布统计
    const fortuneAspectStats = await Product.aggregate([
      { $match: { status: 'active' } },
      { $unwind: '$recommendation.fortuneAspects' },
      {
        $group: {
          _id: '$recommendation.fortuneAspects',
          count: { $sum: 1 },
          avgMatchScore: { $avg: '$recommendation.matchScore' },
          avgRating: { $avg: '$seller.rating' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const response = {
      code: 200,
      message: '获取推荐统计成功',
      data: {
        engine: engineStats,
        products: productStats[0] || {},
        fortuneAspects: fortuneAspectStats,
        generatedAt: new Date().toISOString()
      }
    };

    res.json(response);

  } catch (error) {
    throw new ValidationError(`获取推荐统计失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}));

// POST /api/products/recommendation/optimize - 优化推荐分数
router.post('/recommendation/optimize', asyncHandler(async (req: Request, res: Response) => {
  try {
    // 批量更新推荐分数
    const updateResult = await Product.batchUpdateRecommendationScores();
    
    // 清理推荐引擎缓存
    const { recommendationEngine } = await import('@/utils/recommendationEngine');
    recommendationEngine.clearExpiredCache();
    
    const response = {
      code: 200,
      message: '推荐分数优化完成',
      data: {
        updatedProducts: updateResult.modifiedCount,
        matchedProducts: updateResult.matchedCount,
        optimizedAt: new Date().toISOString()
      }
    };

    res.json(response);

  } catch (error) {
    throw new ValidationError(`推荐优化失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}));

// POST /api/products/recommendation/test - 测试推荐算法
router.post('/recommendation/test', asyncHandler(async (req: Request, res: Response) => {
  const { testScores, strategies, language = 'zh-CN' } = req.body;
  
  if (!testScores) {
    throw new ValidationError('缺少测试运势分数');
  }

  try {
    const testResults: any = {};
    const testStrategies = strategies || ['fortune_based', 'trending', 'hybrid'];
    
    // 创建模拟运势记录
    const mockFortuneId = `test_${Date.now()}`;
    
    for (const strategy of testStrategies) {
      try {
        const { getProductRecommendations } = await import('@/utils/recommendationEngine');
        
        // 为测试创建临时运势记录
        const testFortune = new Fortune({
          fortuneId: mockFortuneId,
          userId: `test_user_${Date.now()}`,
          userInfo: {
            name: 'Test User',
            birthday: '1990-01-01',
            gender: 'male',
            language: language,
            zodiacSign: '摩羯座'
          },
          scores: testScores,
          luckyElements: { color: '红色', numbers: [8, 9], direction: '东方', time: '上午' },
          suggestions: { overall: '测试建议', avoid: ['测试忌'], recommend: ['测试宜'] },
          calculationMeta: { seed: 12345, date: new Date().toISOString().split('T')[0], algorithm: 'test' },
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        
        await testFortune.save();
        
        const recommendations = await getProductRecommendations(
          mockFortuneId,
          undefined,
          {
            strategy: strategy as any,
            limit: 5,
            minMatchScore: 50,
            language: language as any
          }
        );
        
        testResults[strategy] = {
          success: true,
          count: recommendations.length,
          avgMatchScore: recommendations.length > 0 
            ? Math.round(recommendations.reduce((sum, r) => sum + r.matchScore, 0) / recommendations.length)
            : 0,
          recommendations: recommendations.slice(0, 3).map(r => ({
            productId: r.productId,
            matchScore: r.matchScore,
            confidenceScore: r.confidenceScore,
            reasons: r.reasons
          }))
        };
        
        // 清理测试数据
        await Fortune.deleteOne({ fortuneId: mockFortuneId });
        
      } catch (strategyError) {
        testResults[strategy] = {
          success: false,
          error: strategyError instanceof Error ? strategyError.message : 'Unknown error'
        };
      }
    }

    const response = {
      code: 200,
      message: '推荐算法测试完成',
      data: {
        testScores,
        results: testResults,
        testedAt: new Date().toISOString()
      }
    };

    res.json(response);

  } catch (error) {
    throw new ValidationError(`推荐算法测试失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}));

// GET /api/products/recommendation/cache - 获取推荐缓存状态
router.get('/recommendation/cache', asyncHandler(async (req: Request, res: Response) => {
  try {
    const { recommendationEngine } = await import('@/utils/recommendationEngine');
    const stats = recommendationEngine.getStatistics();
    
    const response = {
      code: 200,
      message: '获取缓存状态成功',
      data: {
        cacheSize: stats.cacheSize,
        userBehaviorCacheSize: stats.userBehaviorCacheSize,
        cacheHitRate: stats.cacheHitRate,
        lastUpdated: new Date().toISOString()
      }
    };

    res.json(response);

  } catch (error) {
    throw new ValidationError(`获取缓存状态失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}));

// DELETE /api/products/recommendation/cache - 清理推荐缓存
router.delete('/recommendation/cache', asyncHandler(async (req: Request, res: Response) => {
  try {
    const { recommendationEngine } = await import('@/utils/recommendationEngine');
    recommendationEngine.clearExpiredCache();
    
    const response = {
      code: 200,
      message: '推荐缓存清理完成',
      data: {
        clearedAt: new Date().toISOString()
      }
    };

    res.json(response);

  } catch (error) {
    throw new ValidationError(`清理缓存失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}));

// POST /api/admin/products/reload - 重新加载商品配置
router.post('/admin/reload', asyncHandler(async (req: Request, res: Response) => {
  try {
    const configPath = path.join(__dirname, '../config/products.json');
    const configData = fs.readFileSync(configPath, 'utf-8');
    productConfig = JSON.parse(configData);

    const response = {
      code: 200,
      message: '配置重载成功',
      data: {
        reloadedAt: new Date().toISOString(),
        affectedResources: ['products.json'],
        status: 'success' as const,
      },
    };

    res.json(response);
  } catch (error) {
    const response = {
      code: 500,
      message: '配置重载失败',
      data: {
        reloadedAt: new Date().toISOString(),
        affectedResources: ['products.json'],
        status: 'failed' as const,
      },
    };

    res.status(500).json(response);
  }
}));

// 工具函数
function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    '风水摆件': '🏮',
    '水晶饰品': '💎',
    '珠宝首饰': '💍',
    '健康养生': '🌿',
    '书籍文化': '📚',
    '美妆护肤': '💄',
    '生活用品': '🏠'
  };
  return icons[category] || '🛍️';
}

function generateRecommendReason(product: any, scores: any, language: Language): string {
  const reasons = [];
  const reasonMap: Record<Language, Record<string, string>> = {
    'zh-CN': {
      overall: '整体运势匹配',
      love: '爱情运势匹配',
      career: '事业运势匹配',
      wealth: '财运匹配',
      health: '健康运势匹配'
    },
    'zh-TW': {
      overall: '整體運勢匹配',
      love: '愛情運勢匹配',
      career: '事業運勢匹配',
      wealth: '財運匹配',
      health: '健康運勢匹配'
    },
    'en-US': {
      overall: 'Overall fortune match',
      love: 'Love fortune match',
      career: 'Career fortune match',
      wealth: 'Wealth fortune match',
      health: 'Health fortune match'
    }
  };

  product.recommendation.fortuneAspects.forEach((aspect: string) => {
    if (scores[aspect] >= (product.recommendation.minScores[aspect] || 60)) {
      reasons.push(reasonMap[language][aspect] || aspect);
    }
  });

  const matchScore = product.calculatedScore || product.recommendation.matchScore;
  const matchText = language === 'zh-CN' ? `匹配度${matchScore}%` :
                   language === 'zh-TW' ? `匹配度${matchScore}%` :
                   `${matchScore}% match`;

  return reasons.length > 0 ? `${reasons.join('，')}，${matchText}` : matchText;
}

// 旧版推荐算法（兼容性）
function recommendProductsLegacy(fortune: any) {
  if (!productConfig.products || productConfig.products.length === 0) {
    return [];
  }

  const { scores } = fortune;
  const rules = productConfig.recommendationRules;
  
  // 计算每个商品的匹配分数
  const scoredProducts = productConfig.products.map((product: any) => {
    let matchScore = 0;
    let reasons: string[] = [];

    // 根据运势维度计算匹配度
    product.fortuneAspects.forEach((aspect: string) => {
      const score = scores[aspect];
      if (score) {
        // 根据不同维度的分数计算匹配度
        if (aspect === 'wealth' && score >= (product.minWealthScore || 60)) {
          matchScore += score * (rules.scoreWeights?.wealth || 0.2);
          reasons.push('财运匹配');
        }
        if (aspect === 'love' && score >= (product.minLoveScore || 40)) {
          matchScore += score * (rules.scoreWeights?.love || 0.2);
          reasons.push('爱情运势匹配');
        }
        if (aspect === 'career' && score >= (product.minCareerScore || 50)) {
          matchScore += score * (rules.scoreWeights?.career || 0.2);
          reasons.push('事业运势匹配');
        }
        if (aspect === 'health' && score >= (product.minHealthScore || 50)) {
          matchScore += score * (rules.scoreWeights?.health || 0.1);
          reasons.push('健康运势匹配');
        }
        if (aspect === 'overall' && score >= (product.minOverallScore || 60)) {
          matchScore += score * (rules.scoreWeights?.overall || 0.3);
          reasons.push('整体运势匹配');
        }
      }
    });

    return {
      ...product,
      matchScore: Math.round(matchScore),
      recommendReason: reasons.length > 0 ? 
        `${reasons.join('，')}，匹配度${Math.round(matchScore)}%` : 
        product.recommendReason || `匹配度${Math.round(matchScore)}%`
    };
  });

  // 过滤和排序
  return scoredProducts
    .filter((product: any) => product.matchScore >= (rules.minMatchScore || 60))
    .sort((a: any, b: any) => b.matchScore - a.matchScore)
    .slice(0, rules.maxRecommendations || 10);
}

export default router; 