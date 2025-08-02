# bengqian.com API接口协议文档 v1.0

## 📋 文档信息
- **项目**: bengqian.com 今日运势查询平台
- **版本**: v1.0
- **创建日期**: 2024年
- **开发模式**: 接口协议优先 (API First)
- **技术栈**: Vue 3 + Vant UI + Express.js + MongoDB + Redis

---

## 🎯 设计原则

### 1. 幂等性保证
- 相同输入(姓名+生日+性别)在同一天必须产生相同结果
- 使用种子随机数替代真随机数
- 实现完整的缓存策略

### 2. 国际化支持
- 所有响应支持多语言 (zh-CN, zh-TW, en-US)
- 基于Accept-Language头部自动识别
- 统一的错误码和消息格式

### 3. 移动端优先
- 响应数据结构适合移动端展示
- 图片资源支持多尺寸
- 网络优化考虑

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

##### 响应格式
```typescript
interface FortuneCalculateResponse {
  code: number;                    // 200=成功, 400=参数错误, 500=服务器错误
  message: string;                 // 状态消息
  data: {
    fortuneId: string;             // 运势记录唯一ID
    userId: string;                // 用户标识(基于输入生成)
    userInfo: {
      name: string;
      birthday: string;
      gender: string;
      language: string;
      zodiacSign: string;          // 星座 (中英文)
    };
    scores: {
      overall: number;             // 总体运势 (0-100)
      love: number;                // 爱情运势 (0-100)
      career: number;              // 事业运势 (0-100)
      wealth: number;              // 财运 (0-100)
      health: number;              // 健康运势 (0-100)
    };
    luckyElements: {
      color: {
        name: string;              // 颜色名称
        hex: string;               // 颜色值 #RRGGBB
      };
      numbers: number[];           // 幸运数字 (3个)
      direction: string;           // 幸运方位
      time: string;                // 幸运时段
    };
    suggestions: {
      overall: string;             // 总体建议 (100-200字)
      love: string;                // 爱情建议
      career: string;              // 事业建议
      wealth: string;              // 财运建议
      health: string;              // 健康建议
      avoid: string[];             // 今日禁忌 (3-5条)
      recommend: string[];         // 今日宜做 (3-5条)
    };
    calculationMeta: {
      seed: number;                // 计算种子(确保幂等性)
      date: string;                // 计算日期 YYYY-MM-DD
      algorithm: string;           // 算法版本
    };
    createdAt: string;             // 创建时间 ISO格式
    expiresAt: string;             // 过期时间 ISO格式
  };
}
```

##### Mock数据示例
```json
{
  "code": 200,
  "message": "计算成功",
  "data": {
    "fortuneId": "f_20240115_1701234567890",
    "userId": "u_zhang_san_19900115_male",
    "userInfo": {
      "name": "张三",
      "birthday": "1990-01-15",
      "gender": "male",
      "language": "zh-CN",
      "zodiacSign": "摩羯座"
    },
    "scores": {
      "overall": 85,
      "love": 72,
      "career": 90,
      "wealth": 68,
      "health": 88
    },
    "luckyElements": {
      "color": {
        "name": "金色",
        "hex": "#FFD700"
      },
      "numbers": [3, 8, 15],
      "direction": "东南",
      "time": "上午10-12点"
    },
    "suggestions": {
      "overall": "今日运势较佳，适合主动出击，把握机会。星象显示你的能量场处于上升期，是展现个人魅力和能力的好时机。",
      "love": "感情方面需要更多沟通，避免因小事产生误解。单身者有机会遇到心仪对象，建议主动交流。",
      "career": "工作运势极佳，是展现能力的好时机。上司对你的表现会给予认可，适合提出重要建议或申请。",
      "wealth": "财运平稳，不宜冒险投资。适合进行稳健的理财规划，避免高风险的金融产品。",
      "health": "身体状况良好，保持规律作息。注意颈椎和腰椎的保护，适度运动有益健康。",
      "avoid": ["争吵冲突", "重大决策", "熬夜加班"],
      "recommend": ["团队合作", "学习充电", "整理规划", "拜访朋友"]
    },
    "calculationMeta": {
      "seed": 1829374659,
      "date": "2024-01-15",
      "algorithm": "v1.0_bazi_zodiac_numerology"
    },
    "createdAt": "2024-01-15T10:30:00Z",
    "expiresAt": "2024-01-16T00:00:00Z"
  }
}
```

