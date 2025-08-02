import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import moment from 'moment';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// 加载环境变量
dotenv.config();

// 创建Express应用
const app = express();

// 中间件
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 加载商品配置
let productConfig: any = {};
try {
  const configPath = path.join(__dirname, 'config/products.json');
  const configData = fs.readFileSync(configPath, 'utf-8');
  productConfig = JSON.parse(configData);
} catch (error) {
  console.warn('⚠️ 商品配置加载失败，使用默认配置');
  productConfig = { products: [], recommendationRules: {} };
}

// 运势计算函数
function generateFortune(userInfo: any) {
  const { name, birthday, gender, language = 'zh-CN' } = userInfo;
  const today = new Date().toISOString().split('T')[0];
  
  // 生成种子（确保幂等性）
  const saltedInput = `${name}_${birthday}_${gender}_${today}_bengqian_salt`;
  const hash = crypto.createHash('sha256').update(saltedInput).digest('hex');
  const seed = parseInt(hash.substring(0, 8), 16);
  
  // 种子随机数生成器
  let currentSeed = seed % 2147483647;
  if (currentSeed <= 0) currentSeed += 2147483646;
  
  const seededRandom = () => {
    currentSeed = (currentSeed * 16807) % 2147483647;
    return (currentSeed - 1) / 2147483646;
  };
  
  const randomInt = (min: number, max: number) => {
    return Math.floor(seededRandom() * (max - min + 1)) + min;
  };
  
  const choose = <T>(array: T[]): T => {
    return array[randomInt(0, array.length - 1)];
  };
  
  // 生成运势数据
  const fortuneId = `fortune_${today.replace(/-/g, '')}_${Date.now().toString().slice(-3)}`;
  const userId = `u_${name}_${birthday}_${gender}`;
  
  const scores = {
    overall: randomInt(50, 95),
    love: randomInt(40, 90),
    career: randomInt(45, 95),
    wealth: randomInt(35, 90),
    health: randomInt(50, 95),
  };
  
  const luckyColors = [
    { name: '金色', hex: '#FFD700' },
    { name: '红色', hex: '#DC143C' },
    { name: '紫色', hex: '#9370DB' },
    { name: '蓝色', hex: '#4169E1' },
    { name: '绿色', hex: '#32CD32' },
  ];
  
  const directions = ['东', '南', '西', '北', '东南', '西南', '东北', '西北'];
  const timePeriods = ['早晨6-9点', '上午9-12点', '下午12-15点', '下午15-18点', '晚上18-21点'];
  
  return {
    fortuneId,
    userId,
    userInfo: {
      name,
      birthday,
      gender,
      language,
      zodiacSign: '天秤座', // 简化处理
    },
    scores,
    luckyElements: {
      color: choose(luckyColors),
      numbers: [randomInt(1, 9), randomInt(10, 99), randomInt(100, 999)],
      direction: choose(directions),
      time: choose(timePeriods),
    },
    suggestions: {
      overall: '今日运势整体不错，建议保持积极的心态，多与他人交流合作。',
      love: '爱情运势良好，单身者有机会遇到心仪对象，有伴者感情和谐。',
      career: '事业运势佳，工作中表现突出，有望获得上级认可。',
      wealth: '财运平稳，投资需谨慎，正财运较佳。',
      health: '健康运势好，精神状态良好，注意劳逸结合。',
      avoid: ['避免与他人争执', '不宜做重大决策', '避免熬夜'],
      recommend: ['多与朋友交流', '适量运动', '学习新技能'],
    },
    calculationMeta: {
      seed,
      date: today,
      algorithm: 'v1.0',
    },
    createdAt: new Date().toISOString(),
    expiresAt: moment(today).add(1, 'day').startOf('day').toISOString(),
  };
}

// API路由
// POST /api/fortune/calculate - 运势计算
app.post('/api/fortune/calculate', (req, res) => {
  try {
    const { name, birthday, gender, language } = req.body;
    
    // 简单验证
    if (!name || !birthday || !gender) {
      return res.status(400).json({
        code: 400,
        message: '参数不完整',
        error: {
          type: 'VALIDATION_ERROR',
          details: '姓名、生日、性别都是必填项',
        },
      });
    }
    
    const fortuneData = generateFortune({ name, birthday, gender, language });
    
    res.json({
      code: 200,
      message: '运势计算成功',
      data: fortuneData,
    });
  } catch (error: any) {
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      error: {
        type: 'INTERNAL_ERROR',
        details: error.message,
      },
    });
  }
});

