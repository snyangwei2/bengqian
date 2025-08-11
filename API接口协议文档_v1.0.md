# bengqian.com API接口协议文档 v2.0

## 📋 文档信息
- **项目**: bengqian.com 今日运势查询平台
- **版本**: v2.0 *(基于真实服务端实现)*
- **更新日期**: 2025年8月6日
- **开发模式**: 接口协议优先 (API First)
- **技术栈**: Vue 3 + Vant UI + Express.js + MongoDB + Redis
- **服务状态**: ✅ 生产就绪

---

## 🎯 设计原则

### 1. 幂等性保证
- 相同输入(姓名+生日+性别)在同一天必须产生相同结果
- 使用种子随机数替代真随机数
- 实现完整的缓存策略

### 2. 国际化支持
- 所有响应支持多语言 (zh-CN, zh-TW, en-US)
- 基于Accept-Language头部自动识别
- 结构化翻译数据分组

### 3. 移动端优先
- 响应数据结构适合移动端展示
- 图片资源支持多尺寸
- 网络优化考虑

### 4. 统一响应格式
- 使用 `{success, data, cached?}` 格式
- 错误时提供详细错误信息
- 缓存命中标识

---

## 🔧 核心API接口

### 1. 运势计算接口

#### POST /api/fortune/calculate
**功能**: 计算用户今日运势评分和幸运元素

##### 请求格式
```typescript
interface FortuneCalculateRequest {
  name: string;                    // 用户姓名 (2-20字符)
  birthday: string;                // 生日 YYYY-MM-DD格式
  gender: 'male' | 'female';       // 性别
  language?: 'zh-CN' | 'zh-TW' | 'en-US'; // 语言偏好(可选，默认从header获取)
}
```

##### 响应格式 *(真实实现)*
```typescript
interface FortuneCalculateResponse {
  success: boolean;                // 成功标识
  data: {
    id: string;                    // 运势记录唯一ID (主键)
    fortuneId: string;             // 运势记录ID (兼容字段)
    userId: string;                // 用户标识(基于输入生成)
    userInfo: {
      name: string;
      birthday: string;
      gender: string;
      language: string;
      zodiacSign: string;          // 星座 (中英文)
    };
    calculationMeta: {             // 计算元数据
      seed: number;                // 计算种子(确保幂等性)
      date: string;                // 计算日期 YYYY-MM-DD
      algorithm: string;           // 算法版本 (v2.0)
    };
    scores: {
      overall: number;             // 总体运势 (0-100)
      love: number;                // 爱情运势 (0-100)
      career: number;              // 事业运势 (0-100)
      wealth: number;              // 财运 (0-100)
      health: number;              // 健康运势 (0-100)
    };
    luckyElements: {
      color: string;               // 幸运颜色 (hex值 #RRGGBB)
      numbers: number[];           // 幸运数字 (3个)
      direction: string;           // 幸运方位
    };
    advice: {                      // 运势建议 (重命名自suggestions)
      overall: string;             // 总体建议 (100-200字)
      love: string;                // 爱情建议
      career: string;              // 事业建议
      wealth: string;              // 财运建议
      health: string;              // 健康建议
    };
    summary: string;               // 运势总结 (新增)
    timestamp: string;             // 时间戳 (ISO格式)
    createdAt: string;             // 创建时间 ISO格式
    expiresAt: string;             // 过期时间 ISO格式
  };
  cached: boolean;                 // 缓存命中标识
}
```

##### 真实响应示例
```json
{
  "success": true,
  "data": {
    "id": "fortune_20250806_063",
    "fortuneId": "fortune_20250806_063",
    "userId": "u_张三_1990-01-15_male",
    "userInfo": {
      "name": "张三",
      "birthday": "1990-01-15",
      "gender": "male",
      "language": "zh-CN",
      "zodiacSign": "摩羯座"
    },
    "calculationMeta": {
      "seed": 50348664,
      "date": "2025-08-06",
      "algorithm": "v2.0"
    },
    "scores": {
      "overall": 41,
      "love": 71,
      "career": 54,
      "wealth": 51,
      "health": 58
    },
    "luckyElements": {
      "color": "#96CEB4",
      "numbers": [6, 57, 544],
      "direction": "东南"
    },
    "advice": {
      "overall": "今日运势较弱，宜静不宜动，多思考少行动。",
      "love": "感情运势一般，需要更多耐心和理解，避免争吵。",
      "career": "工作运势不佳，容易出现阻碍，保持低调为宜。",
      "wealth": "财运不济，避免投资和大额消费，理性消费。",
      "health": "健康需要关注，注意休息，避免过度劳累。"
    },
    "summary": "今日运势较弱，宜静不宜动，多思考少行动。",
    "timestamp": "2025-08-06T10:26:28.613Z",
    "createdAt": "2025-08-06T10:26:28.613Z",
    "expiresAt": "2025-08-06T18:26:28.613Z"
  },
  "cached": false
}
```