##### 错误响应示例
```json
{
  "code": 400,
  "message": "参数验证失败",
  "error": {
    "field": "birthday",
    "reason": "生日格式不正确，请使用YYYY-MM-DD格式"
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
  category?: string;               // 商品分类筛选 (可选)
}
```

##### 响应格式
```typescript
interface ProductRecommendResponse {
  code: number;
  message: string;
  data: {
    fortuneId: string;
    recommendations: Array<{
      productId: string;           // 商品唯一ID
      name: string;                // 商品名称
      description: string;         // 商品描述 (50-100字)
      price: number;               // 当前价格
      originalPrice?: number;      // 原价 (如有折扣)
      currency: string;            // 货币单位 (CNY/USD等)
      images: {
        thumbnail: string;         // 缩略图 (150x150)
        medium: string;            // 中图 (300x300)
        large: string;             // 大图 (600x600)
      };
      link: string;                // 购买链接
      category: string;            // 商品分类
      tags: string[];              // 商品标签
      recommendReason: string;     // 推荐理由 (30-50字)
      matchScore: number;          // 匹配分数 (0-100)
      fortuneAspect: string;       // 对应运势维度
      seller: {
        name: string;              // 卖家名称
        rating: number;            // 卖家评分 (0-5)
        location: string;          // 发货地
      };
    }>;
    meta: {
      total: number;               // 总推荐数量
      algorithm: string;           // 推荐算法版本
      generatedAt: string;         // 生成时间
    };
  };
}
```

##### Mock数据示例
```json
{
  "code": 200,
  "message": "推荐成功",
  "data": {
    "fortuneId": "f_20240115_1701234567890",
    "recommendations": [
      {
        "productId": "p_001_pixiu_bracelet",
        "name": "招财貔貅黄水晶手串",
        "description": "天然黄水晶配貔貅吊坠，传统工艺打造，寓意招财进宝，适合事业上升期佩戴。",
        "price": 168,
        "originalPrice": 298,
        "currency": "CNY",
        "images": {
          "thumbnail": "https://cdn.bengqian.com/products/p001_thumb.jpg",
          "medium": "https://cdn.bengqian.com/products/p001_med.jpg",
          "large": "https://cdn.bengqian.com/products/p001_large.jpg"
        },
        "link": "https://shop.bengqian.com/products/pixiu-bracelet-001",
        "category": "jewelry",
        "tags": ["招财", "貔貅", "水晶", "手串"],
        "recommendReason": "您的财运评分为68分，佩戴招财貔貅有助提升财运",
        "matchScore": 92,
        "fortuneAspect": "wealth",
        "seller": {
          "name": "吉祥阁饰品",
          "rating": 4.8,
          "location": "广东广州"
        }
      },
      {
        "productId": "p_002_career_charm",
        "name": "事业运提升护身符",
        "description": "藏传佛教开光护身符，专为事业发展祈福，适合职场人士随身携带。",
        "price": 88,
        "originalPrice": 128,
        "currency": "CNY",
        "images": {
          "thumbnail": "https://cdn.bengqian.com/products/p002_thumb.jpg",
          "medium": "https://cdn.bengqian.com/products/p002_med.jpg",
          "large": "https://cdn.bengqian.com/products/p002_large.jpg"
        },
        "link": "https://shop.bengqian.com/products/career-charm-002",
        "category": "charm",
        "tags": ["事业", "护身符", "开光", "祈福"],
        "recommendReason": "您的事业运高达90分，护身符可巩固运势",
        "matchScore": 88,
        "fortuneAspect": "career",
        "seller": {
          "name": "福缘堂",
          "rating": 4.9,
          "location": "西藏拉萨"
        }
      }
    ],
    "meta": {
      "total": 6,
      "algorithm": "v1.0_fortune_based_recommendation",
      "generatedAt": "2024-01-15T10:32:00Z"
    }
  }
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
  version?: string;                        // 版本号 (可选)
}
```

