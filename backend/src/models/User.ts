import { Schema, model } from 'mongoose';
import { UserDocument, Gender, Language } from '@/types/api';

// User Schema定义
const UserSchema = new Schema<UserDocument>({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  profile: {
    name: {
      type: String,
      required: true,
      minlength: 2,
      maxlength: 20,
    },
    birthday: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    gender: {
      type: String,
      required: true,
      enum: ['male', 'female'] as Gender[],
    },
    language: {
      type: String,
      required: true,
      enum: ['zh-CN', 'zh-TW', 'en-US'] as Language[],
      default: 'zh-CN',
    },
  },
  preferences: {
    language: {
      type: String,
      required: true,
      enum: ['zh-CN', 'zh-TW', 'en-US'] as Language[],
      default: 'zh-CN',
    },
    notifications: {
      type: Boolean,
      default: true,
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
  },
  statistics: {
    fortuneCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastFortuneDate: {
      type: Date,
      default: null,
    },
    favoriteProducts: [{
      type: String,
    }],
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
  collection: 'users',
});

// 索引设置
// 1. 用户查找优化
UserSchema.index({ userId: 1 }, { unique: true, name: 'user_id_unique_idx' });

// 2. 档案查询优化
UserSchema.index({ 'profile.birthday': 1, 'profile.gender': 1 }, { name: 'profile_demographics_idx' });

// 3. 活跃度分析
UserSchema.index({ 'statistics.lastFortuneDate': -1 }, { name: 'last_fortune_desc_idx' });

// 4. 创建时间排序
UserSchema.index({ createdAt: -1 }, { name: 'created_desc_idx' });

// 5. 语言偏好查询
UserSchema.index({ 'preferences.language': 1 }, { name: 'language_idx' });

// 中间件：更新时自动设置updatedAt
UserSchema.pre('save', function(next) {
  if (this.isModified()) {
    this.updatedAt = new Date();
  }
  next();
});

// 静态方法：根据用户信息创建或获取用户
UserSchema.statics.findOrCreateUser = async function(userInfo: {
  name: string;
  birthday: string;
  gender: Gender;
  language: Language;
}) {
  const userId = `u_${userInfo.name}_${userInfo.birthday}_${userInfo.gender}`;
  
  let user = await this.findOne({ userId });
  
  if (!user) {
    user = new this({
      userId,
      profile: userInfo,
      preferences: {
        language: userInfo.language,
        notifications: true,
        theme: 'light',
      },
      statistics: {
        fortuneCount: 0,
        lastFortuneDate: null,
        favoriteProducts: [],
      },
    });
    await user.save();
  }
  
  return user;
};

// 实例方法：增加运势计算次数
UserSchema.methods.incrementFortuneCount = function() {
  this.statistics.fortuneCount += 1;
  this.statistics.lastFortuneDate = new Date();
  return this.save();
};

// 实例方法：添加收藏商品
UserSchema.methods.addFavoriteProduct = function(productId: string) {
  if (!this.statistics.favoriteProducts.includes(productId)) {
    this.statistics.favoriteProducts.push(productId);
    return this.save();
  }
  return Promise.resolve(this);
};

// 实例方法：移除收藏商品
UserSchema.methods.removeFavoriteProduct = function(productId: string) {
  const index = this.statistics.favoriteProducts.indexOf(productId);
  if (index > -1) {
    this.statistics.favoriteProducts.splice(index, 1);
    return this.save();
  }
  return Promise.resolve(this);
};

// 实例方法：更新用户偏好
UserSchema.methods.updatePreferences = function(preferences: Partial<UserDocument['preferences']>) {
  Object.assign(this.preferences, preferences);
  return this.save();
};

// 导出模型
export const User = model<UserDocument>('User', UserSchema);
export default User; 