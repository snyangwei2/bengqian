"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("@/middleware/errorHandler");
const errorHandler_2 = require("@/middleware/errorHandler");
const Fortune_1 = __importDefault(require("@/models/Fortune"));
const Product_1 = __importDefault(require("@/models/Product"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const joi_1 = __importDefault(require("joi"));
const router = (0, express_1.Router)();
let productConfig;
try {
    const configPath = path_1.default.join(__dirname, '../config/products.json');
    const configData = fs_1.default.readFileSync(configPath, 'utf-8');
    productConfig = JSON.parse(configData);
}
catch (error) {
    console.error('❌ 加载商品配置失败:', error);
    productConfig = { products: [], recommendationRules: {} };
}
const productQuerySchema = joi_1.default.object({
    category: joi_1.default.string().optional(),
    page: joi_1.default.number().integer().min(1).optional(),
    limit: joi_1.default.number().integer().min(1).max(50).optional(),
    language: joi_1.default.string().valid('zh-CN', 'zh-TW', 'en-US').optional(),
    minPrice: joi_1.default.number().min(0).optional(),
    maxPrice: joi_1.default.number().min(0).optional(),
    fortuneAspects: joi_1.default.array().items(joi_1.default.string().valid('overall', 'love', 'career', 'wealth', 'health')).optional(),
    inStock: joi_1.default.boolean().optional()
});
const searchQuerySchema = joi_1.default.object({
    q: joi_1.default.string().min(1).max(100).required(),
    category: joi_1.default.string().optional(),
    language: joi_1.default.string().valid('zh-CN', 'zh-TW', 'en-US').optional()
});
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { error, value } = productQuerySchema.validate(req.query);
    if (error) {
        throw new errorHandler_2.ValidationError(error.details[0].message);
    }
    const { category, page = 1, limit = 20, language = 'zh-CN', minPrice, maxPrice, fortuneAspects, inStock = true } = value;
    const query = {};
    if (category) {
        query.category = category;
    }
    if (inStock) {
        query.status = 'active';
        query['inventory.stock'] = { $gt: 0 };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        query['pricing.price'] = {};
        if (minPrice !== undefined)
            query['pricing.price'].$gte = minPrice;
        if (maxPrice !== undefined)
            query['pricing.price'].$lte = maxPrice;
    }
    if (fortuneAspects && fortuneAspects.length > 0) {
        query['recommendation.fortuneAspects'] = { $in: fortuneAspects };
    }
    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
        Product_1.default.find(query)
            .sort({ 'inventory.sales': -1, createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Product_1.default.countDocuments(query)
    ]);
    const formattedProducts = products.map(product => ({
        id: product.productId,
        name: product.getLocalizedName(language),
        description: product.getLocalizedDescription(language),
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
router.get('/categories', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const language = req.query.language || 'zh-CN';
    const categories = await Product_1.default.aggregate([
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
    const categoryNames = {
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
router.get('/search', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { error, value } = searchQuerySchema.validate(req.query);
    if (error) {
        throw new errorHandler_2.ValidationError(error.details[0].message);
    }
    const { q: query, category, language = 'zh-CN' } = value;
    const searchConditions = {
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
    const products = await Product_1.default.find(searchConditions)
        .sort({ 'inventory.sales': -1, 'recommendation.matchScore': -1 })
        .limit(50);
    const formattedProducts = products.map(product => ({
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
        matchScore: product.recommendation.matchScore,
        tags: product.recommendation.tags
    }));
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
router.get('/:productId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId } = req.params;
    const language = req.query.language || 'zh-CN';
    const product = await Product_1.default.findOne({ productId, status: 'active' });
    if (!product) {
        throw new errorHandler_2.NotFoundError('商品');
    }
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
    const response = {
        code: 200,
        message: '获取商品详情成功',
        data: formattedProduct
    };
    res.json(response);
}));
router.get('/recommend/:fortuneId', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fortuneId } = req.params;
    const language = req.query.language || 'zh-CN';
    const strategy = req.query.strategy || 'hybrid';
    const limit = parseInt(req.query.limit) || 10;
    const diversityFactor = parseFloat(req.query.diversityFactor) || 0.3;
    const fortune = await Fortune_1.default.findOne({ fortuneId });
    if (!fortune) {
        throw new errorHandler_2.NotFoundError('运势记录');
    }
    if (fortune.expiresAt < new Date()) {
        throw new errorHandler_2.NotFoundError('运势记录已过期');
    }
    try {
        const { getProductRecommendations } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
        const recommendations = await getProductRecommendations(fortuneId, fortune.userId, {
            strategy: strategy,
            limit,
            minMatchScore: 60,
            includeOutOfStock: false,
            diversityFactor,
            personalizedWeight: 0.4,
            trendingWeight: 0.2,
            language
        });
        const productIds = recommendations.map(rec => rec.productId);
        const products = await Product_1.default.find({
            productId: { $in: productIds },
            status: 'active'
        });
        const productMap = new Map(products.map(p => [p.productId, p]));
        const formattedRecommendations = recommendations
            .map(rec => {
            const product = productMap.get(rec.productId);
            if (!product)
                return null;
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
        const response = {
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
    }
    catch (error) {
        console.warn('推荐引擎失败，降级到MongoDB聚合算法:', error);
        try {
            const recommendations = await Product_1.default.findRecommendedProducts(fortune.scores, language, {
                limit,
                minMatchScore: 60,
                includeOutOfStock: false,
                diversityFactor
            });
            const formattedRecommendations = recommendations.map((product) => ({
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
            const response = {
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
        }
        catch (mongoError) {
            console.warn('MongoDB聚合算法也失败，降级到旧算法:', mongoError);
            const recommendations = recommendProductsLegacy(fortune);
            const response = {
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
router.get('/recommendation/stats', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const { recommendationEngine } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
        const engineStats = recommendationEngine.getStatistics();
        const productStats = await Product_1.default.getRecommendationStats();
        const fortuneAspectStats = await Product_1.default.aggregate([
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
    }
    catch (error) {
        throw new errorHandler_2.ValidationError(`获取推荐统计失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}));
router.post('/recommendation/optimize', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const updateResult = await Product_1.default.batchUpdateRecommendationScores();
        const { recommendationEngine } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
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
    }
    catch (error) {
        throw new errorHandler_2.ValidationError(`推荐优化失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}));
router.post('/recommendation/test', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { testScores, strategies, language = 'zh-CN' } = req.body;
    if (!testScores) {
        throw new errorHandler_2.ValidationError('缺少测试运势分数');
    }
    try {
        const testResults = {};
        const testStrategies = strategies || ['fortune_based', 'trending', 'hybrid'];
        const mockFortuneId = `test_${Date.now()}`;
        for (const strategy of testStrategies) {
            try {
                const { getProductRecommendations } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
                const testFortune = new Fortune_1.default({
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
                const recommendations = await getProductRecommendations(mockFortuneId, undefined, {
                    strategy: strategy,
                    limit: 5,
                    minMatchScore: 50,
                    language: language
                });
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
                await Fortune_1.default.deleteOne({ fortuneId: mockFortuneId });
            }
            catch (strategyError) {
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
    }
    catch (error) {
        throw new errorHandler_2.ValidationError(`推荐算法测试失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}));
router.get('/recommendation/cache', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const { recommendationEngine } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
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
    }
    catch (error) {
        throw new errorHandler_2.ValidationError(`获取缓存状态失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}));
router.delete('/recommendation/cache', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const { recommendationEngine } = await Promise.resolve().then(() => __importStar(require('@/utils/recommendationEngine')));
        recommendationEngine.clearExpiredCache();
        const response = {
            code: 200,
            message: '推荐缓存清理完成',
            data: {
                clearedAt: new Date().toISOString()
            }
        };
        res.json(response);
    }
    catch (error) {
        throw new errorHandler_2.ValidationError(`清理缓存失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}));
router.post('/admin/reload', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const configPath = path_1.default.join(__dirname, '../config/products.json');
        const configData = fs_1.default.readFileSync(configPath, 'utf-8');
        productConfig = JSON.parse(configData);
        const response = {
            code: 200,
            message: '配置重载成功',
            data: {
                reloadedAt: new Date().toISOString(),
                affectedResources: ['products.json'],
                status: 'success',
            },
        };
        res.json(response);
    }
    catch (error) {
        const response = {
            code: 500,
            message: '配置重载失败',
            data: {
                reloadedAt: new Date().toISOString(),
                affectedResources: ['products.json'],
                status: 'failed',
            },
        };
        res.status(500).json(response);
    }
}));
function getCategoryIcon(category) {
    const icons = {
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
function generateRecommendReason(product, scores, language) {
    const reasons = [];
    const reasonMap = {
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
    product.recommendation.fortuneAspects.forEach((aspect) => {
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
function recommendProductsLegacy(fortune) {
    if (!productConfig.products || productConfig.products.length === 0) {
        return [];
    }
    const { scores } = fortune;
    const rules = productConfig.recommendationRules;
    const scoredProducts = productConfig.products.map((product) => {
        let matchScore = 0;
        let reasons = [];
        product.fortuneAspects.forEach((aspect) => {
            const score = scores[aspect];
            if (score) {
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
    return scoredProducts
        .filter((product) => product.matchScore >= (rules.minMatchScore || 60))
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, rules.maxRecommendations || 10);
}
exports.default = router;
//# sourceMappingURL=products.js.map