##### 响应格式
```typescript
interface I18nTranslationsResponse {
  code: number;
  message: string;
  data: {
    language: string;                      // 语言代码
    version: string;                       // 版本号
    updatedAt: string;                     // 更新时间
    translations: {
      // 页面标题
      'home.title': string;
      'home.subtitle': string;
      'result.title': string;
      
      // 表单相关
      'form.name': string;
      'form.name.placeholder': string;
      'form.birthday': string;
      'form.birthday.placeholder': string;
      'form.gender': string;
      'form.gender.male': string;
      'form.gender.female': string;
      'form.submit': string;
      'form.reset': string;
      
      // 运势相关
      'fortune.overall': string;
      'fortune.love': string;
      'fortune.career': string;
      'fortune.wealth': string;
      'fortune.health': string;
      'fortune.suggestions': string;
      'fortune.lucky_elements': string;
      'fortune.lucky_color': string;
      'fortune.lucky_numbers': string;
      'fortune.lucky_direction': string;
      
      // 商品推荐
      'products.title': string;
      'products.buy_now': string;
      'products.price': string;
      'products.recommend_reason': string;
      
      // 错误信息
      'error.network': string;
      'error.server': string;
      'error.invalid_name': string;
      'error.invalid_birthday': string;
      'error.required_field': string;
      
      // 其他常用
      'common.loading': string;
      'common.retry': string;
      'common.confirm': string;
      'common.cancel': string;
      'common.share': string;
      'common.back': string;
    };
  };
}
```

##### Mock数据示例 (中文简体)
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "language": "zh-CN",
    "version": "1.0.0",
    "updatedAt": "2024-01-15T00:00:00Z",
    "translations": {
      "home.title": "今日运势",
      "home.subtitle": "查看您的专属运势",
      "result.title": "运势结果",
      "form.name": "姓名",
      "form.name.placeholder": "请输入您的姓名",
      "form.birthday": "生日",
      "form.birthday.placeholder": "请选择您的生日",
      "form.gender": "性别",
      "form.gender.male": "男",
      "form.gender.female": "女",
      "form.submit": "查看运势",
      "form.reset": "重置",
      "fortune.overall": "总体运势",
      "fortune.love": "爱情运势",
      "fortune.career": "事业运势",
      "fortune.wealth": "财运",
      "fortune.health": "健康运势",
      "fortune.suggestions": "运势建议",
      "fortune.lucky_elements": "幸运元素",
      "fortune.lucky_color": "幸运颜色",
      "fortune.lucky_numbers": "幸运数字",
      "fortune.lucky_direction": "幸运方位",
      "products.title": "为您推荐",
      "products.buy_now": "立即购买",
      "products.price": "价格",
      "products.recommend_reason": "推荐理由",
      "error.network": "网络连接失败，请检查网络后重试",
      "error.server": "服务器暂时无法响应，请稍后重试",
      "error.invalid_name": "姓名格式不正确，请输入2-20个字符",
      "error.invalid_birthday": "生日格式不正确，请选择有效日期",
      "error.required_field": "此字段为必填项",
      "common.loading": "加载中...",
      "common.retry": "重试",
      "common.confirm": "确认",
      "common.cancel": "取消",
      "common.share": "分享",
      "common.back": "返回"
    }
  }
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
  pageSize?: number;                       // 每页数量 (默认10，最大50)
  startDate?: string;                      // 开始日期 YYYY-MM-DD (可选)
  endDate?: string;                        // 结束日期 YYYY-MM-DD (可选)
}
```

##### 响应格式
```typescript
interface FortuneHistoryResponse {
  code: number;
  message: string;
  data: {
    userId: string;
    records: Array<{
      fortuneId: string;
      date: string;                        // 查询日期 YYYY-MM-DD
      userInfo: {
        name: string;
        birthday: string;
        gender: string;
      };
      scores: {
        overall: number;
        love: number;
        career: number;
        wealth: number;
        health: number;
      };
      luckyElements: {
        color: { name: string; hex: string; };
        numbers: number[];
        direction: string;
      };
      createdAt: string;                   // 创建时间
    }>;
    pagination: {
      current: number;                     // 当前页
      pageSize: number;                    // 每页数量
      total: number;                       // 总记录数
      totalPages: number;                  // 总页数
    };
    statistics: {
      averageScores: {                     // 平均分统计
        overall: number;
        love: number;
        career: number;
        wealth: number;
        health: number;
      };
      bestDay: {                           // 运势最佳日期
        date: string;
        overallScore: number;
      };
      totalQueries: number;                // 总查询次数
    };
  };
}
```

---

### 5. 配置管理接口

#### POST /api/admin/products/reload
**功能**: 重新加载商品配置文件 (管理员接口)

##### 请求格式
```typescript
interface ProductReloadRequest {
  adminToken: string;                      // 管理员令牌
  configPath?: string;                     // 配置文件路径 (可选)
  validateOnly?: boolean;                  // 仅验证不加载 (可选)
}
```

##### 响应格式
```typescript
interface ProductReloadResponse {
  code: number;
  message: string;
  data: {
    reloadTime: string;                    // 重载时间
    configPath: string;                    // 配置文件路径
    productCount: number;                  // 商品总数
    categories: Array<{
      category: string;                    // 分类名称
      count: number;                       // 该分类商品数量
    }>;
    validation: {
      passed: boolean;                     // 验证是否通过
      errors?: string[];                   // 验证错误 (如有)
      warnings?: string[];                 // 验证警告 (如有)
    };
    previousVersion: string;               // 上一版本标识
    currentVersion: string;                // 当前版本标识
  };
}
```

---

## 🛠️ 通用规范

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
Access-Control-Allow-Origin: https://bengqian.com
X-Request-ID: 唯一请求标识
X-Response-Time: 响应时间(毫秒)
```

