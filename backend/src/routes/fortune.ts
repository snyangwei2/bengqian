import { Router, Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { ValidationError, NotFoundError } from '@/middleware/errorHandler';
import { FortuneCalculateRequest, FortuneCalculateResponse, Language, Gender } from '@/types/api';
import Fortune from '@/models/Fortune';
import User from '@/models/User';
import { generateFortune } from '@/utils/fortuneCalculator';
import Joi from 'joi';

const router = Router();

// 请求验证Schema
const calculateFortuneSchema = Joi.object({
  name: Joi.string().min(2).max(20).required()
    .messages({
      'string.min': '姓名至少需要2个字符',
      'string.max': '姓名不能超过20个字符',
      'any.required': '姓名是必填项'
    }),
  birthday: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required()
    .messages({
      'string.pattern.base': '生日格式必须为YYYY-MM-DD',
      'any.required': '生日是必填项'
    }),
  gender: Joi.string().valid('male', 'female').required()
    .messages({
      'any.only': '性别必须是male或female',
      'any.required': '性别是必填项'
    }),
  language: Joi.string().valid('zh-CN', 'zh-TW', 'en-US').optional()
    .messages({
      'any.only': '语言必须是zh-CN、zh-TW或en-US之一'
    })
});

// POST /api/fortune/calculate - 运势计算
router.post('/calculate', asyncHandler(async (req: Request, res: Response) => {
  // 请求验证
  const { error, value } = calculateFortuneSchema.validate(req.body);
  if (error) {
    throw new ValidationError(error.details[0].message, error.details[0].path[0] as string);
  }

  const { name, birthday, gender, language } = value as FortuneCalculateRequest;
  
  // 从请求头获取语言偏好（如果未在body中指定）
  const acceptLanguage = req.headers['accept-language'];
  const userLanguage = language || 
    (acceptLanguage ? acceptLanguage.split(',')[0]?.trim() as Language : null) || 
    'zh-CN';

  // 生成用户ID
  const userId = `u_${name}_${birthday}_${gender}`;
  
  // 获取今日日期
  const today = new Date().toISOString().split('T')[0];
  
  // 检查今日是否已有运势记录（确保幂等性）
  let existingFortune = await Fortune.findOne({
    userId,
    'calculationMeta.date': today
  }).sort({ createdAt: -1 });

  if (existingFortune && !existingFortune.isExpired()) {
    // 返回现有运势记录
    const response: FortuneCalculateResponse = {
      code: 200,
      message: '运势计算成功',
      data: {
        fortuneId: existingFortune.fortuneId,
        userId: existingFortune.userId,
        userInfo: {
          name: existingFortune.userInfo.name,
          birthday: existingFortune.userInfo.birthday,
          gender: existingFortune.userInfo.gender,
          language: existingFortune.userInfo.language,
          zodiacSign: existingFortune.userInfo.zodiacSign,
        },
        scores: existingFortune.scores,
        luckyElements: existingFortune.luckyElements,
        suggestions: existingFortune.suggestions,
        calculationMeta: {
          seed: existingFortune.calculationMeta.seed,
          date: existingFortune.calculationMeta.date,
          algorithm: existingFortune.calculationMeta.algorithm,
        },
        createdAt: existingFortune.createdAt.toISOString(),
        expiresAt: existingFortune.expiresAt.toISOString(),
      }
    };
    
    return res.json(response);
  }

  // 生成新的运势记录
  const fortuneData = await generateFortune({
    name,
    birthday,
    gender: gender as Gender,
    language: userLanguage,
  });

  // 创建或更新用户记录
  const user = await User.findOrCreateUser({
    name,
    birthday,
    gender: gender as Gender,
    language: userLanguage,
  });

  // 保存运势记录到数据库
  const fortune = new Fortune(fortuneData);
  await fortune.save();

  // 更新用户统计
  await user.incrementFortuneCount();

  // 构建响应
  const response: FortuneCalculateResponse = {
    code: 200,
    message: '运势计算成功',
    data: {
      fortuneId: fortune.fortuneId,
      userId: fortune.userId,
      userInfo: {
        name: fortune.userInfo.name,
        birthday: fortune.userInfo.birthday,
        gender: fortune.userInfo.gender,
        language: fortune.userInfo.language,
        zodiacSign: fortune.userInfo.zodiacSign,
      },
      scores: fortune.scores,
      luckyElements: fortune.luckyElements,
      suggestions: fortune.suggestions,
      calculationMeta: {
        seed: fortune.calculationMeta.seed,
        date: fortune.calculationMeta.date,
        algorithm: fortune.calculationMeta.algorithm,
      },
      createdAt: fortune.createdAt.toISOString(),
      expiresAt: fortune.expiresAt.toISOString(),
    }
  };

  res.json(response);
}));

// GET /api/fortune/:fortuneId - 获取运势详情
router.get('/:fortuneId', asyncHandler(async (req: Request, res: Response) => {
  const { fortuneId } = req.params;

  const fortune = await Fortune.findOne({ fortuneId });
  
  if (!fortune) {
    throw new NotFoundError('运势记录');
  }

  // 检查是否过期
  if (fortune.isExpired()) {
    throw new NotFoundError('运势记录已过期');
  }

  // 构建响应
  const response: FortuneCalculateResponse = {
    code: 200,
    message: '获取运势详情成功',
    data: {
      fortuneId: fortune.fortuneId,
      userId: fortune.userId,
      userInfo: {
        name: fortune.userInfo.name,
        birthday: fortune.userInfo.birthday,
        gender: fortune.userInfo.gender,
        language: fortune.userInfo.language,
        zodiacSign: fortune.userInfo.zodiacSign,
      },
      scores: fortune.scores,
      luckyElements: fortune.luckyElements,
      suggestions: fortune.suggestions,
      calculationMeta: {
        seed: fortune.calculationMeta.seed,
        date: fortune.calculationMeta.date,
        algorithm: fortune.calculationMeta.algorithm,
      },
      createdAt: fortune.createdAt.toISOString(),
      expiresAt: fortune.expiresAt.toISOString(),
    }
  };

  res.json(response);
}));

// GET /api/fortune/history/:userId - 获取用户历史记录
router.get('/history/:userId', asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  // 查询历史记录
  const [history, total] = await Promise.all([
    Fortune.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('fortuneId calculationMeta.date scores suggestions.overall userInfo'),
    Fortune.countDocuments({ userId })
  ]);

  if (history.length === 0) {
    throw new NotFoundError('用户历史记录');
  }

  // 构建响应
  const response = {
    code: 200,
    message: '获取历史记录成功',
    data: {
      userId,
      history: history.map(item => ({
        fortuneId: item.fortuneId,
        date: item.calculationMeta.date,
        scores: item.scores,
        summary: item.suggestions.overall.substring(0, 100) + '...',
        userInfo: {
          name: item.userInfo.name,
          birthday: item.userInfo.birthday,
          gender: item.userInfo.gender
        }
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      },
    },
  };

  res.json(response);
}));

// GET /api/fortune/stats/:userId - 获取用户统计信息
router.get('/stats/:userId', asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;

  // 查询用户信息
  const user = await User.findOne({ userId });
  if (!user) {
    throw new NotFoundError('用户');
  }

  // 查询运势统计
  const [totalCount, recentFortunes, avgScores] = await Promise.all([
    Fortune.countDocuments({ userId }),
    Fortune.find({ userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select('scores calculationMeta.date'),
    Fortune.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          avgOverall: { $avg: '$scores.overall' },
          avgLove: { $avg: '$scores.love' },
          avgCareer: { $avg: '$scores.career' },
          avgWealth: { $avg: '$scores.wealth' },
          avgHealth: { $avg: '$scores.health' },
          maxOverall: { $max: '$scores.overall' },
          minOverall: { $min: '$scores.overall' }
        }
      }
    ])
  ]);

  const stats = avgScores[0] || {
    avgOverall: 0,
    avgLove: 0,
    avgCareer: 0,
    avgWealth: 0,
    avgHealth: 0,
    maxOverall: 0,
    minOverall: 0
  };

  // 构建响应
  const response = {
    code: 200,
    message: '获取用户统计成功',
    data: {
      userId,
      userInfo: {
        name: user.profile.name,
        birthday: user.profile.birthday,
        gender: user.profile.gender,
        zodiacSign: user.profile.zodiacSign,
        joinDate: user.createdAt.toISOString()
      },
      statistics: {
        totalFortuneCount: totalCount,
        averageScores: {
          overall: Math.round(stats.avgOverall || 0),
          love: Math.round(stats.avgLove || 0),
          career: Math.round(stats.avgCareer || 0),
          wealth: Math.round(stats.avgWealth || 0),
          health: Math.round(stats.avgHealth || 0)
        },
        bestScore: Math.round(stats.maxOverall || 0),
        worstScore: Math.round(stats.minOverall || 0),
        recentTrend: recentFortunes.map(f => ({
          date: f.calculationMeta.date,
          score: f.scores.overall
        }))
      }
    }
  };

  res.json(response);
}));