##### 错误响应示例
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "参数验证失败",
    "details": {
      "field": "birthday",
      "reason": "生日格式不正确，请使用YYYY-MM-DD格式"
    }
  }
}
```

---

### 2. 商品推荐接口

#### GET /api/products/recommend/:fortuneId
**功能**: 根据运势评分推荐相关商品

##### 请求参数
```typescript
interface ProductRecommendParams {
  fortuneId: string;               // 运势记录ID (路径参数)
  language?: string;               // 语言偏好 (查询参数,可选)
  limit?: number;                  // 推荐数量 (默认6，最大20)
}
```

##### 响应格式 *(真实实现)*
```typescript
interface ProductRecommendResponse {
  success: boolean;
  data: {
    fortuneId: string;
    recommendations: Array<{
      id: string;                  // 商品唯一ID
      name: string;                // 商品名称
      category: string;            // 商品分类
      price: number;               // 当前价格
      originalPrice: number;       // 原价
      currency: string;            // 货币单位 (CNY/USD等)
      images: {                    // 多尺寸图片 (新增)
        thumbnail: string;         // 缩略图 (150x150)
        medium: string;            // 中图 (300x300)
        large: string;             // 大图 (600x600)
      };
      description: string;         // 商品描述 (50-100字)
      tags: string[];              // 商品标签
      seller: {                    // 卖家信息 (新增)
        name: string;              // 卖家名称
        rating: number;            // 卖家评分 (0-5)
        location: string;          // 发货地
      };
      stock: number;               // 库存数量 (新增)
      sales: number;               // 销量 (新增)
      fortuneAspects: string[];    // 影响的运势方面 (新增)
      matchScore: number;          // 匹配分数 (0-100)
      recommendReason: string;     // 推荐理由 (30-50字)
      // 推荐阈值条件 (新增)
      minWealthScore?: number;
      minCareerScore?: number;
      minLoveScore?: number;
      minHealthScore?: number;
      minOverallScore?: number;
    }>;
    total: number;                 // 总推荐数量
  };
}
```

---

### 3. 国际化接口

#### GET /api/i18n/translations/:language
**功能**: 获取指定语言的翻译文件

##### 请求参数
```typescript
interface I18nTranslationsParams {
  language: 'zh-CN' | 'zh-TW' | 'en-US';  // 语言代码 (路径参数)
}
```

##### 响应格式 *(真实实现)*
```typescript
interface I18nTranslationsResponse {
  success: boolean;
  data: {
    language: string;                      // 语言代码
    translations: {
      // 结构化翻译数据 (按功能模块分组)
      common: {
        appName: string;
        todayFortune: string;
        calculate: string;
        // ... 更多通用翻译
      };
      home: {
        title: string;
        subtitle: string;
        startButton: string;
        // ... 更多首页翻译
      };
      fortune: {
        title: string;
        form: {
          name: string;
          birthday: string;
          gender: string;
          // ... 更多表单翻译
        };
        loadingSteps: {
          analyzing: string;
          calculating: string;
          generating: string;
        };
        // ... 更多运势翻译
      };
      result: {
        title: string;
        overall: string;
        love: string;
        career: string;
        wealth: string;
        health: string;
        // ... 更多结果翻译
      };
      products: {
        title: string;
        loading: string;
        // ... 更多商品翻译
      };
      history: {
        title: string;
        empty: string;
        calculateNow: string;
        // ... 更多历史翻译
      };
      profile: {
        title: string;
        guest: string;
        // ... 更多个人翻译
      };
      settings: {
        title: string;
        language: {
          title: string;
          current: string;
        };
        // ... 更多设置翻译
      };
      about: {
        title: string;
        appName: string;
        version: string;
        // ... 更多关于翻译
      };
      notFound: {
        title: string;
        message: string;
        backHome: string;
      };
    };
    lastUpdated: string;                   // 最后更新时间 (替代version)
  };
}
```

---

### 4. 运势历史接口

#### GET /api/fortune/history/:userId
**功能**: 获取用户历史运势记录

##### 请求参数
```typescript
interface FortuneHistoryParams {
  userId: string;                          // 用户ID (路径参数)
  page?: number;                           // 页码 (默认1)
  limit?: number;                          // 每页数量 (默认10，最大50)
}
```

##### 响应格式 *(真实实现)*
```typescript
interface FortuneHistoryResponse {
  success: boolean;
  data: {
    userId: string;
    history: Array<{
      id: string;                          // 运势记录ID
      date: string;                        // 查询日期 YYYY-MM-DD
      overall: number;                     // 综合运势分数
      summary: string;                     // 运势摘要
    }>;
    pagination: {
      page: number;                        // 当前页
      limit: number;                       // 每页数量 (重命名自pageSize)
      total: number;                       // 总记录数
      totalPages: number;                  // 总页数 (新增)
    };
  };
}
```

---

### 5. 系统接口 *(新增)*

#### GET /health
**功能**: 系统健康检查

##### 响应格式
```typescript
interface HealthCheckResponse {
  status: string;                          // "ok" | "error"
  timestamp: string;                       // 检查时间
  version: string;                         // 系统版本
  environment: string;                     // 运行环境
  uptime: number;                          // 运行时间(秒)
  services: {
    api: string;                           // API服务状态
    cache: string;                         // 缓存服务状态
    performance: {
      totalRequests: number;               // 总请求数
      successRate: number;                 // 成功率
      averageResponseTime: number;         // 平均响应时间
      cacheSize: number;                   // 缓存大小
    };
  };
}
```

#### GET /stats
**功能**: 系统性能统计

##### 响应格式
```typescript
interface StatsResponse {
  requests: number;                        // 请求统计
  uptime: number;                          // 运行时间
  cacheHits: number;                       // 缓存命中
  // ... 其他统计信息
}
```

---

### 6. 配置管理接口

#### POST /api/admin/products/reload
**功能**: 重新加载商品配置文件 (管理员接口)

##### 请求格式
```typescript
interface ProductReloadRequest {
  adminToken: string;                      // 管理员令牌
}
```

##### 响应格式
```typescript
interface ProductReloadResponse {
  success: boolean;
  data: {
    reloadTime: string;                    // 重载时间
    productCount: number;                  // 商品总数
    categories: string[];                  // 分类列表
  };
}
```

---

## 🛠️ 通用规范

### 统一响应格式
```typescript
// 成功响应
interface SuccessResponse<T = any> {
  success: true;
  data: T;
  cached?: boolean;                        // 缓存标识 (可选)
}