### 错误格式统一
```typescript
interface ErrorResponse {
  code: number;                            // 错误码
  message: string;                         // 错误消息
  error?: {
    field?: string;                        // 错误字段
    reason?: string;                       // 错误原因
    details?: any;                         // 详细信息
  };
  requestId: string;                       // 请求ID
  timestamp: string;                       // 时间戳
}
```

---

## 🚀 开发实施计划

### Phase 1: Mock服务 (0.5天)
1. 搭建json-server Mock服务
2. 创建完整Mock数据 (20+运势记录, 50+商品)
3. 实现所有API接口的Mock响应
4. 配置CORS和请求日志

### Phase 2: 前端开发 (基于Mock) (1-2周)
1. Vue 3 + Vant UI项目搭建
2. API服务层实现 (支持Mock/真实接口切换)
3. 页面开发 (首页、结果页)
4. 国际化配置和语言切换
5. 移动端优化和PWA功能

### Phase 3: 后端开发 (基于协议) (1-2周)
1. Express.js + MongoDB项目搭建
2. 运势算法实现 (幂等性保证)
3. 商品推荐引擎实现
4. Redis缓存配置
5. API接口实现 (严格按照协议)

### Phase 4: 集成测试 (0.5天)
1. 前端切换到真实接口
2. 幂等性验证测试
3. 性能和负载测试
4. 多语言功能测试

---

## ✅ 验收标准

### 功能验收
- [ ] 所有API接口响应格式与协议完全一致
- [ ] 幂等性验证：相同输入产生相同结果
- [ ] 三语言切换功能正常
- [ ] 移动端体验流畅
- [ ] 商品推荐准确有效

### 性能验收
- [ ] 运势计算响应时间 < 500ms
- [ ] 商品推荐响应时间 < 300ms
- [ ] 首屏加载时间 < 3s
- [ ] 缓存命中率 > 80%

### 兼容性验收
- [ ] iOS Safari 12+
- [ ] Android Chrome 70+
- [ ] 微信内置浏览器
- [ ] 支持PWA安装

---

**文档版本**: v1.0  
**最后更新**: 2024年1月15日  
**下一版本计划**: 增加用户登录、收藏功能、社交分享等扩展API 