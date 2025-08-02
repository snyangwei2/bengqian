import { Router, Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { NotFoundError } from '@/middleware/errorHandler';
import { ProductRecommendResponse } from '@/types/api';
import Fortune from '@/models/Fortune';
import fs from 'fs';
import path from 'path';

const router = Router();

// 加载商品配置
let productConfig: any;
try {
  const configPath = path.join(__dirname, '../config/products.json');
  const configData = fs.readFileSync(configPath, 'utf-8');
  productConfig = JSON.parse(configData);
} catch (error) {
  console.error('❌ 加载商品配置失败:', error);
  productConfig = { products: [], recommendationRules: {} };
}

// 商品推荐算法
function recommendProducts(fortune: any) {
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

// GET /api/products/recommend/:fortuneId - 获取商品推荐
router.get('/recommend/:fortuneId', asyncHandler(async (req: Request, res: Response) => {
  const { fortuneId } = req.params;

  // 查找运势记录
  const fortune = await Fortune.findOne({ fortuneId });
  
  if (!fortune) {
    throw new NotFoundError('运势记录');
  }

  // 检查是否过期
  if (fortune.expiresAt < new Date()) {
    throw new NotFoundError('运势记录已过期');
  }

  // 生成商品推荐
  const recommendations = recommendProducts(fortune);

  // 构建响应
  const response: ProductRecommendResponse = {
    code: 200,
    message: '获取推荐成功',
    data: {
      fortuneId,
      recommendations,
      total: recommendations.length,
      recommendationMeta: {
        algorithm: productConfig.algorithm?.name || 'fortune-based-recommendation',
        version: productConfig.algorithm?.version || 'v1.0',
        calculatedAt: new Date().toISOString(),
      },
    },
  };

  res.json(response);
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

export default router; 