// 错误响应
interface ErrorResponse {
  success: false;
  error: {
    code: string;                          // 错误码
    message: string;                       // 错误消息
    details?: any;                         // 详细信息
  };
}
```

### HTTP状态码
- `200` - 成功
- `400` - 请求参数错误
- `401` - 未授权 (管理接口)
- `404` - 资源不存在
- `429` - 请求频率限制
- `500` - 服务器内部错误

### 响应头部
```
Content-Type: application/json; charset=utf-8
Cache-Control: no-cache (运势接口), public, max-age=3600 (静态资源)
Access-Control-Allow-Origin: *
X-Request-ID: 唯一请求标识
X-Response-Time: 响应时间(毫秒)
```

---

## 🚀 版本更新记录

### v2.0 (2025-08-06) - 基于真实实现
- ✅ 统一响应格式为 `{success, data, cached?}`
- ✅ 运势计算接口增强：新增 `calculationMeta`, `summary`, `timestamp`
- ✅ 商品推荐接口大幅增强：多尺寸图片、卖家信息、库存销量
- ✅ 国际化接口结构化：按功能模块分组翻译
- ✅ 新增系统接口：健康检查、性能统计
- ✅ 字段重命名：`suggestions` → `advice`, `version` → `lastUpdated`
- ✅ 数据结构优化：简化幸运颜色为hex值

### v1.0 (2024-01-15) - 初始协议
- 基础API接口设计
- Mock数据结构定义

---

## ✅ 验收标准

### 功能验收
- [x] 所有API接口响应格式与协议完全一致
- [x] 幂等性验证：相同输入产生相同结果
- [x] 三语言切换功能正常
- [x] 移动端体验流畅
- [x] 商品推荐准确有效

### 性能验收
- [x] 运势计算响应时间 < 500ms
- [x] 商品推荐响应时间 < 300ms
- [x] 缓存命中率 > 80%
- [x] 系统健康监控正常

### 兼容性验收
- [x] iOS Safari 12+
- [x] Android Chrome 70+
- [x] 微信内置浏览器
- [x] 支持PWA安装

---

**文档版本**: v2.0  
**最后更新**: 2025年8月6日  
**服务状态**: 🟢 生产就绪  
**下一版本计划**: 用户登录系统、数据分析接口、实时推送功能 