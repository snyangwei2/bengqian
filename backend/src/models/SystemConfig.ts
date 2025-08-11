import { Schema, model, Document } from 'mongoose';

// SystemConfig文档类型定义
export interface SystemConfigDocument extends Document {
  configKey: string;
  configValue: any;
  dataType: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  category: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// SystemConfig Schema定义
const SystemConfigSchema = new Schema<SystemConfigDocument>({
  configKey: {
    type: String,
    required: true,
    unique: true,
    index: true,
    minlength: 2,
    maxlength: 100,
  },
  
  configValue: {
    type: Schema.Types.Mixed,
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

// 索引设置
SystemConfigSchema.index({ category: 1, isActive: 1 }, { name: 'category_active_idx' });
SystemConfigSchema.index({ updatedAt: -1 }, { name: 'updated_desc_idx' });

// 中间件：更新时自动设置updatedAt
SystemConfigSchema.pre('save', function(next) {
  if (this.isModified()) {
    this.updatedAt = new Date();
  }
  next();
});

// 静态方法：获取指定分类的配置
SystemConfigSchema.statics.getConfigsByCategory = function(category: string) {
  return this.find({ 
    category, 
    isActive: true 
  }).sort({ configKey: 1 });
};

// 静态方法：获取所有活跃配置
SystemConfigSchema.statics.getAllActiveConfigs = function() {
  return this.find({ isActive: true }).sort({ category: 1, configKey: 1 });
};

// 静态方法：批量更新配置
SystemConfigSchema.statics.batchUpdateConfigs = async function(
  updates: Array<{
    configKey: string;
    configValue: any;
    description?: string;
  }>
) {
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

// 静态方法：获取配置值
SystemConfigSchema.statics.getConfigValue = async function(
  configKey: string, 
  defaultValue?: any
) {
  const config = await this.findOne({ configKey, isActive: true });
  return config ? config.configValue : defaultValue;
};

// 实例方法：验证配置值类型
SystemConfigSchema.methods.validateValue = function() {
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

// 实例方法：激活/停用配置
SystemConfigSchema.methods.setActive = function(isActive: boolean) {
  this.isActive = isActive;
  return this.save();
};

// 导出模型
export const SystemConfig = model<SystemConfigDocument>('SystemConfig', SystemConfigSchema);
export default SystemConfig; 