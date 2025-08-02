# bengqian.com API v2.0 文档

## 📋 概述

**版本**: v2.0.0  
**基础URL**: `http://localhost:3001`  
**API前缀**: `/api`  
**文档更新**: 2025年8月1日  

### 🚀 v2.0 新特性

- ✅ **高性能缓存系统** - 8小时TTL，自动清理过期缓存
- ✅ **结构化日志记录** - Winston日志系统，多级别日志
- ✅ **实时性能监控** - 请求统计、响应时间、成功率监控
- ✅ **智能错误处理** - 统一错误格式，详细错误信息
- ✅ **速率限制保护** - 15分钟内最多100次请求（生产环境）
- ✅ **安全中间件** - Helmet安全头，CORS跨域保护
- ✅ **幂等性保证** - 基于种子的确定性算法
- ✅ **优雅关闭** - 信号处理，资源清理

## 🔐 认证

当前版本暂不需要认证，所有端点均为公开访问。

## 📊 响应格式

### 成功响应
```json
{
  "success": true,
  "data": {
    // 具体数据内容
  },
  "cached": false  // 可选，指示是否来自缓存
}
```

### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述",
    "field": "字段名"  // 可选，验证错误时包含
  }
}
```

## 🛠️ API端点

### 1. 健康检查

**端点**: `GET /health`  
**描述**: 检查服务器健康状态和性能指标  

#### 响应示例
```json
{
  "status": "ok",
  "timestamp": "2025-08-01T09:06:58.384Z",
  "version": "2.0.0",
  "environment": "development",
  "uptime": 10,
  "services": {
    "api": "healthy",
    "cache": "healthy",
    "performance": {
      "totalRequests": 4,
      "successRate": 100,
      "averageResponseTime": 0.55,
      "cacheSize": 1
    }
  }
}
```

### 2. 性能统计

**端点**: `GET /stats`  
**描述**: 获取详细的性能统计信息  

#### 响应示例
```json
{
  "performance": {
    "requests": {
      "total": 4,
      "success": 4,
      "error": 0,
      "averageResponseTime": 0.55
    },
    "endpoints": {
      "POST /api/fortune/calculate": {
        "count": 2,
        "averageTime": 0.86
      }
    }
  },
  "cache": {
    "size": 1,
    "keys": ["fortune_测试用户_1990-01-01_male_zh-CN_2025-08-01"]
  },
  "memory": {
    "rss": 46465024,
    "heapTotal": 12632064,
    "heapUsed": 11140216
  },
  "uptime": 80.54
}
```

### 3. 运势计算

**端点**: `POST /api/fortune/calculate`  
**描述**: 计算用户的今日运势，支持缓存和幂等性  

#### 请求参数
```json
{
  "name": "张三",           // 必填，2-20个字符
  "birthday": "1990-01-01", // 必填，YYYY-MM-DD格式
  "gender": "male",         // 必填，male或female
  "language": "zh-CN"       // 可选，zh-CN/zh-TW/en-US
}
```

#### 响应示例
```json
{
  "success": true,
  "data": {
    "id": "fortune_20250801_269",
    "fortuneId": "fortune_20250801_269",
    "userId": "u_张三_1990-01-01_male",
    "userInfo": {
      "name": "张三",
      "birthday": "1990-01-01",
      "gender": "male",
      "language": "zh-CN",
      "zodiacSign": "摩羯座"
    },
    "calculationMeta": {
      "seed": 316638314,
      "date": "2025-08-01",
      "algorithm": "v2.0"
    },
    "scores": {
      "overall": 43,
      "love": 54,
      "career": 46,
      "wealth": 55,
      "health": 63
    },
    "luckyElements": {
      "color": "#96CEB4",
      "numbers": [9, 44, 685],
      "direction": "西南"
    },
    "advice": {
      "overall": "今日运势较弱，宜静不宜动，多思考少行动。",
      "love": "感情运势低迷，容易产生误会，需要更多沟通。",
      "career": "工作运势不佳，容易出现阻碍，保持低调为宜。",
      "wealth": "财运不济，避免投资和大额消费，理性消费。",
      "health": "健康状况稳定，注意作息规律，适量运动。"
    },
    "summary": "今日运势较弱，宜静不宜动，多思考少行动。",
    "timestamp": "2025-08-01T09:07:58.213Z",
    "createdAt": "2025-08-01T09:07:58.213Z",
    "expiresAt": "2025-08-01T17:07:58.213Z"
  },
  "cached": true
}
```

#### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "姓名是必填项且必须是字符串",
    "field": "name"
  }
}
```

### 4. 商品推荐

**端点**: `GET /api/products/recommend/:fortuneId`  
**描述**: 根据运势ID获取个性化商品推荐  

#### 路径参数
- `fortuneId`: 运势ID，从运势计算接口获取

#### 响应示例
```json
{
  "success": true,
  "data": {
    "fortuneId": "fortune_20250801_269",
    "recommendations": [
      {
        "id": "prod_001",
        "name": "招财金蟾摆件",
        "category": "风水摆件",
        "price": 288,
        "originalPrice": 388,
        "currency": "CNY",
        "images": {
          "thumbnail": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=150&h=150&fit=crop",
          "medium": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop",
          "large": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=600&fit=crop"
        },
        "description": "纯铜制作，口含金币，寓意财源广进",
        "tags": ["招财", "摆件", "铜制"],
        "seller": {
          "name": "开运阁",
          "rating": 4.8,
          "location": "北京"
        },
        "stock": 50,
        "sales": 1200,
        "fortuneAspects": ["wealth", "career"],
        "matchScore": 85,
        "recommendReason": "基于您的运势分析，这款商品能够提升您的wealth运势"
      }
    ],
    "total": 3
  }
}
```

