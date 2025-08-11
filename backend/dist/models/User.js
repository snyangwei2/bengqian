"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const mongoose_1 = require("mongoose");
const UserSchema = new mongoose_1.Schema({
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
            enum: ['male', 'female'],
        },
        language: {
            type: String,
            required: true,
            enum: ['zh-CN', 'zh-TW', 'en-US'],
            default: 'zh-CN',
        },
    },
    preferences: {
        language: {
            type: String,
            required: true,
            enum: ['zh-CN', 'zh-TW', 'en-US'],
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
UserSchema.index({ userId: 1 }, { unique: true, name: 'user_id_unique_idx' });
UserSchema.index({ 'profile.birthday': 1, 'profile.gender': 1 }, { name: 'profile_demographics_idx' });
UserSchema.index({ 'statistics.lastFortuneDate': -1 }, { name: 'last_fortune_desc_idx' });
UserSchema.index({ createdAt: -1 }, { name: 'created_desc_idx' });
UserSchema.index({ 'preferences.language': 1 }, { name: 'language_idx' });
UserSchema.pre('save', function (next) {
    if (this.isModified()) {
        this.updatedAt = new Date();
    }
    next();
});
UserSchema.statics.findOrCreateUser = async function (userInfo) {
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
UserSchema.methods.incrementFortuneCount = function () {
    this.statistics.fortuneCount += 1;
    this.statistics.lastFortuneDate = new Date();
    return this.save();
};
UserSchema.methods.addFavoriteProduct = function (productId) {
    if (!this.statistics.favoriteProducts.includes(productId)) {
        this.statistics.favoriteProducts.push(productId);
        return this.save();
    }
    return Promise.resolve(this);
};
UserSchema.methods.removeFavoriteProduct = function (productId) {
    const index = this.statistics.favoriteProducts.indexOf(productId);
    if (index > -1) {
        this.statistics.favoriteProducts.splice(index, 1);
        return this.save();
    }
    return Promise.resolve(this);
};
UserSchema.methods.updatePreferences = function (preferences) {
    Object.assign(this.preferences, preferences);
    return this.save();
};
exports.User = (0, mongoose_1.model)('User', UserSchema);
exports.default = exports.User;
//# sourceMappingURL=User.js.map