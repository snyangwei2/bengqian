# Cursor 任务分解 - 上下文工程版

## 🎯 项目全局上下文

### 在每个任务开始前，向Cursor提供以下上下文：

```
# bengqian.com 项目上下文

## 项目概述
bengqian.com 是今日运势查询平台，用户输入姓名、生日、性别后，系统计算运势评分并推荐商品。

## 技术架构
- 前端：Vue 3 + Vite + Vant UI + TypeScript + Vue I18n
- 后端：Node.js + Express.js + MongoDB + Redis
- 部署：阿里云/腾讯云
- 国际化：中文简体、中文繁体、英文

## 核心功能流程
用户填表 → 运势计算(八字+星座+数字命理) → 5维评分 → 商品推荐(配置文件) → 结果展示

## 关键设计要求
- 移动端优先，暖色调(金/橙/红)
- 基于Vant组件，无需专业设计师
- 商品数据存储在配置文件，支持手动修改
- 支持三语言切换，完全国际化

## 目录结构
frontend/ (Vue 3)、backend/ (Express)、docs/ (文档)
```

---

## 📋 第一阶段：项目基础 (第1周)

### Day 1: 技术方案设计和接口协议

#### Task 1.1: 完整技术方案和接口协议设计 (240分钟)
**Cursor Prompt**:
```
基于bengqian.com运势查询平台，创建完整的技术方案和接口协议：

技术方案要求：
- 接口协议优先 (API First) 开发模式
- 前后端完全并行开发
- Mock服务支持前端自主开发
- TypeScript接口定义

创建文档：
1. 技术架构设计文档
2. 完整接口协议文档 (包含5个核心API)
3. Mock数据示例
4. 前后端并行开发计划
5. 项目目录结构

接口协议包含：
- POST /api/fortune/calculate (运势计算)
- GET /api/products/recommend/:fortuneId (商品推荐)  
- GET /api/i18n/translations/:language (国际化)
- GET /api/fortune/history/:userId (历史记录)
- POST /api/admin/products/reload (配置重载)

每个接口都要有完整的TypeScript类型定义和Mock数据示例。
```

#### Task 1.2: Mock服务搭建 (120分钟)
**Cursor Prompt**:
```
[项目上下文：bengqian.com Mock服务，支持前端并行开发]

创建完整的Mock服务系统：

技术要求：
1. 使用json-server + 自定义中间件
2. 支持所有接口协议
3. 提供20+真实Mock数据
4. 支持CORS跨域和请求日志
5. 支持POST请求和动态响应

创建文件：
- mock/db.json (Mock数据库)
- mock/routes.json (路由映射)  
- mock/server.js (Mock服务器)
- mock/middlewares.js (自定义中间件)
- mock/data/ (分类Mock数据)

Mock数据要求：
- 运势数据：10组不同的运势记录
- 商品数据：20个商品，涵盖5个分类
- 国际化数据：中文简体/繁体/英文完整翻译
- 用户历史：多个用户的历史记录

确保Mock服务启动后前端可以立即开始API调用开发。
```

#### Task 1.3: 前端项目初始化 (Mock集成版) (90分钟)
**Cursor Prompt**:
```
[项目上下文：bengqian.com前端，基于Mock服务并行开发]

在frontend目录初始化Vue 3 + Vant项目，集成Mock服务：

技术栈：Vue 3 + Vite + Vant 4.x + TypeScript + Vue Router + Pinia + Vue I18n

核心要求：
1. 自动完成项目初始化和依赖安装
2. 配置Mock/真实接口切换系统
3. 集成完整的API服务层（基于接口协议）
4. 配置环境变量支持Mock服务
5. 设置TypeScript严格模式和接口类型

关键配置：
- .env.development (Mock模式)
- .env.production (真实接口模式)
- src/api/ (API服务层，支持Mock切换)
- src/types/ (TypeScript接口定义)

确保：
- 前端可以立即调用Mock接口
- 后续切换真实接口无需修改业务代码
- 开发体验完全不依赖后端进度

提供完整配置，包含接口调用示例。
```

#### Task 1.4: 后端项目初始化 (协议实现版) (75分钟)
**Cursor Prompt**:
```
[项目上下文：bengqian.com后端，基于接口协议并行开发]

在backend目录创建Express项目，严格按照接口协议：

技术栈：Express.js + MongoDB + Redis + i18next

开发重点：
1. 严格按照接口协议设计路由结构
2. 创建与前端Mock完全一致的响应格式
3. 配置MongoDB数据模型（基于接口定义）
4. 实现商品配置文件系统
5. 搭建基础中间件和错误处理

协议对照：
- POST /api/fortune/calculate → routes/fortune.js
- GET /api/products/recommend/:fortuneId → routes/products.js
- GET /api/i18n/translations/:language → routes/i18n.js

数据模型：
- models/Fortune.js (运势记录)
- models/User.js (用户信息)
- config/products.json (商品配置)

确保后端API与Mock服务响应格式完全一致。
```

