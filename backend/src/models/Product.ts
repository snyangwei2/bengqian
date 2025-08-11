import { Schema, model, Document } from 'mongoose';
import { Language } from '@/types/api';

// Product文档类型定义
export interface ProductDocument extends Document {
  productId: string;
  category: string;
  status: 'active' | 'inactive' | 'sold_out';
  
  name: {
    'zh-CN': string;
    'zh-TW': string;
    'en-US': string;
  };
  
  description: {
    'zh-CN': string;
    'zh-TW': string;
    'en-US': string;
  };
  
  pricing: {
    price: number;
    originalPrice?: number;
    currency: string;
    discount?: number;
  };
  
  images: {
    thumbnail: string;
    medium: string;
    large: string;
    gallery?: string[];
  };
  
  seller: {
    name: string;
    rating: number;
    location: string;
  };
  
  inventory: {
    stock: number;
    sales: number;
    reserved: number;
  };
  
  recommendation: {
    fortuneAspects: string[];
    matchScore: number;
    minScores: {
      overall?: number;
      love?: number;
      career?: number;
      wealth?: number;
      health?: number;
    };
    tags: string[];
  };
  
  createdAt: Date;
  updatedAt: Date;
}

// Product Schema定义
const ProductSchema = new Schema<ProductDocument>({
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
  
  // 多语言名称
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
  
  // 多语言描述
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
  
  // 价格信息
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
  
  // 商品图片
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
  
  // 商家信息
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
  
  // 库存信息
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
  
  // 推荐配置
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

// 索引设置
ProductSchema.index({ category: 1, status: 1 }, { name: 'category_status_idx' });
ProductSchema.index({ 'recommendation.fortuneAspects': 1 }, { name: 'fortune_aspects_idx' });
ProductSchema.index({ 'pricing.price': 1 }, { name: 'price_idx' });
ProductSchema.index({ 'inventory.sales': -1 }, { name: 'sales_desc_idx' });
ProductSchema.index({ 'recommendation.matchScore': -1 }, { name: 'match_score_desc_idx' });

// 复合索引 - 商品推荐优化
ProductSchema.index({ 
  'recommendation.fortuneAspects': 1, 
  status: 1,
  'pricing.price': 1 
}, { name: 'recommendation_composite_idx' });

// 中间件：更新时自动设置updatedAt
ProductSchema.pre('save', function(next) {
  if (this.isModified()) {
    this.updatedAt = new Date();
  }
  next();
});

// 静态方法：根据运势维度查找推荐商品（增强版）
ProductSchema.statics.findRecommendedProducts = function(
  scores: Record<string, number>,
  language: Language = 'zh-CN',
  options: {
    limit?: number;
    minMatchScore?: number;
    includeOutOfStock?: boolean;
    strategy?: string;
    diversityFactor?: number;
  } = {}
) {
  const {
    limit = 10,
    minMatchScore = 60,
    includeOutOfStock = false,
    strategy = 'hybrid',
    diversityFactor = 0.3
  } = options;

  // 获取运势维度
  const fortuneAspects = Object.keys(scores);
  
  // 计算运势维度权重
  const aspectWeights: Record<string, number> = {};
  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
  Object.entries(scores).forEach(([aspect, score]) => {
    aspectWeights[aspect] = score / totalScore;
  });

  const pipeline = [
    // 匹配活跃商品
    { $match: { status: 'active' } },
    
    // 可选：包含缺货商品
    ...(includeOutOfStock ? [] : [
      { $match: { 'inventory.stock': { $gt: 0 } } }
    ]),
    
    // 匹配运势维度
    { $match: { 'recommendation.fortuneAspects': { $in: fortuneAspects } } },
    
    // 添加复杂的匹配分数计算
    {
      $addFields: {
        // 运势维度匹配分数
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
                { $divide: [{ $avg: Object.values(scores) }, 5] } // 归一化到20分
              ]
            }
          }
        },
        
        // 商品质量分数
        qualityScore: {
          $add: [
            { $multiply: ['$seller.rating', 10] }, // 评分权重
            { $multiply: [{ $ln: { $add: ['$inventory.sales', 1] } }, 5] }, // 销量权重（对数缩放）
            { $cond: [{ $gt: ['$pricing.discount', 0] }, 5, 0] } // 折扣加分
          ]
        },
        
        // 时间新鲜度分数
        freshnessScore: {
          $multiply: [
            {
              $divide: [
                { $subtract: [new Date(), '$createdAt'] },
                1000 * 60 * 60 * 24 * 30 // 30天毫秒数
              ]
            },
            -2 // 越新分数越高，最多加2分
          ]
        },
        
        // 库存健康度分数
        stockHealthScore: {
          $cond: [
            { $gt: ['$inventory.stock', 10] },
            5,
            { $multiply: [{ $divide: ['$inventory.stock', 10] }, 5] }
          ]
        }
      }
    },
    
    // 计算最终匹配分数
    {
      $addFields: {
        calculatedScore: {
          $add: [
            '$recommendation.matchScore', // 基础匹配分数
            '$fortuneMatchScore',         // 运势匹配分数
            { $multiply: ['$qualityScore', 0.3] },      // 质量分数权重
            { $multiply: ['$freshnessScore', 0.1] },    // 新鲜度权重
            { $multiply: ['$stockHealthScore', 0.1] }   // 库存健康度权重
          ]
        },
        
        // 置信度分数
        confidenceScore: {
          $multiply: [
            // 运势维度匹配程度
            { $divide: [
              { $size: { $setIntersection: ['$recommendation.fortuneAspects', fortuneAspects] } },
              { $size: '$recommendation.fortuneAspects' }
            ]},
            // 商品数据完整性
            {
              $add: [
                { $cond: [{ $gt: ['$seller.rating', 0] }, 0.2, 0] },
                { $cond: [{ $gt: ['$inventory.sales', 0] }, 0.2, 0] },
                { $cond: [{ $ne: ['$images.thumbnail', ''] }, 0.2, 0] },
                { $cond: [{ $gt: [{ $size: '$recommendation.tags' }, 0] }, 0.2, 0] },
                0.2 // 基础分
              ]
            },
            100
          ]
        }
      }
    },
    
    // 过滤低分商品
    { $match: { calculatedScore: { $gte: minMatchScore } } },
    
    // 多维度排序
    { 
      $sort: { 
        calculatedScore: -1 as const, 
        confidenceScore: -1 as const,
        'inventory.sales': -1 as const, 
        createdAt: -1 as const 
      } 
    },
    
    // 获取更多结果用于多样性过滤
    { $limit: Math.min(limit * 3, 100) },
    
    // 投影需要的字段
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

  return this.aggregate(pipeline).then((products: any[]) => {
    // 应用多样性过滤
    if (diversityFactor > 0) {
      products = applyDiversityFilter(products, diversityFactor, limit);
    }
    
    return products.slice(0, limit);
  });
};

