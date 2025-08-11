"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Fortune = void 0;
const mongoose_1 = require("mongoose");
const FortuneSchema = new mongoose_1.Schema({
    fortuneId: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    userId: {
        type: String,
        required: true,
        index: true,
    },
    userInfo: {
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
        zodiacSign: {
            type: String,
            required: true,
        },
    },
    scores: {
        overall: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
        love: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
        career: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
        wealth: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
        health: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
        },
    },
    luckyElements: {
        color: {
            name: {
                type: String,
                required: true,
            },
            hex: {
                type: String,
                required: true,
                match: /^#[0-9A-Fa-f]{6}$/,
            },
        },
        numbers: [{
                type: Number,
                required: true,
                min: 1,
                max: 99,
            }],
        direction: {
            type: String,
            required: true,
        },
        time: {
            type: String,
            required: true,
        },
    },
    suggestions: {
        overall: {
            type: String,
            required: true,
            minlength: 50,
            maxlength: 500,
        },
        love: {
            type: String,
            required: true,
            minlength: 20,
            maxlength: 200,
        },
        career: {
            type: String,
            required: true,
            minlength: 20,
            maxlength: 200,
        },
        wealth: {
            type: String,
            required: true,
            minlength: 20,
            maxlength: 200,
        },
        health: {
            type: String,
            required: true,
            minlength: 20,
            maxlength: 200,
        },
        avoid: [{
                type: String,
                required: true,
                maxlength: 50,
            }],
        recommend: [{
                type: String,
                required: true,
                maxlength: 50,
            }],
    },
    calculationMeta: {
        seed: {
            type: Number,
            required: true,
        },
        date: {
            type: String,
            required: true,
            match: /^\d{4}-\d{2}-\d{2}$/,
        },
        algorithm: {
            type: String,
            required: true,
            default: 'v1.0',
        },
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        index: true,
    },
}, {
    timestamps: true,
    collection: 'fortunes',
});
FortuneSchema.index({
    'userInfo.name': 1,
    'userInfo.birthday': 1,
    'userInfo.gender': 1,
    'calculationMeta.date': 1
}, { unique: true, name: 'unique_daily_fortune' });
FortuneSchema.index({ userId: 1, 'calculationMeta.date': -1 }, { name: 'user_date_idx' });
FortuneSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'ttl_idx' });
FortuneSchema.index({ 'userInfo.birthday': 1, 'userInfo.gender': 1 }, { name: 'demographics_idx' });
FortuneSchema.index({ createdAt: -1 }, { name: 'created_desc_idx' });
FortuneSchema.statics.findTodayFortune = function (userId, date) {
    return this.findOne({
        userId,
        'calculationMeta.date': date,
    }).sort({ createdAt: -1 });
};
FortuneSchema.statics.cleanExpiredFortunes = function () {
    return this.deleteMany({
        expiresAt: { $lt: new Date() },
    });
};
FortuneSchema.methods.isExpired = function () {
    return this.expiresAt < new Date();
};
FortuneSchema.methods.getSummary = function () {
    return {
        fortuneId: this.fortuneId,
        userId: this.userId,
        date: this.calculationMeta.date,
        overallScore: this.scores.overall,
        summary: this.suggestions.overall.substring(0, 100) + '...',
    };
};
exports.Fortune = (0, mongoose_1.model)('Fortune', FortuneSchema);
exports.default = exports.Fortune;
//# sourceMappingURL=Fortune.js.map