#### Task 1.5: 前后端并行开发环境验证 (30分钟)
**Cursor Prompt**:
```
[项目上下文：验证前后端并行开发环境]

验证完整的并行开发环境：

验证要点：
1. Mock服务正常运行 (端口3000)
2. 前端项目正常启动 (端口5173)
3. 后端项目正常启动 (端口3001)
4. 前端成功调用Mock接口
5. 接口协议文档完整可用

测试步骤：
1. 启动Mock服务，验证所有接口返回
2. 启动前端，验证API服务层工作
3. 启动后端，验证路由结构正确
4. 确认接口响应格式一致性
5. 验证环境变量切换功能

输出验证报告：
- 各服务运行状态
- 接口调用测试结果
- 并行开发准备度评估
- 下一步开发建议

为前后端并行开发做好完整准备。
```

### Day 2: 前后端并行开发启动

#### Task 2.1: 前端Mock开发环境完善 (120分钟)
**Cursor Prompt**:
```
[项目上下文：前端基于Mock接口，完全自主开发]

完善前端Mock开发环境，开始核心功能开发：

开发重点：
1. 国际化系统完整配置
   - 三语言包(中文简体/繁体/英文)
   - 包含运势术语、表单、错误提示
   - 语言切换组件和逻辑
   
2. Vant UI主题配置
   - 暖色调主题(金#FFD700、橙#FF8C00、红#DC143C)
   - 移动端优先设计(375px基准)
   - 暗黑模式支持
   
3. API服务层完善
   - 基于Mock接口的完整API调用
   - 错误处理和加载状态
   - TypeScript类型完整支持
   
4. 基础组件库
   - FormInput (表单输入)
   - FormButton (表单按钮)
   - LoadingSpinner (加载动画)
   - LanguageSwitch (语言切换)

确保前端可以完全基于Mock数据进行开发，不依赖后端进度。
```

#### Task 2.2: 后端运势算法开发 (120分钟)
**Cursor Prompt**:
```
[项目上下文：后端运势计算算法，严格按照接口协议]

开发完整运势算法系统，确保与Mock接口响应格式一致：

算法要求：
1. 生辰八字算法(50%权重)
   - 公历转农历转换
   - 计算年月日时四柱
   - 五行相生相克分析
   
2. 星座算法(30%权重)
   - 12星座基础运势
   - 当日随机浮动因子
   
3. 数字命理(20%权重)
   - 中文姓名笔画计算
   - 英文姓名字母数值
   - 生命数字推算

输出格式：
- 5维评分：overall、love、career、wealth、health (0-100)
- 幸运元素：color、numbers、direction
- 运势建议：每个维度的文本建议
- 多语言支持：根据language参数返回对应语言

文件结构：
- backend/src/utils/bazi.js
- backend/src/utils/zodiac.js
- backend/src/utils/numerology.js
- backend/src/services/fortuneService.js

确保算法输出与Mock数据格式完全一致。
```

#### Task 2.3: 前端首页开发 (Mock版) (90分钟)
**Cursor Prompt**:
```
[项目上下文：前端首页开发，基于Mock接口]

开发完整的首页，调用Mock运势计算接口：

页面结构：
1. AppHeader (Logo + 语言切换)
2. Hero区域 (标题 + 副标题，支持国际化)
3. 运势查询表单
   - 姓名输入 (van-field，中英文验证)
   - 生日选择 (van-datetime-picker)
   - 性别选择 (van-radio-group)
   - 提交按钮 (van-button，loading状态)
4. AppFooter (底部导航)

技术实现：
- Vue 3 Composition API
- Vant组件集成
- 调用Mock /api/fortune/calculate接口
- 表单验证和错误处理
- 成功后跳转结果页
- 完整的加载和错误状态

确保：
- 调用Mock接口成功
- 用户体验流畅
- 多语言支持完整
- 移动端适配完美

提供完整页面实现。
```

#### Task 2.4: 后端API路由实现 (75分钟)
**Cursor Prompt**:
```
[项目上下文：后端API路由，实现真实接口]

实现后端API路由，与Mock接口格式完全一致：

API实现：
1. POST /api/fortune/calculate
   - 参数验证（name、birthday、gender、language）
   - 调用运势算法
   - 保存运势记录到MongoDB
   - 返回与Mock一致的响应格式
   
2. GET /api/products/recommend/:fortuneId
   - 查询运势记录
   - 基于评分从products.json推荐商品
   - 返回推荐商品列表
   
3. GET /api/i18n/translations/:language
   - 返回指定语言的翻译文件
   - 支持版本控制

中间件：
- 语言检测中间件
- 错误处理中间件
- 请求日志记录
- CORS配置

确保所有API响应格式与Mock服务完全一致。
```

