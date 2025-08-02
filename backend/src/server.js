const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const crypto = require('crypto');
const moment = require('moment');
const fs = require('fs');
const path = require('path');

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

// 运势计算函数
function generateFortune(userInfo) {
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
  
  const randomInt = (min, max) => {
    return Math.floor(seededRandom() * (max - min + 1)) + min;
  };
  
  const choose = (array) => {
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
  ];
  
  const directions = ['东', '南', '西', '北'];
  const timePeriods = ['早晨6-9点', '上午9-12点', '下午12-15点'];
  
  const luckyColor = choose(luckyColors);
  const luckyNumbers = [randomInt(1, 9), randomInt(10, 99), randomInt(100, 999)];
  
  return {
    // 1&2: 以Mock为准 - 基础结构和数据格式
    id: fortuneId,
    calculationMeta: {
      seed: seed, // 3: 以真实服务为准 - 数字类型seed
      date: today,
      algorithm: 'v1.0' // 3: 以真实服务为准 - 算法版本
    },
    request: {
      name,
      birthday,
      gender,
      language
    },
    scores,
    luckyElements: {
      color: luckyColor.hex, // 2: 以Mock为准 - 直接返回hex值
      numbers: luckyNumbers,
      direction: choose(directions)
    },
    advice: {
      overall: '今日运势整体不错，建议保持积极的心态。',
      love: '爱情运势良好，单身者有机会遇到心仪对象。',
      career: '事业运势佳，工作中表现突出。',
      wealth: '财运平稳，投资需谨慎。',
      health: '健康运势好，精神状态良好。'
    },
    timestamp: new Date().toISOString(),
    // 4: 以真实服务为准 - 保留额外字段
    fortuneId,
    userId,
    userInfo: {
      name,
      birthday,
      gender,
      language,
      zodiacSign: '天秤座',
    },
    createdAt: new Date().toISOString(),
    expiresAt: moment(today).add(1, 'day').startOf('day').toISOString(),
  };
}

// POST /api/fortune/calculate - 运势计算
app.post('/api/fortune/calculate', (req, res) => {
  try {
    const { name, birthday, gender, language } = req.body;
    
    if (!name || !birthday || !gender) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PARAMS',
          message: '缺少必要参数',
          details: { name: !name, birthday: !birthday, gender: !gender }
        }
      });
    }
    
    const fortuneData = generateFortune({ name, birthday, gender, language });
    
    res.json({
      success: true,
      data: fortuneData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        code: 'CALCULATION_ERROR',
        message: '运势计算失败',
        details: error.message
      }
    });
  }
});

// GET /api/products/recommend/:fortuneId - 商品推荐
app.get('/api/products/recommend/:fortuneId', (req, res) => {
  const { fortuneId } = req.params;
  
  // 模拟商品数据
  const recommendations = [
    {
      id: 'prod_001',
      name: '招财金蟾摆件',
      category: '风水摆件',
      price: 288,
      originalPrice: 388,
      currency: 'CNY',
      images: {
        thumbnail: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=150&h=150&fit=crop',
        medium: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop',
        large: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=600&fit=crop'
      },
      description: '纯铜制作，口含金币，寓意财源广进',
      tags: ['招财', '摆件', '铜制'],
      seller: { name: '开运阁', rating: 4.8, location: '北京' },
      stock: 50,
      sales: 1200,
      fortuneAspects: ['wealth', 'career'],
      matchScore: 85,
      recommendReason: '您的财运指数较高，这款招财金蟾能进一步提升财运'
    }
  ];
  
  res.json({
    success: true,
    code: 200,
    message: '获取推荐成功',
    data: {
      fortuneId,
      recommendations,
      total: recommendations.length,
    },
  });
});

