"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Product = void 0;
const mongoose_1 = require("mongoose");
const ProductSchema = new mongoose_1.Schema({
    productId: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    category: {
        type: String,
        required: true,
        enum: ['风水摆件', '水晶饰品', '珠宝首饰', '健康养生', '书籍文化', '美妆护肤', '生活用品'],
        index: true,
    },
    status: {
        type: String,
        required: true,
        enum: ['active', 'inactive', 'sold_out'],
        default: 'active',
        index: true,
    },
    name: {
        'zh-CN': {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 100,
        },
        'zh-TW': {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 100,
        },
        'en-US': {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 100,
        },
    },
    description: {
        'zh-CN': {
            type: String,
            required: true,
            minlength: 10,
            maxlength: 500,
        },
        'zh-TW': {
            type: String,
            required: true,
            minlength: 10,
            maxlength: 500,
        },
        'en-US': {
            type: String,
            required: true,
            minlength: 10,
            maxlength: 500,
        },
    },
    pricing: {
        price: {
            type: Number,
            required: true,
            min: 0,
            index: true,
        },
        originalPrice: {
            type: Number,
            min: 0,
        },
        currency: {
            type: String,
            required: true,
            enum: ['CNY', 'USD', 'EUR', 'HKD', 'TWD'],
            default: 'CNY',
        },
        discount: {
            type: Number,
            min: 0,
            max: 100,
        },
    },
    images: {
        thumbnail: {
            type: String,
            required: true,
            match: /^https?:\/\/.+/,
        },
        medium: {
            type: String,
            required: true,
            match: /^https?:\/\/.+/,
        },
        large: {
            type: String,
            required: true,
            match: /^https?:\/\/.+/,
        },
        gallery: [{
                type: String,
                match: /^https?:\/\/.+/,
            }],
    },
    seller: {
        name: {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 50,
        },
        rating: {
            type: Number,
            required: true,
            min: 0,
            max: 5,
        },
        location: {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 50,
        },
    },
    inventory: {
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        sales: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
            index: true,
        },
        reserved: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
    },
    recommendation: {
        fortuneAspects: [{
                type: String,
                required: true,
                enum: ['overall', 'love', 'career', 'wealth', 'health'],
            }],
        matchScore: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
            default: 60,
        },
        minScores: {
            overall: { type: Number, min: 0, max: 100 },
            love: { type: Number, min: 0, max: 100 },
            career: { type: Number, min: 0, max: 100 },
            wealth: { type: Number, min: 0, max: 100 },
            health: { type: Number, min: 0, max: 100 },
        },
        tags: [{
                type: String,
                maxlength: 20,
            }],
    },
}, {
    timestamps: true,
    collection: 'products',
});
ProductSchema.index({ category: 1, status: 1 }, { name: 'category_status_idx' });
ProductSchema.index({ 'recommendation.fortuneAspects': 1 }, { name: 'fortune_aspects_idx' });
ProductSchema.index({ 'pricing.price': 1 }, { name: 'price_idx' });
ProductSchema.index({ 'inventory.sales': -1 }, { name: 'sales_desc_idx' });
ProductSchema.index({ 'recommendation.matchScore': -1 }, { name: 'match_score_desc_idx' });
ProductSchema.index({
    'recommendation.fortuneAspects': 1,
    status: 1,
    'pricing.price': 1
}, { name: 'recommendation_composite_idx' });
ProductSchema.pre('save', function (next) {
    if (this.isModified()) {
        this.updatedAt = new Date();
    }
    next();
});
ProductSchema.statics.findRecommendedProducts = function (scores, language = 'zh-CN', options = {}) {
    const { limit = 10, minMatchScore = 60, includeOutOfStock = false, strategy = 'hybrid', diversityFactor = 0.3 } = options;
    const fortuneAspects = Object.keys(scores);
    const aspectWeights = {};
    const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
    Object.entries(scores).forEach(([aspect, score]) => {
        aspectWeights[aspect] = score / totalScore;
    });
    const pipeline = [
        { $match: { status: 'active' } },
        ...(includeOutOfStock ? [] : [
            { $match: { 'inventory.stock': { $gt: 0 } } }
        ]),
        { $match: { 'recommendation.fortuneAspects': { $in: fortuneAspects } } },
        {
            $addFields: {
                fortuneMatchScore: {
                    $let: {
                        vars: {
                            matchedAspects: {
                                $filter: {
                                    input: '$recommendation.fortuneAspects',
                                    cond: { $in: ['$$this', fortuneAspects] }
                                }
                            }
                        },
                        in: {
                            $multiply: [
                                { $size: '$$matchedAspects' },
                                { $divide: [{ $avg: Object.values(scores) }, 5] }
                            ]
                        }
                    }
                },
                qualityScore: {
                    $add: [
                        { $multiply: ['$seller.rating', 10] },
                        { $multiply: [{ $ln: { $add: ['$inventory.sales', 1] } }, 5] },
                        { $cond: [{ $gt: ['$pricing.discount', 0] }, 5, 0] }
                    ]
                },
                freshnessScore: {
                    $multiply: [
                        {
                            $divide: [
                                { $subtract: [new Date(), '$createdAt'] },
                                1000 * 60 * 60 * 24 * 30
                            ]
                        },
                        -2
                    ]
                },
                stockHealthScore: {
                    $cond: [
                        { $gt: ['$inventory.stock', 10] },
                        5,
                        { $multiply: [{ $divide: ['$inventory.stock', 10] }, 5] }
                    ]
                }
            }
        },
        {
            $addFields: {
                calculatedScore: {
                    $add: [
                        '$recommendation.matchScore',
                        '$fortuneMatchScore',
                        { $multiply: ['$qualityScore', 0.3] },
                        { $multiply: ['$freshnessScore', 0.1] },
                        { $multiply: ['$stockHealthScore', 0.1] }
                    ]
                },
                confidenceScore: {
                    $multiply: [
                        { $divide: [
                                { $size: { $setIntersection: ['$recommendation.fortuneAspects', fortuneAspects] } },
                                { $size: '$recommendation.fortuneAspects' }
                            ] },
                        {
                            $add: [
                                { $cond: [{ $gt: ['$seller.rating', 0] }, 0.2, 0] },
                                { $cond: [{ $gt: ['$inventory.sales', 0] }, 0.2, 0] },
                                { $cond: [{ $ne: ['$images.thumbnail', ''] }, 0.2, 0] },
                                { $cond: [{ $gt: [{ $size: '$recommendation.tags' }, 0] }, 0.2, 0] },
                                0.2
                            ]
                        },
                        100
                    ]
                }
            }
        },
        { $match: { calculatedScore: { $gte: minMatchScore } } },
        {
            $sort: {
                calculatedScore: -1,
                confidenceScore: -1,
                'inventory.sales': -1,
                createdAt: -1
            }
        },
        { $limit: Math.min(limit * 3, 100) },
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
                confidenceScore: 1,
                fortuneMatchScore: 1,
                qualityScore: 1,
                createdAt: 1,
                updatedAt: 1
            }
        }
    ];
    return this.aggregate(pipeline).then((products) => {
        if (diversityFactor > 0) {
            products = applyDiversityFilter(products, diversityFactor, limit);
        }
        return products.slice(0, limit);
    });
};
function applyDiversityFilter(products, diversityFactor, limit) {
    const diversified = [];
    const categoryCount = {};
    const maxPerCategory = Math.max(1, Math.floor(limit / 5));
    products.forEach(product => {
        const category = product.category;
        const currentCount = categoryCount[category] || 0;
        if (currentCount < maxPerCategory || diversified.length < limit * (1 - diversityFactor)) {
            diversified.push(product);
            categoryCount[category] = currentCount + 1;
        }
    });
    products.forEach(product => {
        if (diversified.length >= limit)
            return;
        const category = product.category;
        const isAlreadyIncluded = diversified.some(p => p.productId === product.productId);
        if (!isAlreadyIncluded && (categoryCount[category] || 0) === 0) {
            diversified.push(product);
            categoryCount[category] = (categoryCount[category] || 0) + 1;
        }
    });
    return diversified;
}
ProductSchema.statics.getRecommendationStats = function () {
    return this.aggregate([
        { $match: { status: 'active' } },
        {
            $group: {
                _id: null,
                totalProducts: { $sum: 1 },
                avgMatchScore: { $avg: '$recommendation.matchScore' },
                avgRating: { $avg: '$seller.rating' },
                totalSales: { $sum: '$inventory.sales' },
                categoryDistribution: {
                    $push: '$category'
                },
                fortuneAspectDistribution: {
                    $push: '$recommendation.fortuneAspects'
                }
            }
        },
        {
            $project: {
                totalProducts: 1,
                avgMatchScore: { $round: ['$avgMatchScore', 2] },
                avgRating: { $round: ['$avgRating', 2] },
                totalSales: 1,
                uniqueCategories: { $size: { $setUnion: ['$categoryDistribution', []] } },
                totalFortuneAspects: { $size: { $reduce: {
                            input: '$fortuneAspectDistribution',
                            initialValue: [],
                            in: { $setUnion: ['$$value', '$$this'] }
                        } } }
            }
        }
    ]);
};
ProductSchema.statics.batchUpdateRecommendationScores = function () {
    return this.aggregate([
        { $match: { status: 'active' } },
        {
            $addFields: {
                newMatchScore: {
                    $min: [
                        100,
                        {
                            $add: [
                                { $multiply: ['$seller.rating', 15] },
                                { $multiply: [{ $ln: { $add: ['$inventory.sales', 1] } }, 8] },
                                { $multiply: [{ $size: '$recommendation.fortuneAspects' }, 5] },
                                { $cond: [{ $gt: ['$pricing.discount', 0] }, 10, 0] }
                            ]
                        }
                    ]
                }
            }
        }
    ]).then((results) => {
        const bulkOps = results.map(product => ({
            updateOne: {
                filter: { productId: product.productId },
                update: { $set: { 'recommendation.matchScore': product.newMatchScore } }
            }
        }));
        return this.bulkWrite(bulkOps);
    });
};
ProductSchema.statics.findByCategory = function (category, language = 'zh-CN', page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    return this.find({ category, status: 'active' })
        .select({
        productId: 1,
        category: 1,
        [`name.${language}`]: 1,
        [`description.${language}`]: 1,
        pricing: 1,
        images: 1,
        seller: 1,
        inventory: 1,
        recommendation: 1
    })
        .sort({ 'inventory.sales': -1, createdAt: -1 })
        .skip(skip)
        .limit(limit);
};
ProductSchema.methods.getLocalizedName = function (language = 'zh-CN') {
    return this.name[language] || this.name['zh-CN'];
};
ProductSchema.methods.getLocalizedDescription = function (language = 'zh-CN') {
    return this.description[language] || this.description['zh-CN'];
};
ProductSchema.methods.isAvailable = function () {
    return this.status === 'active' && (this.inventory.stock - this.inventory.reserved) > 0;
};
ProductSchema.methods.getDiscountedPrice = function () {
    if (this.pricing.discount && this.pricing.originalPrice) {
        return this.pricing.originalPrice * (1 - this.pricing.discount / 100);
    }
    return this.pricing.price;
};
ProductSchema.methods.incrementSales = function (quantity = 1) {
    this.inventory.sales += quantity;
    if (this.inventory.stock >= quantity) {
        this.inventory.stock -= quantity;
    }
    return this.save();
};
exports.Product = (0, mongoose_1.model)('Product', ProductSchema);
exports.default = exports.Product;
//# sourceMappingURL=Product.js.map