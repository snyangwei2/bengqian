"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.I18nContent = void 0;
const mongoose_1 = require("mongoose");
const I18nContentSchema = new mongoose_1.Schema({
    contentId: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    namespace: {
        type: String,
        required: true,
        enum: ['common', 'home', 'fortune', 'result', 'products', 'history', 'profile', 'settings', 'about', 'errors'],
        index: true,
    },
    version: {
        type: String,
        required: true,
        match: /^\d+\.\d+\.\d+$/,
        default: '1.0.0',
    },
    translations: {
        'zh-CN': {
            type: mongoose_1.Schema.Types.Mixed,
            required: true,
            default: {},
        },
        'zh-TW': {
            type: mongoose_1.Schema.Types.Mixed,
            required: true,
            default: {},
        },
        'en-US': {
            type: mongoose_1.Schema.Types.Mixed,
            required: true,
            default: {},
        },
    },
    metadata: {
        lastEditor: {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 50,
        },
        changeNote: {
            type: String,
            maxlength: 200,
            default: '',
        },
        isActive: {
            type: Boolean,
            required: true,
            default: true,
            index: true,
        },
    },
}, {
    timestamps: true,
    collection: 'i18n_contents',
});
I18nContentSchema.index({ namespace: 1, version: -1 }, { name: 'namespace_version_idx' });
I18nContentSchema.index({ 'metadata.isActive': 1 }, { name: 'active_idx' });
I18nContentSchema.index({ updatedAt: -1 }, { name: 'updated_desc_idx' });
I18nContentSchema.index({
    namespace: 1,
    'metadata.isActive': 1,
    version: -1
}, { name: 'namespace_active_version_idx' });
I18nContentSchema.pre('save', function (next) {
    if (this.isModified()) {
        this.updatedAt = new Date();
    }
    next();
});
I18nContentSchema.statics.getActiveTranslations = function (namespace, language) {
    const query = {
        namespace,
        'metadata.isActive': true
    };
    const projection = {
        contentId: 1,
        namespace: 1,
        version: 1,
        metadata: 1,
        createdAt: 1,
        updatedAt: 1
    };
    if (language) {
        projection[`translations.${language}`] = 1;
    }
    else {
        projection.translations = 1;
    }
    return this.findOne(query, projection).sort({ version: -1 });
};
I18nContentSchema.statics.getAllTranslations = function (language) {
    return this.find({ 'metadata.isActive': true }, {
        namespace: 1,
        [`translations.${language}`]: 1,
        version: 1
    }).sort({ namespace: 1, version: -1 });
};
I18nContentSchema.statics.batchUpdateTranslations = async function (updates) {
    const operations = updates.map(update => ({
        updateOne: {
            filter: {
                namespace: update.namespace,
                'metadata.isActive': true
            },
            update: {
                $set: {
                    [`translations.${update.language}`]: update.translations,
                    'metadata.lastEditor': update.editor,
                    'metadata.changeNote': update.changeNote || `批量更新 ${update.language} 翻译`,
                    updatedAt: new Date()
                }
            },
            upsert: false
        }
    }));
    return this.bulkWrite(operations);
};
I18nContentSchema.methods.getTranslation = function (language) {
    return this.translations[language] || this.translations['zh-CN'];
};
I18nContentSchema.methods.updateTranslation = function (language, translations, editor, changeNote) {
    this.translations[language] = { ...this.translations[language], ...translations };
    this.metadata.lastEditor = editor;
    this.metadata.changeNote = changeNote || `更新 ${language} 翻译`;
    return this.save();
};
I18nContentSchema.methods.setActive = function (isActive, editor) {
    this.metadata.isActive = isActive;
    this.metadata.lastEditor = editor;
    this.metadata.changeNote = isActive ? '激活内容' : '停用内容';
    return this.save();
};
I18nContentSchema.methods.createNewVersion = function (newVersion, editor, changeNote) {
    const newContent = new this.constructor({
        contentId: `${this.namespace}_${newVersion}`,
        namespace: this.namespace,
        version: newVersion,
        translations: { ...this.translations },
        metadata: {
            lastEditor: editor,
            changeNote: changeNote || `创建版本 ${newVersion}`,
            isActive: false
        }
    });
    return newContent.save();
};
I18nContentSchema.methods.getFlattenedTranslations = function (language) {
    const translations = this.getTranslation(language);
    function flatten(obj, prefix = '') {
        const result = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const newKey = prefix ? `${prefix}.${key}` : key;
                if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
                    Object.assign(result, flatten(obj[key], newKey));
                }
                else {
                    result[newKey] = String(obj[key]);
                }
            }
        }
        return result;
    }
    return flatten(translations);
};
exports.I18nContent = (0, mongoose_1.model)('I18nContent', I18nContentSchema);
exports.default = exports.I18nContent;
//# sourceMappingURL=I18nContent.js.map