### 5. 国际化翻译

**端点**: `GET /api/i18n/translations/:language`  
**描述**: 获取指定语言的翻译文本  

#### 路径参数
- `language`: 语言代码，支持 zh-CN, zh-TW, en-US

#### 响应示例
```json
{
  "success": true,
  "data": {
    "language": "zh-CN",
    "translations": {
      "common": {
        "appName": "本钱运势",
        "todayFortune": "今日运势",
        "calculate": "计算运势"
      },
      "home": {
        "title": "本钱运势",
        "subtitle": "探索你的每日运势，发现生活的无限可能",
        "startButton": "开始测算运势"
      },
      "fortune": {
        "form": {
          "name": "姓名",
          "birthday": "生日",
          "gender": "性别",
          "male": "男",
          "female": "女",
          "submit": "开始计算"
        },
        "luckyNumbers": "幸运数字",
        "luckyColor": "幸运颜色",
        "luckyDirection": "幸运方位"
      },
      "result": {
        "title": "运势结果",
        "overall": "综合运势",
        "love": "爱情运势",
        "career": "事业运势",
        "wealth": "财富运势",
        "health": "健康运势"
      },
      "products": {
        "title": "推荐商品",
        "loadMore": "加载更多",
        "loadError": "加载失败"
      }
    },
    "lastUpdated": "2025-08-01T09:08:20.286Z"
  }
}
```

### 6. 历史记录

**端点**: `GET /api/fortune/history/:userId`  
**描述**: 获取用户的运势历史记录  

#### 路径参数
- `userId`: 用户ID，格式为 `u_{name}_{birthday}_{gender}`

#### 查询参数
- `page`: 页码，默认1
- `limit`: 每页数量，默认10，最大50

#### 响应示例
```json
{
  "success": true,
  "data": {
    "userId": "u_测试用户_1990-01-01_male",
    "history": [
      {
        "id": "fortune_20250801_000",
        "date": "2025-08-01",
        "overall": 60,
        "summary": "第1天的运势分析结果..."
      },
      {
        "id": "fortune_20250731_001",
        "date": "2025-07-31",
        "overall": 61,
        "summary": "第2天的运势分析结果..."
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 3,
      "total": 30,
      "totalPages": 10
    }
  }
}
```

### 7. 管理接口 - 重新加载商品配置

**端点**: `POST /api/admin/products/reload`  
**描述**: 重新加载商品配置，清理相关缓存  

#### 响应示例
```json
{
  "success": true,
  "message": "商品配置已重新加载",
  "timestamp": "2025-08-01T09:08:31.896Z"
}
```

## 🔧 错误代码

| 错误代码 | HTTP状态码 | 描述 |
|---------|-----------|------|
| `VALIDATION_ERROR` | 400 | 请求参数验证失败 |
| `NOT_FOUND` | 404 | 请求的资源不存在 |
| `RATE_LIMIT_EXCEEDED` | 429 | 请求频率超过限制 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |

## 📈 性能特性

### 缓存策略
- **运势计算结果**: 8小时TTL，基于用户信息和日期
- **自动清理**: 每小时清理一次过期缓存
- **缓存命中**: 相同输入直接返回缓存结果

### 幂等性保证
- **种子生成**: 基于用户信息和日期的SHA256哈希
- **确定性算法**: 相同输入始终产生相同结果
- **版本控制**: algorithm字段标识算法版本

### 性能监控
- **响应时间**: 平均响应时间统计
- **成功率**: 请求成功率监控
- **端点统计**: 各端点的调用次数和平均响应时间
- **内存使用**: 实时内存使用情况

## 🛡️ 安全特性

### 速率限制
- **窗口时间**: 15分钟
- **请求限制**: 开发环境1000次/窗口，生产环境100次/窗口
- **超限响应**: 返回429状态码和重试建议

### 安全头
- **Content Security Policy**: 限制资源加载来源
- **CORS**: 配置允许的源域名
- **请求大小限制**: 最大10MB

### 输入验证
- **参数类型**: 严格的类型检查
- **格式验证**: 日期格式、枚举值验证
- **长度限制**: 字符串长度限制

## 📝 日志系统

### 日志级别
- **Error**: 错误日志，记录到 `logs/error.log`
- **Info**: 信息日志，包含请求详情
- **Debug**: 调试日志，开发环境可见

### 日志格式
```json
{
  "level": "info",
  "message": "API Request",
  "service": "bengqian-api",
  "timestamp": "2025-08-01T09:08:20.286Z",
  "ip": "::1",
  "method": "GET",
  "url": "/api/i18n/translations/zh-CN",
  "statusCode": 200,
  "responseTime": 0.25,
  "userAgent": "curl/8.6.0"
}
```

## 🚀 部署说明

### 环境变量
```bash
PORT=3001                    # 服务端口
HOST=localhost              # 服务主机
NODE_ENV=production         # 环境模式
API_PREFIX=/api             # API前缀
```

### 启动命令
```bash
# 开发环境
npm run dev

# 生产环境
npm start

# 优化版服务器
node src/server-optimized.js
```

### 健康检查
```bash
curl http://localhost:3001/health
```

## 📞 技术支持

- **GitHub**: https://github.com/bengqian/api-docs
- **API版本**: v2.0.0
- **最后更新**: 2025年8月1日

---

*本文档描述了 bengqian.com API v2.0 的完整功能和使用方法。如有疑问，请查看 GitHub 仓库或联系技术支持。* 