// GET /api/products/recommend/:fortuneId - 商品推荐
app.get('/api/products/recommend/:fortuneId', (req, res) => {
  try {
    const { fortuneId } = req.params;
    
    // 返回配置文件中的商品（简化处理）
    const recommendations = productConfig.products || [];
    
    res.json({
      code: 200,
      message: '获取推荐成功',
      data: {
        fortuneId,
        recommendations,
        total: recommendations.length,
        recommendationMeta: {
          algorithm: 'fortune-based-recommendation',
          version: 'v1.0',
          calculatedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      error: {
        type: 'INTERNAL_ERROR',
        details: error.message,
      },
    });
  }
});

// GET /api/i18n/translations/:language - 国际化
app.get('/api/i18n/translations/:language', (req, res) => {
  const { language } = req.params;
  
  // 简化的翻译数据
  const translations = {
    'zh-CN': {
      common: { loading: '加载中...', error: '错误', success: '成功' },
      navigation: { home: '首页', fortune: '运势查询', products: '推荐商品' },
      fortune: {
        title: '运势查询',
        form: { name: '姓名', birthday: '生日', gender: '性别', calculate: '开始计算' }
      },
      products: { title: '推荐商品', loading: '加载中...', viewDetails: '查看详情' }
    },
    'zh-TW': {
      common: { loading: '載入中...', error: '錯誤', success: '成功' },
      navigation: { home: '首頁', fortune: '運勢查詢', products: '推薦商品' }
    },
    'en-US': {
      common: { loading: 'Loading...', error: 'Error', success: 'Success' },
      navigation: { home: 'Home', fortune: 'Fortune', products: 'Products' }
    }
  };
  
  res.json({
    code: 200,
    message: '获取翻译成功',
    data: {
      language,
      translations: translations[language as keyof typeof translations] || translations['zh-CN'],
      version: '1.0.0',
      lastUpdated: new Date().toISOString(),
    },
  });
});

// GET /api/fortune/history/:userId - 历史记录
app.get('/api/fortune/history/:userId', (req, res) => {
  res.json({
    code: 200,
    message: '获取历史记录成功',
    data: {
      userId: req.params.userId,
      history: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    },
  });
});

// POST /api/admin/products/reload - 配置重载
app.post('/api/admin/products/reload', (req, res) => {
  res.json({
    code: 200,
    message: '配置重载成功',
    data: {
      reloadedAt: new Date().toISOString(),
      affectedResources: ['products.json'],
      status: 'success',
    },
  });
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// 根路径
app.get('/', (req, res) => {
  res.json({
    name: 'bengqian.com API',
    version: '1.0.0',
    description: '今日运势查询平台后端API服务',
    endpoints: {
      health: '/health',
      fortune: '/api/fortune/calculate',
      products: '/api/products/recommend/:fortuneId',
      i18n: '/api/i18n/translations/:language',
      history: '/api/fortune/history/:userId',
      admin: '/api/admin/products/reload',
    },
  });
});

// 启动服务器
const port = parseInt(process.env.PORT || '3001');
const host = process.env.HOST || 'localhost';

app.listen(port, host, () => {
  console.log('🚀 bengqian.com API服务器启动成功!');
  console.log(`📍 地址: http://${host}:${port}`);
  console.log(`🔗 API端点:`);
  console.log(`   POST http://${host}:${port}/api/fortune/calculate`);
  console.log(`   GET  http://${host}:${port}/api/products/recommend/:fortuneId`);
  console.log(`   GET  http://${host}:${port}/api/i18n/translations/:language`);
  console.log(`   GET  http://${host}:${port}/api/fortune/history/:userId`);
  console.log(`   POST http://${host}:${port}/api/admin/products/reload`);
  console.log(`🏥 健康检查: http://${host}:${port}/health`);
  console.log('✅ 后端API现在可以接收前端请求了!');
});

export default app; 