// DELETE /api/fortune/:fortuneId - 删除运势记录
router.delete('/:fortuneId', asyncHandler(async (req: Request, res: Response) => {
  const { fortuneId } = req.params;

  const fortune = await Fortune.findOneAndDelete({ fortuneId });
  
  if (!fortune) {
    throw new NotFoundError('运势记录');
  }

  // 更新用户统计
  const user = await User.findOne({ userId: fortune.userId });
  if (user) {
    await user.decrementFortuneCount();
  }

  // 构建响应
  const response = {
    code: 200,
    message: '删除运势记录成功',
    data: {
      fortuneId,
      deletedAt: new Date().toISOString()
    }
  };

  res.json(response);
}));

// POST /api/fortune/batch-calculate - 批量运势计算（管理员功能）
router.post('/batch-calculate', asyncHandler(async (req: Request, res: Response) => {
  const { requests } = req.body;
  
  if (!Array.isArray(requests) || requests.length === 0) {
    throw new ValidationError('requests must be a non-empty array');
  }

  if (requests.length > 10) {
    throw new ValidationError('Maximum 10 requests allowed per batch');
  }

  const results = [];
  const errors = [];

  for (let i = 0; i < requests.length; i++) {
    try {
      const request = requests[i];
      
      // 验证单个请求
      const { error, value } = calculateFortuneSchema.validate(request);
      if (error) {
        errors.push({
          index: i,
          error: error.details[0].message,
          request
        });
        continue;
      }

      // 生成运势
      const fortuneData = await generateFortune(value);
      const fortune = new Fortune(fortuneData);
      await fortune.save();

      results.push({
        index: i,
        fortuneId: fortune.fortuneId,
        userId: fortune.userId
      });

    } catch (error) {
      errors.push({
        index: i,
        error: error instanceof Error ? error.message : 'Unknown error',
        request: requests[i]
      });
    }
  }

  // 构建响应
  const response = {
    code: 200,
    message: '批量运势计算完成',
    data: {
      total: requests.length,
      successful: results.length,
      failed: errors.length,
      results,
      errors,
      processedAt: new Date().toISOString()
    }
  };

  res.json(response);
}));

export default router; 