// 多样性过滤函数
function applyDiversityFilter(products: any[], diversityFactor: number, limit: number): any[] {
  const diversified: any[] = [];
  const categoryCount: Record<string, number> = {};
  const maxPerCategory = Math.max(1, Math.floor(limit / 5)); // 最多5个分类
  
  // 第一轮：添加高分商品，但限制每个分类的数量
  products.forEach(product => {
    const category = product.category;
    const currentCount = categoryCount[category] || 0;
    
    if (currentCount < maxPerCategory || diversified.length < limit * (1 - diversityFactor)) {
      diversified.push(product);
      categoryCount[category] = currentCount + 1;
    }
  });
  
  // 第二轮：填充剩余位置，优先选择未出现的分类
  products.forEach(product => {
    if (diversified.length >= limit) return;
    
    const category = product.category;
    const isAlreadyIncluded = diversified.some(p => p.productId === product.productId);
    
    if (!isAlreadyIncluded && (categoryCount[category] || 0) === 0) {
      diversified.push(product);
      categoryCount[category] = (categoryCount[category] || 0) + 1;
    }
  });
  
  return diversified;
}

// 静态方法：获取推荐统计信息
ProductSchema.statics.getRecommendationStats = function() {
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
        }}}
      }
    }
  ]);
};

// 静态方法：批量更新推荐分数
ProductSchema.statics.batchUpdateRecommendationScores = function() {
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
  ]).then((results: any[]) => {
    const bulkOps = results.map(product => ({
      updateOne: {
        filter: { productId: product.productId },
        update: { $set: { 'recommendation.matchScore': product.newMatchScore } }
      }
    }));
    
    return this.bulkWrite(bulkOps);
  });
};

// 静态方法：根据分类查找商品
ProductSchema.statics.findByCategory = function(
  category: string,
  language: Language = 'zh-CN',
  page: number = 1,
  limit: number = 20
) {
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

// 实例方法：获取本地化名称
ProductSchema.methods.getLocalizedName = function(language: Language = 'zh-CN') {
  return this.name[language] || this.name['zh-CN'];
};

// 实例方法：获取本地化描述
ProductSchema.methods.getLocalizedDescription = function(language: Language = 'zh-CN') {
  return this.description[language] || this.description['zh-CN'];
};

// 实例方法：检查库存可用性
ProductSchema.methods.isAvailable = function() {
  return this.status === 'active' && (this.inventory.stock - this.inventory.reserved) > 0;
};

// 实例方法：计算折扣价格
ProductSchema.methods.getDiscountedPrice = function() {
  if (this.pricing.discount && this.pricing.originalPrice) {
    return this.pricing.originalPrice * (1 - this.pricing.discount / 100);
  }
  return this.pricing.price;
};

// 实例方法：增加销量
ProductSchema.methods.incrementSales = function(quantity: number = 1) {
  this.inventory.sales += quantity;
  if (this.inventory.stock >= quantity) {
    this.inventory.stock -= quantity;
  }
  return this.save();
};

// 导出模型
export const Product = model<ProductDocument>('Product', ProductSchema);
export default Product; 