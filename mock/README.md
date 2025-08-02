# bengqian.com Mock服务器

🚀 为前端并行开发提供的完整Mock服务系统

## 📋 功能特性

- ✅ 完整的API接口模拟
- ✅ 支持5个核心API端点
- ✅ 智能运势计算算法（幂等性）
- ✅ 多语言支持（中文简体/繁体/英文）
- ✅ CORS跨域支持
- ✅ 请求日志记录
- ✅ 动态响应生成

## 🛠️ 安装和启动

### 1. 安装依赖
```bash
cd mock
npm install
```

### 2. 启动服务
```bash
# 普通启动
npm start

# 开发模式（自动重启）
npm run dev
```

### 3. 测试API
```bash
npm test
```

## 📡 API端点

### 1. 运势计算
```http
POST http://localhost:3000/api/fortune/calculate
Content-Type: application/json

{
  "name": "张三",
  "birthday": "1990-05-15",
  "gender": "male",
  "language": "zh-CN"
}
```

**响应示例:**
```json
{
  "success": true,
  "data": {
    "id": "fortune_20240115_001",
    "scores": {
      "overall": 78,
      "love": 82,
      "career": 75,
      "wealth": 68,
      "health": 85
    },
    "luckyElements": {
      "color": "#FFD700",
      "numbers": [3, 7, 21],
      "direction": "东南"
    },
    "advice": {
      "overall": "今日整体运势良好，适合进行重要决策。"
    }
  }
}
```

### 2. 商品推荐
```http
GET http://localhost:3000/api/products/recommend/fortune_20240115_001
```

### 3. 国际化翻译
```http
GET http://localhost:3000/api/i18n/translations/zh-CN
GET http://localhost:3000/api/i18n/translations/zh-TW
GET http://localhost:3000/api/i18n/translations/en
```

### 4. 历史记录
```http
GET http://localhost:3000/api/fortune/history/user_001?page=1&limit=10
```

### 5. 管理员配置重载
```http
POST http://localhost:3000/api/admin/products/reload
Content-Type: application/json

{
  "configPath": "/config/products.json"
}
```

## 🎯 核心特性

### 幂等性保证
- 相同输入（姓名+生日+性别+日期）产生相同结果
- 使用种子随机数生成算法
- 确保前端测试的一致性

### 多语言支持
- 中文简体 (`zh-CN`)
- 中文繁体 (`zh-TW`) 
- 英文 (`en`)

### 智能商品推荐
- 基于运势分数的匹配算法
- 动态计算推荐理由
- 支持多个运势维度

## 📊 Mock数据统计

- **运势记录**: 10+ 条不同场景的测试数据
- **商品数据**: 20+ 个商品，涵盖5个分类
- **翻译数据**: 3种语言的完整翻译
- **历史记录**: 多用户历史查询数据

## 🔧 文件结构

```
mock/
├── package.json          # 项目配置
├── server.js             # 主服务器文件
├── middlewares.js        # 自定义中间件
├── routes.json           # 路由映射
├── db.json              # 主数据库文件
├── test-api.js          # API测试脚本
├── data/                # 额外数据文件
│   ├── additional-fortunes.json
│   └── additional-products.json
└── README.md            # 说明文档
```

## 🚦 服务状态

启动后访问: http://localhost:3000

服务正常运行时会显示:
- 📍 服务地址和端口
- 🔗 所有可用的API端点
- 📊 Mock数据统计信息

## 💡 使用建议

1. **前端开发**: 设置环境变量切换Mock/真实API
2. **测试验证**: 使用test-api.js验证所有接口
3. **数据扩展**: 在data/目录下添加更多测试数据
4. **并行开发**: 前端无需等待后端，可立即开始开发

## 🔄 与真实API切换

前端可以通过环境变量轻松切换:

```javascript
// .env.development
VITE_API_BASE_URL=http://localhost:3000

// .env.production  
VITE_API_BASE_URL=https://api.bengqian.com
```

---

✅ **Mock服务已准备就绪，前端可以开始API调用开发！** 