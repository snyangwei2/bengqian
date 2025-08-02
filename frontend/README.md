# bengqian.com 前端项目

🔮 今日运势查询平台 - 前端应用

## 📋 项目概述

基于Vue 3 + Vant UI的移动端优先运势查询平台，支持多语言国际化，具备完整的Mock服务集成能力。

## 🚀 技术栈

- **框架**: Vue 3 + TypeScript
- **构建工具**: Vite
- **UI组件**: Vant 4.x
- **路由**: Vue Router
- **状态管理**: Pinia
- **国际化**: Vue I18n
- **样式**: SCSS + PostCSS
- **HTTP客户端**: Axios
- **测试**: Vitest

## ✨ 核心特性

- 🎯 **API优先开发**: 支持Mock/真实API无缝切换
- 🌐 **多语言支持**: 中文简体/繁体/英文
- 📱 **移动端优先**: 完美适配各种移动设备
- 🎨 **现代化UI**: 基于Vant的精美界面
- 🔄 **状态管理**: 基于Pinia的响应式状态
- 🛠️ **开发工具**: 完整的调试和开发工具链
- ⚡ **性能优化**: 懒加载、缓存等优化策略

## 📁 项目结构

```
frontend/
├── public/              # 静态资源
├── src/
│   ├── api/            # API服务层
│   │   ├── http.ts     # HTTP请求封装
│   │   ├── fortune.ts  # 运势相关API
│   │   ├── products.ts # 商品相关API
│   │   ├── i18n.ts     # 国际化API
│   │   └── index.ts    # 统一导出
│   ├── components/     # 公共组件
│   ├── i18n/          # 国际化配置
│   ├── router/        # 路由配置
│   ├── stores/        # 状态管理
│   │   ├── app.ts     # 应用状态
│   │   ├── fortune.ts # 运势状态
│   │   ├── user.ts    # 用户状态
│   │   └── types.ts   # 类型定义
│   ├── styles/        # 样式文件
│   ├── types/         # TypeScript类型
│   ├── utils/         # 工具函数
│   ├── views/         # 页面组件
│   ├── App.vue        # 根组件
│   └── main.ts        # 应用入口
├── .env.development   # 开发环境配置
├── .env.production    # 生产环境配置
├── package.json       # 项目配置
├── tsconfig.json      # TypeScript配置
└── vite.config.ts     # Vite配置
```

## 🛠️ 安装和使用

### 1. 安装依赖
```bash
cd frontend
npm install
```

### 2. 启动开发服务器
```bash
npm run dev
```

### 3. 构建生产版本
```bash
npm run build
```

### 4. 预览生产版本
```bash
npm run preview
```

## 🔧 环境配置

### 开发环境 (.env.development)
- API基础URL: `http://localhost:3000` (Mock服务)
- 启用调试工具和请求日志
- 支持热重载和开发工具

### 生产环境 (.env.production)
- API基础URL: `https://api.bengqian.com`
- 禁用调试工具
- 优化构建输出

## 📡 API集成

项目支持两种API模式：

### Mock模式 (开发环境)
- **服务地址**: http://localhost:3000
- **数据来源**: Mock服务器
- **特点**: 本地开发、快速迭代

### 生产模式
- **服务地址**: https://api.bengqian.com
- **数据来源**: 真实后端服务
- **特点**: 正式环境、实时数据

### API切换
```javascript
// 开发环境下可以动态切换
__debug__.api.switchToMock()      // 切换到Mock模式
__debug__.api.switchToProduction() // 切换到生产模式
```

## 🌐 国际化支持

支持三种语言：
- **zh-CN**: 中文简体
- **zh-TW**: 中文繁体
- **en**: English

语言切换：
```javascript
// 在组件中
const { locale } = useI18n()
locale.value = 'zh-TW'

// 通过Store
const appStore = useAppStore()
await appStore.switchLanguage('en')
```

## 🏪 状态管理

使用Pinia进行状态管理：

- **AppStore**: 应用全局状态（语言、网络、错误等）
- **FortuneStore**: 运势相关状态（当前运势、历史记录等）
- **UserStore**: 用户相关状态（个人信息、偏好设置等）

## 🎨 样式系统

- **设计系统**: 基于Vant的设计规范
- **主题色彩**: 金色系运势主题
- **响应式**: 移动端优先的响应式设计
- **工具类**: 完整的spacing、typography工具类

## 🛠️ 开发工具

### 调试面板
开发环境下可使用以下调试工具：

```javascript
// 快捷键: Ctrl/Cmd + K 打开调试面板

// 全局调试对象
__debug__.api.testAllAPIs()        // 测试所有API
__debug__.quickTest()              // 快速测试
__debug__.resetAll()               // 重置所有数据
```

### API测试
```javascript
// 测试运势计算
import { fortuneExamples } from '@/api/fortune'
await fortuneExamples.testChineseSimplified()

// 测试商品推荐
import { productsExamples } from '@/api/products'
await productsExamples.testRecommendations()

// 测试完整流程
await productsExamples.testFullFlow()
```

## 📝 开发指南

### 添加新页面
1. 在 `src/views/` 创建页面组件
2. 在 `src/router/index.ts` 添加路由配置
3. 更新导航菜单（如需要）

### 添加新API
1. 在 `src/types/api.ts` 定义接口类型
2. 在对应API文件中实现服务函数
3. 在 `src/api/index.ts` 导出新服务

### 添加新状态
1. 在 `src/stores/types.ts` 定义状态类型
2. 创建对应的store文件
3. 在 `src/stores/index.ts` 导出新store

## 🧪 测试

```bash
# 运行单元测试
npm run test

# 运行测试覆盖率
npm run test:coverage

# 类型检查
npm run type-check
```

## 🚀 部署

### 静态部署 (推荐)
构建后将 `dist/` 目录部署到：
- Vercel
- Netlify
- 阿里云OSS
- 腾讯云COS

### 服务器部署
```bash
npm run build
# 将dist目录部署到web服务器
```

## 📄 许可证

MIT License

---

✅ **前端项目已完成初始化，可以立即开始开发！** 