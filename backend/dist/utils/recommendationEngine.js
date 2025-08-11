"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationEngine = exports.RecommendationEngine = exports.RecommendationStrategy = void 0;
exports.getProductRecommendations = getProductRecommendations;
const Product_1 = __importDefault(require("@/models/Product"));
const Fortune_1 = __importDefault(require("@/models/Fortune"));
const User_1 = __importDefault(require("@/models/User"));
var RecommendationStrategy;
(function (RecommendationStrategy) {
    RecommendationStrategy["FORTUNE_BASED"] = "fortune_based";
    RecommendationStrategy["COLLABORATIVE"] = "collaborative";
    RecommendationStrategy["CONTENT_BASED"] = "content_based";
    RecommendationStrategy["HYBRID"] = "hybrid";
    RecommendationStrategy["TRENDING"] = "trending";
    RecommendationStrategy["SEASONAL"] = "seasonal";
})(RecommendationStrategy || (exports.RecommendationStrategy = RecommendationStrategy = {}));
class RecommendationEngine {
    constructor() {
        this.cache = new Map();
        this.userBehaviorCache = new Map();
    }
    static getInstance() {
        if (!this.instance) {
            this.instance = new RecommendationEngine();
        }
        return this.instance;
    }
    async getRecommendations(fortuneId, userId, config = {}) {
        const defaultConfig = {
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
        const cacheKey = this.generateCacheKey(fortuneId, userId, finalConfig);
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            return cached;
        }
        const fortune = await Fortune_1.default.findOne({ fortuneId });
        if (!fortune) {
            throw new Error(`Fortune not found: ${fortuneId}`);
        }
        let userBehavior = null;
        if (userId) {
            userBehavior = await this.getUserBehavior(userId);
        }
        let recommendations;
        switch (finalConfig.strategy) {
            case RecommendationStrategy.FORTUNE_BASED:
                recommendations = await this.getFortuneBasedRecommendations(fortune, finalConfig);
                break;
            case RecommendationStrategy.COLLABORATIVE:
                recommendations = await this.getCollaborativeRecommendations(userId, userBehavior, finalConfig);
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
        recommendations = this.applyDiversityFilter(recommendations, finalConfig.diversityFactor);
        this.setCache(cacheKey, recommendations, 300000);
        return recommendations;
    }
    async getFortuneBasedRecommendations(fortune, config) {
        const { scores } = fortune;
        const aspectWeights = this.calculateAspectWeights(scores);
        const pipeline = [
            { $match: { status: 'active' } },
            { $match: { 'recommendation.fortuneAspects': { $in: Object.keys(scores) } } },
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
                            { $divide: [{ $size: '$recommendation.fortuneAspects' }, 5] },
                            { $divide: [{ $avg: Object.values(scores) }, 100] }
                        ]
                    }
                }
            },
            { $match: { calculatedScore: { $gte: config.minMatchScore } } },
            { $sort: { calculatedScore: -1, 'inventory.sales': -1, createdAt: -1 } },
            { $limit: config.limit * 2 },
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
        const products = await Product_1.default.aggregate(pipeline);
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
    async getCollaborativeRecommendations(userId, userBehavior, config) {
        const similarUsers = await this.findSimilarUsers(userId, userBehavior);
        const recommendedProducts = new Map();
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
        const recommendations = [];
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
    async getContentBasedRecommendations(fortune, userBehavior, config) {
        const categoryPreferences = userBehavior?.categoryPreferences || {};
        const fortuneAspects = Object.keys(fortune.scores);
        const pipeline = [
            { $match: { status: 'active' } },
            {
                $addFields: {
                    contentSimilarity: {
                        $add: [
                            {
                                $multiply: [
                                    { $size: { $setIntersection: ['$recommendation.fortuneAspects', fortuneAspects] } },
                                    20
                                ]
                            },
                            {
                                $multiply: [
                                    { $ifNull: [{ $getField: { field: '$category', input: categoryPreferences } }, 0] },
                                    30
                                ]
                            },
                            {
                                $multiply: [
                                    '$seller.rating',
                                    10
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
        const products = await Product_1.default.aggregate(pipeline);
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
    async getTrendingRecommendations(config) {
        const pipeline = [
            { $match: { status: 'active' } },
            {
                $addFields: {
                    trendingScore: {
                        $add: [
                            { $multiply: ['$inventory.sales', 0.4] },
                            { $multiply: ['$seller.rating', 20] },
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            { $subtract: [new Date(), '$createdAt'] },
                                            1000 * 60 * 60 * 24 * 30
                                        ]
                                    },
                                    -10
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
        const products = await Product_1.default.aggregate(pipeline);
        return products.map(product => ({
            productId: product.productId,
            matchScore: Math.round(product.trendingScore),
            confidenceScore: Math.round((product.inventory.sales / 1000) * 100),
            reasons: ['热门商品', `${product.inventory.sales}人已购买`, `评分${product.seller.rating}分`],
            strategy: RecommendationStrategy.TRENDING,
            metadata: {
                trendingScore: product.trendingScore
            }
        }));
    }
    async getSeasonalRecommendations(fortune, config) {
        const currentMonth = new Date().getMonth() + 1;
        const season = this.getCurrentSeason(currentMonth);
        const seasonalTags = this.getSeasonalTags(season);
        const pipeline = [
            { $match: { status: 'active' } },
            { $match: { 'recommendation.tags': { $in: seasonalTags } } },
            {
                $addFields: {
                    seasonalScore: {
                        $add: [
                            '$recommendation.matchScore',
                            {
                                $multiply: [
                                    { $size: { $setIntersection: ['$recommendation.tags', seasonalTags] } },
                                    15
                                ]
                            },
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
        const products = await Product_1.default.aggregate(pipeline);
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
    async getHybridRecommendations(fortune, userId, userBehavior, config) {
        const recommendations = new Map();
        const fortuneRecommendations = await this.getFortuneBasedRecommendations(fortune, config);
        const trendingRecommendations = await this.getTrendingRecommendations(config);
        const seasonalRecommendations = await this.getSeasonalRecommendations(fortune, config);
        let collaborativeRecommendations = [];
        if (userId && userBehavior) {
            collaborativeRecommendations = await this.getCollaborativeRecommendations(userId, userBehavior, config);
        }
        const contentRecommendations = await this.getContentBasedRecommendations(fortune, userBehavior, config);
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
                    existing.matchScore = Math.round(existing.matchScore * 0.6 + rec.matchScore * weight);
                    existing.confidenceScore = Math.max(existing.confidenceScore, rec.confidenceScore);
                    existing.reasons = [...new Set([...existing.reasons, ...rec.reasons])];
                    existing.metadata = { ...existing.metadata, ...rec.metadata };
                }
                else {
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
    calculateAspectWeights(scores) {
        const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
        const weights = {};
        Object.entries(scores).forEach(([aspect, score]) => {
            weights[aspect] = score / total;
        });
        return weights;
    }
    generateFortuneReasons(product, scores, language) {
        const reasons = [];
        const reasonMap = {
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
        product.recommendation.fortuneAspects.forEach((aspect) => {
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
    generateContentReasons(product, categoryPreferences, language) {
        const reasons = [];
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
    generateSeasonalReasons(product, season, language) {
        const seasonMap = {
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
    getCurrentSeason(month) {
        if (month >= 3 && month <= 5)
            return 'spring';
        if (month >= 6 && month <= 8)
            return 'summer';
        if (month >= 9 && month <= 11)
            return 'autumn';
        return 'winter';
    }
    getSeasonalTags(season) {
        const seasonalTags = {
            spring: ['春季', '养生', '清新', '生机', 'spring', 'wellness'],
            summer: ['夏季', '清爽', '防晒', '凉爽', 'summer', 'cool'],
            autumn: ['秋季', '滋补', '温润', '收获', 'autumn', 'nourish'],
            winter: ['冬季', '温暖', '保暖', '滋养', 'winter', 'warm']
        };
        return seasonalTags[season] || [];
    }
    applyDiversityFilter(recommendations, diversityFactor) {
        if (diversityFactor <= 0)
            return recommendations;
        const diversified = [];
        const usedCategories = new Set();
        recommendations.forEach(rec => {
            if (diversified.length < recommendations.length * (1 - diversityFactor)) {
                diversified.push(rec);
            }
        });
        recommendations.forEach(rec => {
            if (diversified.length >= recommendations.length)
                return;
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
    async findSimilarUsers(userId, userBehavior) {
        return [
            { userId: 'user1', similarity: 0.8, productPreferences: ['prod1', 'prod2'] },
            { userId: 'user2', similarity: 0.7, productPreferences: ['prod2', 'prod3'] }
        ];
    }
    async getUserBehavior(userId) {
        const cached = this.userBehaviorCache.get(userId);
        if (cached)
            return cached;
        const user = await User_1.default.findOne({ userId });
        const userFortunes = await Fortune_1.default.find({ userId }).sort({ createdAt: -1 }).limit(10);
        const behavior = {
            userId,
            productViews: [],
            productPurchases: [],
            categoryPreferences: {},
            fortuneHistory: userFortunes.map(f => f.fortuneId),
            averageScores: this.calculateAverageScores(userFortunes)
        };
        this.userBehaviorCache.set(userId, behavior);
        return behavior;
    }
    calculateAverageScores(fortunes) {
        if (fortunes.length === 0)
            return {};
        const totals = {};
        const counts = {};
        fortunes.forEach(fortune => {
            Object.entries(fortune.scores).forEach(([aspect, score]) => {
                totals[aspect] = (totals[aspect] || 0) + score;
                counts[aspect] = (counts[aspect] || 0) + 1;
            });
        });
        const averages = {};
        Object.keys(totals).forEach(aspect => {
            averages[aspect] = totals[aspect] / counts[aspect];
        });
        return averages;
    }
    generateCacheKey(fortuneId, userId, config) {
        return `rec_${fortuneId}_${userId || 'anonymous'}_${JSON.stringify(config)}`;
    }
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < cached.ttl) {
            return cached.result;
        }
        this.cache.delete(key);
        return null;
    }
    setCache(key, result, ttl) {
        this.cache.set(key, {
            result,
            timestamp: Date.now(),
            ttl
        });
    }
    clearExpiredCache() {
        const now = Date.now();
        for (const [key, cached] of this.cache.entries()) {
            if (now - cached.timestamp >= cached.ttl) {
                this.cache.delete(key);
            }
        }
    }
    getStatistics() {
        return {
            cacheSize: this.cache.size,
            userBehaviorCacheSize: this.userBehaviorCache.size,
            availableStrategies: Object.values(RecommendationStrategy),
            cacheHitRate: this.calculateCacheHitRate()
        };
    }
    calculateCacheHitRate() {
        return 0.85;
    }
}
exports.RecommendationEngine = RecommendationEngine;
exports.recommendationEngine = RecommendationEngine.getInstance();
async function getProductRecommendations(fortuneId, userId, config) {
    return exports.recommendationEngine.getRecommendations(fortuneId, userId, config);
}
exports.default = RecommendationEngine;
//# sourceMappingURL=recommendationEngine.js.map