"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemConfig = void 0;
const mongoose_1 = require("mongoose");
const SystemConfigSchema = new mongoose_1.Schema({
    configKey: {
        type: String,
        required: true,
        unique: true,
        index: true,
        minlength: 2,
        maxlength: 100,
    },
    configValue: {
        type: mongoose_1.Schema.Types.Mixed,
        required: true,
    },
    dataType: {
        type: String,
        required: true,
        enum: ['string', 'number', 'boolean', 'object', 'array'],
    },
    description: {
        type: String,
        required: true,
        minlength: 5,
        maxlength: 200,
    },
    category: {
        type: String,
        required: true,
        enum: ['fortune', 'product', 'ui', 'api', 'cache', 'security', 'performance', 'notification'],
        index: true,
    },
    isActive: {
        type: Boolean,
        required: true,
        default: true,
        index: true,
    },
}, {
    timestamps: true,
    collection: 'system_configs',
});
SystemConfigSchema.index({ category: 1, isActive: 1 }, { name: 'category_active_idx' });
SystemConfigSchema.index({ updatedAt: -1 }, { name: 'updated_desc_idx' });
SystemConfigSchema.pre('save', function (next) {
    if (this.isModified()) {
        this.updatedAt = new Date();
    }
    next();
});
SystemConfigSchema.statics.getConfigsByCategory = function (category) {
    return this.find({
        category,
        isActive: true
    }).sort({ configKey: 1 });
};
SystemConfigSchema.statics.getAllActiveConfigs = function () {
    return this.find({ isActive: true }).sort({ category: 1, configKey: 1 });
};
SystemConfigSchema.statics.batchUpdateConfigs = async function (updates) {
    const operations = updates.map(update => ({
        updateOne: {
            filter: { configKey: update.configKey },
            update: {
                $set: {
                    configValue: update.configValue,
                    ...(update.description && { description: update.description }),
                    updatedAt: new Date()
                }
            },
            upsert: false
        }
    }));
    return this.bulkWrite(operations);
};
SystemConfigSchema.statics.getConfigValue = async function (configKey, defaultValue) {
    const config = await this.findOne({ configKey, isActive: true });
    return config ? config.configValue : defaultValue;
};
SystemConfigSchema.methods.validateValue = function () {
    const { configValue, dataType } = this;
    switch (dataType) {
        case 'string':
            return typeof configValue === 'string';
        case 'number':
            return typeof configValue === 'number' && !isNaN(configValue);
        case 'boolean':
            return typeof configValue === 'boolean';
        case 'object':
            return typeof configValue === 'object' && configValue !== null && !Array.isArray(configValue);
        case 'array':
            return Array.isArray(configValue);
        default:
            return false;
    }
};
SystemConfigSchema.methods.setActive = function (isActive) {
    this.isActive = isActive;
    return this.save();
};
exports.SystemConfig = (0, mongoose_1.model)('SystemConfig', SystemConfigSchema);
exports.default = exports.SystemConfig;
//# sourceMappingURL=SystemConfig.js.map