#### Task 2.5: 前端API集成测试 (60分钟)
**Cursor Prompt**:
```
[项目上下文：前端Mock接口测试，确保并行开发顺利]

测试前端Mock接口集成，验证并行开发环境：

测试内容：
1. Mock接口调用测试
   - POST /api/fortune/calculate (运势计算)
   - GET /api/products/recommend/:fortuneId (商品推荐)
   - GET /api/i18n/translations/:language (国际化)

2. 前端功能测试
   - 首页表单提交和验证
   - 接口响应处理和错误处理
   - 语言切换功能
   - 加载状态显示

3. 用户体验测试
   - 移动端适配效果
   - 动画和交互流畅度
   - 多语言切换体验
   - 错误提示友好性

4. Mock/真实接口切换测试
   - 环境变量切换功能
   - 接口地址自动选择
   - 响应格式一致性验证

输出测试报告：
- Mock接口可用性
- 前端功能完整性
- 用户体验评估
- 接口集成准备度

确保前端可以完全基于Mock独立开发。
```

### Day 3: 数据和状态

#### Task 3.1: 数据模型设计 (90分钟)
**Cursor Prompt**:
```
[项目上下文：MongoDB数据模型，支持多语言]

设计完整数据模型：

模型要求：
1. Fortune (运势记录)
2. User (用户信息)  
3. I18nContent (国际化内容)
4. ProductConfig (商品配置)

技术要求：
- Mongoose Schema
- 索引优化
- 数据验证
- 中间件hooks
- 多语言字段

提供完整模型定义包含验证和索引。
```

#### Task 3.2: Pinia状态管理 (90分钟)
**Cursor Prompt**:
```
[项目上下文：Pinia状态管理，支持运势、语言、UI状态]

创建完整状态管理：

Store要求：
1. fortuneStore (运势状态)
2. languageStore (语言状态) 
3. uiStore (界面状态)
4. productStore (商品状态)

技术要求：
- TypeScript类型定义
- 数据持久化
- 异步action
- 错误处理
- 计算属性

提供完整实现包含所有store。
```

#### Task 3.3: 后端API实现 (105分钟)
**Cursor Prompt**:
```
[项目上下文：Express API，支持运势计算和商品推荐]

创建后端API系统：

路由要求：
1. 运势路由 (/api/fortune/*)
2. 商品路由 (/api/products/*)
3. 国际化路由 (/api/i18n/*)

控制器：
- fortuneController.js
- productController.js
- i18nController.js

中间件：语言检测、参数验证、错误处理、日志

技术要求：异步错误处理、参数验证、响应统一、多语言支持

提供完整实现包含详细错误处理。
```

#### Task 3.4: 商品推荐引擎 (75分钟)
**Cursor Prompt**:
```
[项目上下文：基于配置文件的智能推荐]

创建商品推荐引擎：

功能要求：
1. 配置文件解析和缓存
2. 基于运势评分的匹配算法
3. 多样性保证算法
4. 多语言本地化
5. 热重载支持

推荐逻辑：
- 评分阈值匹配
- 分类权重配置  
- 个性化调整
- A/B测试支持

文件：services/recommendationEngine.js

提供完整实现包含示例配置。
```

#### Task 3.5: 缓存和性能优化 (60分钟)
**Cursor Prompt**:
```
[项目上下文：Redis缓存，提升响应速度]

实现缓存和性能优化：

缓存策略：
1. 运势结果缓存(24小时)
2. 商品推荐缓存(1小时)
3. 国际化文件缓存(永久)

性能优化：
- 数据库查询优化
- 索引配置
- 连接池
- 内存监控

文件：services/cacheService.js

提供完整实现包含监控工具。
```

### Day 4-5: 页面实现

#### Task 4.1: 首页完整实现 (120分钟)
**Cursor Prompt**:
```
[项目上下文：bengqian.com首页，包含查询表单]

实现完整首页：

页面结构：
1. 顶部导航(Logo + 语言切换)
2. Hero区域(标题 + 描述)  
3. 运势查询表单(姓名 + 生日 + 性别)
4. 底部信息

技术要求：
- Vue 3 + Vant组件
- 表单验证(中英文姓名)
- 多语言支持
- 响应式适配
- 动画效果

文件：views/HomePage.vue, components/FortuneForm.vue

提供完整实现包含所有交互逻辑。
```

