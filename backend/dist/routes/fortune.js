"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("@/middleware/errorHandler");
const errorHandler_2 = require("@/middleware/errorHandler");
const Fortune_1 = __importDefault(require("@/models/Fortune"));
const User_1 = __importDefault(require("@/models/User"));
const fortuneCalculator_1 = require("@/utils/fortuneCalculator");
const joi_1 = __importDefault(require("joi"));
const router = (0, express_1.Router)();
const calculateFortuneSchema = joi_1.default.object({
    name: joi_1.default.string().min(2).max(20).required()
        .messages({
        'string.min': '姓名至少需要2个字符',
        'string.max': '姓名不能超过20个字符',
        'any.required': '姓名是必填项'
    }),
    birthday: joi_1.default.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required()
        .messages({
        'string.pattern.base': '生日格式必须为YYYY-MM-DD',
        'any.required': '生日是必填项'
    }),
    gender: joi_1.default.string().valid('male', 'female').required()
        .messages({
        'any.only': '性别必须是male或female',
        'any.required': '性别是必填项'
    }),
    language: joi_1.default.string().valid('zh-CN', 'zh-TW', 'en-US').optional()
        .messages({
        'any.only': '语言必须是zh-CN、zh-TW或en-US之一'
    })
});
router.post('/calculate', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { error, value } = calculateFortuneSchema.validate(req.body);
    if (error) {
        throw new errorHandler_2.ValidationError(error.details[0].message, error.details[0].path[0]);
    }
    const { name, birthday, gender, language } = value;
    const acceptLanguage = req.headers['accept-language'];
    const userLanguage = language ||
        (acceptLanguage ? acceptLanguage.split(',')[0]?.trim() : null) ||
        'zh-CN';
    const userId = `u_${name}_${birthday}_${gender}`;
    const today = new Date().toISOString().split('T')[0];
    let existingFortune = await Fortune_1.default.findOne({
        userId,
        'calculationMeta.date': today
    }).sort({ createdAt: -1 });
    if (existingFortune && !existingFortune.isExpired()) {
        const response = {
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
    const fortuneData = await (0, fortuneCalculator_1.generateFortune)({
        name,
        birthday,
        gender: gender,
        language: userLanguage,
    });
    const user = await User_1.default.findOrCreateUser({
        name,
        birthday,
        gender: gender,
        language: userLanguage,
    });
    const fortune = new Fortune_1.default(fortuneData);
    await fortune.save();
    await user.incrementFortuneCount();
    const response = {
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
router.get('/:fortuneId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fortuneId } = req.params;
    const fortune = await Fortune_1.default.findOne({ fortuneId });
    if (!fortune) {
        throw new errorHandler_2.NotFoundError('运势记录');
    }
    if (fortune.isExpired()) {
        throw new errorHandler_2.NotFoundError('运势记录已过期');
    }
    const response = {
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
router.get('/history/:userId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const [history, total] = await Promise.all([
        Fortune_1.default.find({ userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('fortuneId calculationMeta.date scores suggestions.overall userInfo'),
        Fortune_1.default.countDocuments({ userId })
    ]);
    if (history.length === 0) {
        throw new errorHandler_2.NotFoundError('用户历史记录');
    }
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
router.get('/stats/:userId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    const user = await User_1.default.findOne({ userId });
    if (!user) {
        throw new errorHandler_2.NotFoundError('用户');
    }
    const [totalCount, recentFortunes, avgScores] = await Promise.all([
        Fortune_1.default.countDocuments({ userId }),
        Fortune_1.default.find({ userId })
            .sort({ createdAt: -1 })
            .limit(30)
            .select('scores calculationMeta.date'),
        Fortune_1.default.aggregate([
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
router.delete('/:fortuneId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fortuneId } = req.params;
    const fortune = await Fortune_1.default.findOneAndDelete({ fortuneId });
    if (!fortune) {
        throw new errorHandler_2.NotFoundError('运势记录');
    }
    const user = await User_1.default.findOne({ userId: fortune.userId });
    if (user) {
        await user.decrementFortuneCount();
    }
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
router.post('/batch-calculate', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { requests } = req.body;
    if (!Array.isArray(requests) || requests.length === 0) {
        throw new errorHandler_2.ValidationError('requests must be a non-empty array');
    }
    if (requests.length > 10) {
        throw new errorHandler_2.ValidationError('Maximum 10 requests allowed per batch');
    }
    const results = [];
    const errors = [];
    for (let i = 0; i < requests.length; i++) {
        try {
            const request = requests[i];
            const { error, value } = calculateFortuneSchema.validate(request);
            if (error) {
                errors.push({
                    index: i,
                    error: error.details[0].message,
                    request
                });
                continue;
            }
            const fortuneData = await (0, fortuneCalculator_1.generateFortune)(value);
            const fortune = new Fortune_1.default(fortuneData);
            await fortune.save();
            results.push({
                index: i,
                fortuneId: fortune.fortuneId,
                userId: fortune.userId
            });
        }
        catch (error) {
            errors.push({
                index: i,
                error: error instanceof Error ? error.message : 'Unknown error',
                request: requests[i]
            });
        }
    }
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
exports.default = router;
//# sourceMappingURL=fortune.js.map