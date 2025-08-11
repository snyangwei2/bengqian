import { Schema, model, Document } from 'mongoose';
import { Language } from '@/types/api';

// I18nContent文档类型定义
export interface I18nContentDocument extends Document {
  contentId: string;
  namespace: string;
  version: string;
  
  translations: {
    'zh-CN': Record<string, any>;
    'zh-TW': Record<string, any>;
    'en-US': Record<string, any>;
  };
  
  metadata: {
    lastEditor: string;
    changeNote: string;
    isActive: boolean;
  };
  
  createdAt: Date;
  updatedAt: Date;
}

// I18nContent Schema定义
const I18nContentSchema = new Schema<I18nContentDocument>({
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
  
  // 多语言翻译内容
  translations: {
    'zh-CN': {
      type: Schema.Types.Mixed,
      required: true,
      default: {},
    },
    'zh-TW': {
      type: Schema.Types.Mixed,
      required: true,
      default: {},
    },
    'en-US': {
      type: Schema.Types.Mixed,
      required: true,
      default: {},
    },
  },
  
  // 元数据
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

// 索引设置
I18nContentSchema.index({ namespace: 1, version: -1 }, { name: 'namespace_version_idx' });
I18nContentSchema.index({ 'metadata.isActive': 1 }, { name: 'active_idx' });
I18nContentSchema.index({ updatedAt: -1 }, { name: 'updated_desc_idx' });

// 复合索引 - 命名空间和活跃状态
I18nContentSchema.index({ 
  namespace: 1, 
  'metadata.isActive': 1, 
  version: -1 
}, { name: 'namespace_active_version_idx' });

// 中间件：更新时自动设置updatedAt
I18nContentSchema.pre('save', function(next) {
  if (this.isModified()) {
    this.updatedAt = new Date();
  }
  next();
});

// 静态方法：获取指定命名空间的活跃翻译
I18nContentSchema.statics.getActiveTranslations = function(
  namespace: string,
  language?: Language
) {
  const query: any = { 
    namespace, 
    'metadata.isActive': true 
  };
  
  const projection: any = {
    contentId: 1,
    namespace: 1,
    version: 1,
    metadata: 1,
    createdAt: 1,
    updatedAt: 1
  };
  
  if (language) {
    projection[`translations.${language}`] = 1;
  } else {
    projection.translations = 1;
  }
  
  return this.findOne(query, projection).sort({ version: -1 });
};

// 静态方法：获取所有命名空间的翻译
I18nContentSchema.statics.getAllTranslations = function(language: Language) {
  return this.find(
    { 'metadata.isActive': true },
    {
      namespace: 1 as const,
      [`translations.${language}`]: 1 as const,
      version: 1 as const
    }
  ).sort({ namespace: 1, version: -1 });
};

// 静态方法：批量更新翻译
I18nContentSchema.statics.batchUpdateTranslations = async function(
  updates: Array<{
    namespace: string;
    language: Language;
    translations: Record<string, any>;
    editor: string;
    changeNote?: string;
  }>
) {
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

// 实例方法：获取指定语言的翻译
I18nContentSchema.methods.getTranslation = function(language: Language) {
  return this.translations[language] || this.translations['zh-CN'];
};

// 实例方法：更新指定语言的翻译
I18nContentSchema.methods.updateTranslation = function(
  language: Language,
  translations: Record<string, any>,
  editor: string,
  changeNote?: string
) {
  this.translations[language] = { ...this.translations[language], ...translations };
  this.metadata.lastEditor = editor;
  this.metadata.changeNote = changeNote || `更新 ${language} 翻译`;
  return this.save();
};

// 实例方法：激活/停用内容
I18nContentSchema.methods.setActive = function(isActive: boolean, editor: string) {
  this.metadata.isActive = isActive;
  this.metadata.lastEditor = editor;
  this.metadata.changeNote = isActive ? '激活内容' : '停用内容';
  return this.save();
};

// 实例方法：创建新版本
I18nContentSchema.methods.createNewVersion = function(
  newVersion: string,
  editor: string,
  changeNote?: string
) {
  const newContent = new (this.constructor as any)({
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

// 实例方法：获取翻译键的扁平化版本
I18nContentSchema.methods.getFlattenedTranslations = function(language: Language) {
  const translations = this.getTranslation(language);
  
  function flatten(obj: any, prefix = ''): Record<string, string> {
    const result: Record<string, string> = {};
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const newKey = prefix ? `${prefix}.${key}` : key;
        
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          Object.assign(result, flatten(obj[key], newKey));
        } else {
          result[newKey] = String(obj[key]);
        }
      }
    }
    
    return result;
  }
  
  return flatten(translations);
};

// 导出模型
export const I18nContent = model<I18nContentDocument>('I18nContent', I18nContentSchema);
export default I18nContent; 