#### Task 4.2: 运势结果页实现 (135分钟)
**Cursor Prompt**:
```
[项目上下文：运势结果展示，包含评分和推荐]

实现运势结果页：

页面结构：
1. 顶部导航(返回 + 分享)
2. 用户信息卡片
3. 5个圆形进度条(动画)
4. 折叠面板详情
5. 幸运元素网格
6. 商品推荐轮播

技术要求：
- 数据动态加载
- 骨架屏loading
- 分享功能
- 图片懒加载

文件：views/ResultPage.vue

提供完整实现包含所有子组件。
```

#### Task 4.3: 路由导航系统 (75分钟)
**Cursor Prompt**:
```
[项目上下文：Vue Router多语言路由]

配置路由导航系统：

路由配置：
1. 多语言路由(/:lang?)
2. 页面路由(首页、结果页、404)
3. 路由守卫(语言检测、标题更新)

导航组件：
1. AppHeader (动态标题、返回逻辑)
2. AppFooter (底部导航、高亮)
3. 页面切换动画

提供完整实现包含路由配置和导航组件。
```

#### Task 4.4: 错误处理系统 (60分钟)
**Cursor Prompt**:
```
[项目上下文：全局错误处理和用户反馈]

实现错误处理系统：

错误处理：
1. 全局错误拦截
2. 网络错误处理  
3. 业务逻辑错误
4. 多语言错误信息

用户反馈：
1. 加载状态(loading、骨架屏)
2. 操作反馈(成功、失败提示)
3. 空状态处理
4. 重试机制

使用Vant组件：toast、notify、dialog、empty

提供完整实现包含所有错误场景。
```

#### Task 4.5: 移动端优化+PWA (90分钟)
**Cursor Prompt**:
```
[项目上下文：移动端体验优化，添加PWA]

实现移动端优化：

移动端优化：
1. 触摸交互优化
2. 性能优化(懒加载、虚拟滚动)
3. 适配优化(安全区域、横竖屏)
4. 用户体验(下拉刷新、返回顶部)

PWA功能：
1. manifest.json配置
2. Service Worker缓存
3. 离线访问支持
4. 添加到主屏幕

性能监控：首屏时间、交互响应、内存使用

提供完整实现包含PWA配置。
```

---

## 📋 第二阶段：集成测试 (第2周)

### Day 6-10: 联调和优化

#### Task 6.1: 前后端接口联调 (120分钟)
**Cursor Prompt**:
```
[项目上下文：前后端接口联调]

进行完整接口联调：

联调内容：
1. 运势计算接口
2. 商品推荐接口  
3. 国际化接口

开发环境配置：
- Vite代理配置
- 环境变量
- Mock数据支持

测试用例：正常流程、异常情况、边界条件

提供完整联调方案和测试。
```

#### Task 6.2-6.10: 测试、优化、部署
**类似的详细任务分解...**

---

## 🎯 每日Cursor使用指南

### 开始每日任务前的标准提示词：
```
今天是bengqian.com项目第[X]天开发。

项目上下文：
- 今日运势查询平台
- Vue 3 + Vant UI + Express.js
- 支持中文简体/繁体/英文
- 移动端优先，暖色调设计
- 商品推荐配置化管理

已完成：[列出昨日完成的任务]
今日目标：[今日任务列表]

请基于这个上下文开始今日开发。
```

### 关键成功因素：
1. **每次都提供项目上下文**
2. **明确任务目标和输出**  
3. **保持技术栈一致性**
4. **积累复用提示词**
5. **及时更新项目状态**

---

## 🎯 接口协议优先开发模式优势

### ✅ 开发效率提升
- **前后端完全并行开发**：时间节省30-50%
- **Mock服务支撑**：前端不等待后端，立即开始开发
- **接口协议明确**：减少沟通成本和理解误差
- **真实接口切换**：最后阶段只需改环境变量

### ✅ 代码质量保证
- **接口设计充分**：提前考虑所有场景，避免后期大改
- **前端代码稳定**：Mock到真实接口切换无需修改业务逻辑
- **类型安全**：TypeScript接口定义减少运行时错误
- **测试充分**：Mock环境可进行完整功能测试

### ✅ 项目风险控制
- **依赖解耦**：前后端进度互不影响
- **集成简化**：接口格式一致，集成风险极低
- **进度可控**：各端进度清晰透明
- **变更灵活**：接口协议变更影响面小

### 🚀 立即开始建议

1. **第一天**：完成技术方案和接口协议设计
2. **第二天上午**：搭建Mock服务
3. **第二天下午**：前后端开始并行开发
4. **开发期间**：严格按照接口协议实现
5. **集成阶段**：前端切换真实接口

通过这种**接口协议优先 + 上下文工程**的开发模式，bengqian.com项目可以实现：
- Cursor完全自主开发
- 无需专业设计师
- 商品数据配置化管理
- 前后端真正并行开发
- 开发效率提升3-5倍

让Cursor成为您最强大的开发团队！🎯 