// GET /api/i18n/translations/:language - 国际化
app.get('/api/i18n/translations/:language', (req, res) => {
  const { language } = req.params;
  
  // 完整的翻译数据，与Mock服务保持一致
  const translations = {
    'zh-CN': {
      "common": {
        "appName": "本钱运势",
        "todayFortune": "今日运势",
        "calculate": "计算运势",
        "name": "姓名",
        "birthday": "生日",
        "gender": "性别",
        "male": "男",
        "female": "女",
        "submit": "提交",
        "loading": "计算中...",
        "error": "计算失败，请重试"
      },
      "home": {
        "title": "探索你的运势密码",
        "subtitle": "基于古老智慧与现代算法，为你揭示今日运势",
        "startButton": "开始测运势",
        "features": {
          "title": "核心功能",
          "accurate": {
            "title": "精准算法",
            "desc": "结合八字、星座、数字命理学等多维度分析"
          },
          "comprehensive": {
            "title": "全面解读",
            "desc": "涵盖感情、事业、财运、健康等各个方面"
          },
          "personalized": {
            "title": "个性推荐",
            "desc": "根据运势结果推荐专属开运商品"
          },
          "multilang": {
            "title": "多语支持",
            "desc": "支持简体中文、繁体中文、英文三种语言"
          }
        }
      },
      "fortune": {
        "title": "运势计算",
        "overall": "综合运势",
        "love": "感情运势",
        "career": "事业运势",
        "wealth": "财运",
        "health": "健康运势",
        "luckyColor": "幸运颜色",
        "luckyNumbers": "幸运数字",
        "luckyDirection": "幸运方位",
        "form": {
          "personalInfo": "个人信息",
          "name": "姓名",
          "namePlaceholder": "请输入您的姓名",
          "nameRequired": "请输入姓名",
          "gender": "性别",
          "genderPlaceholder": "请选择性别",
          "male": "男",
          "female": "女",
          "birthday": "出生日期",
          "birthdayPlaceholder": "请选择出生日期",
          "birthtime": "出生时间",
          "birthtimePlaceholder": "请选择出生时间（可选）",
          "submit": "开始计算运势",
          "calculating": "计算中...",
          "calculateError": "计算失败，请重试"
        }
      },
      "products": {
        "title": "推荐商品",
        "loading": "加载中...",
        "recommended": "推荐商品",
        "noRecommendations": "暂无推荐商品",
        "calculateFirst": "先去测运势",
        "price": "价格",
        "originalPrice": "原价",
        "sales": "销量",
        "stock": "库存",
        "buyNow": "立即购买",
        "addToCart": "加入购物车",
        "viewDetails": "查看详情",
        "matchScore": "匹配度",
        "recommendReason": "推荐理由",
        "off": "折",
        "intro": {
          "title": "为您精选的开运好物",
          "text": "根据您的运势特点，我们为您推荐以下商品，助您提升运势"
        },
        "categories": {
          "accessories": "配饰",
          "jewelry": "珠宝",
          "home": "家居",
          "books": "书籍",
          "health": "健康",
          "feng_shui": "风水",
          "crystal": "水晶",
          "incense": "香薰"
        },
        "loadMore": "加载更多",
        "loadError": "加载失败"
      }
    },
    'zh-TW': {
      "common": { "loading": "載入中...", "error": "錯誤", "success": "成功" },
      "navigation": { "home": "首頁", "fortune": "運勢查詢", "products": "推薦商品" }
    },
    'en-US': {
      "common": { "loading": "Loading...", "error": "Error", "success": "Success" },
      "navigation": { "home": "Home", "fortune": "Fortune", "products": "Products" }
    }
  };
  
  // 响应格式与Mock服务保持一致
  res.json({
    success: true,
    data: {
      language,
      translations: translations[language] || translations['zh-CN'],
      lastUpdated: new Date().toISOString(),
    },
  });
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// 根路径
app.get('/', (req, res) => {
  res.json({
    name: 'bengqian.com API',
    version: '1.0.0',
    description: '今日运势查询平台后端API服务',
  });
});

// 启动服务器
const port = 3001;
const host = 'localhost';

app.listen(port, host, () => {
  console.log('🚀 bengqian.com API服务器启动成功!');
  console.log(`📍 地址: http://${host}:${port}`);
  console.log('✅ 后端API现在可以接收前端请求了!');
});
