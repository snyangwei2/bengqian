const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const moment = require('moment');
const fs = require('fs');
const path = require('path');
const winston = require('winston');
const { performance } = require('perf_hooks');

// ===== 配置和初始化 =====

// 创建Express应用
const app = express();

// 环境配置
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || 'localhost';
const NODE_ENV = process.env.NODE_ENV || 'development';
const API_PREFIX = process.env.API_PREFIX || '/api';

// ===== 日志系统 =====

// 创建Winston日志记录器
const logger = winston.createLogger({
  level: NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'bengqian-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// 开发环境添加控制台输出
if (NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// ===== 性能监控 =====

// 性能统计对象
const performanceStats = {
  requests: {
    total: 0,
    success: 0,
    error: 0,
    averageResponseTime: 0,
    responseTimesSum: 0
  },
  endpoints: {},
  startTime: Date.now()
};

// 性能监控中间件
function performanceMiddleware(req, res, next) {
  const startTime = performance.now();
  const originalSend = res.send;
  
  res.send = function(data) {
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    
    // 更新统计信息
    performanceStats.requests.total++;
    performanceStats.requests.responseTimesSum += responseTime;
    performanceStats.requests.averageResponseTime = 
      performanceStats.requests.responseTimesSum / performanceStats.requests.total;
    
    if (res.statusCode >= 200 && res.statusCode < 400) {
      performanceStats.requests.success++;
    } else {
      performanceStats.requests.error++;
    }
    
    // 记录端点统计
    const endpoint = `${req.method} ${req.route?.path || req.path}`;
    if (!performanceStats.endpoints[endpoint]) {
      performanceStats.endpoints[endpoint] = {
        count: 0,
        averageTime: 0,
        totalTime: 0
      };
    }
    
    performanceStats.endpoints[endpoint].count++;
    performanceStats.endpoints[endpoint].totalTime += responseTime;
    performanceStats.endpoints[endpoint].averageTime = 
      performanceStats.endpoints[endpoint].totalTime / performanceStats.endpoints[endpoint].count;
    
    // 记录日志
    logger.info('API Request', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: Math.round(responseTime * 100) / 100,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });
    
    originalSend.call(this, data);
  };
  
  next();
}

// ===== 中间件配置 =====

// 安全中间件
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// 速率限制
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: NODE_ENV === 'production' ? 100 : 1000, // 生产环境限制更严格
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: '请求过于频繁，请稍后再试',
      retryAfter: '15 minutes'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// CORS配置 - 修复：支持更多前端端口
app.use(cors({
  origin: [
    'http://localhost:5173', 
    'http://localhost:5174',  // 新增：支持备用端口
    'http://localhost:5175',  // 新增：支持更多备用端口
    'http://localhost:3000',
    'https://bengqian.com',
    'https://www.bengqian.com'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language', 'X-Requested-With', 'x-api-mode'],
}));

// 请求日志
app.use(morgan('combined', {
  stream: { write: message => logger.info(message.trim()) }
}));

// 请求解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 性能监控
app.use(performanceMiddleware);

// ===== 缓存系统 =====

// 简单内存缓存
const cache = new Map();
const CACHE_TTL = 8 * 60 * 60 * 1000; // 8小时

function getCacheKey(name, birthday, gender, language) {
  const today = new Date().toISOString().split('T')[0];
  return `fortune_${name}_${birthday}_${gender}_${language}_${today}`;
}

function getCachedFortune(name, birthday, gender, language) {
  const key = getCacheKey(name, birthday, gender, language);
  const cached = cache.get(key);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  // 清理过期缓存
  if (cached) {
    cache.delete(key);
  }
  
  return null;
}

function setCachedFortune(name, birthday, gender, language, fortuneData) {
  const key = getCacheKey(name, birthday, gender, language);
  cache.set(key, {
    data: fortuneData,
    timestamp: Date.now()
  });
}

// 定期清理过期缓存
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      cache.delete(key);
    }
  }
}, 60 * 60 * 1000); // 每小时清理一次

// ===== 错误处理 =====

// 自定义错误类
class APIError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends APIError {
  constructor(message, field) {
    super(message, 400, 'VALIDATION_ERROR');
    this.field = field;
  }
}

// 统一错误处理中间件
function errorHandler(err, req, res, next) {
  logger.error('API Error', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });
  
  if (err instanceof APIError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        field: err.field || undefined
      }
    });
  }
  
  // 未知错误
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: NODE_ENV === 'production' ? '服务器内部错误' : err.message
    }
  });
}

// ===== 请求验证 =====

function validateFortuneRequest(req, res, next) {
  const { name, birthday, gender, language } = req.body;
  
  // 验证必填字段
  if (!name || typeof name !== 'string') {
    throw new ValidationError('姓名是必填项且必须是字符串', 'name');
  }
  
  if (name.length < 2 || name.length > 20) {
    throw new ValidationError('姓名长度必须在2-20个字符之间', 'name');
  }
  
  if (!birthday || typeof birthday !== 'string') {
    throw new ValidationError('生日是必填项且必须是字符串', 'birthday');
  }
  
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
    throw new ValidationError('生日格式必须为YYYY-MM-DD', 'birthday');
  }
  
  if (!gender || !['male', 'female'].includes(gender)) {
    throw new ValidationError('性别必须是male或female', 'gender');
  }
  
  if (language && !['zh-CN', 'zh-TW', 'en-US'].includes(language)) {
    throw new ValidationError('语言必须是zh-CN、zh-TW或en-US之一', 'language');
  }
  
  next();
}

// ===== 运势计算逻辑 =====

function generateFortune(userInfo) {
  const { name, birthday, gender, language = 'zh-CN' } = userInfo;
  const today = new Date().toISOString().split('T')[0];
  
  // 生成种子（确保幂等性）
  const saltedInput = `${name}_${birthday}_${gender}_${today}_bengqian_salt_v2`;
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
  const fortuneId = `fortune_${today.replace(/-/g, '')}_${Math.abs(seed % 999).toString().padStart(3, '0')}`;
  const userId = `u_${name}_${birthday}_${gender}`;
  
  // 计算基础分数（考虑生日和性别的影响）
  const birthMonth = parseInt(birthday.split('-')[1]);
  const birthDay = parseInt(birthday.split('-')[2]);
  const genderBonus = gender === 'female' ? 2 : 0;
  const monthBonus = (birthMonth % 4) * 3;
  const dayBonus = (birthDay % 7) * 2;
  
  const baseScore = 50 + genderBonus + monthBonus + dayBonus;
  
  // 生成各维度分数
  const scores = {
    overall: Math.max(20, Math.min(100, baseScore + randomInt(-15, 15))),
    love: Math.max(20, Math.min(100, baseScore + randomInt(-20, 20))),
    career: Math.max(20, Math.min(100, baseScore + randomInt(-18, 18))),
    wealth: Math.max(20, Math.min(100, baseScore + randomInt(-16, 16))),
    health: Math.max(20, Math.min(100, baseScore + randomInt(-12, 12)))
  };
  
  // 生成幸运元素
  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
  const directions = ['东', '南', '西', '北', '东南', '西南', '东北', '西北'];
  
  const luckyElements = {
    color: choose(colors),
    numbers: [randomInt(1, 9), randomInt(10, 99), randomInt(100, 999)],
    direction: choose(directions)
  };
  
  // 生成建议
  const getAdviceByScore = (score, type) => {
    const level = score >= 80 ? 'high' : score >= 60 ? 'medium' : 'low';
    const adviceTemplates = {
      high: {
        overall: '今日运势极佳，是行动的好时机！把握机会，勇敢前进。',
        love: '爱情运势旺盛，单身者有望遇到心仪对象，恋人关系更进一步。',
        career: '事业运势强劲，工作效率高，容易获得上司认可和同事支持。',
        wealth: '财运亨通，投资理财有不错的收益，但仍需谨慎决策。',
        health: '身体状况良好，精力充沛，适合进行运动和户外活动。'
      },
      medium: {
        overall: '今日运势平稳，保持积极心态，稳步前进即可。',
        love: '感情运势一般，需要更多耐心和理解，避免争吵。',
        career: '工作运势尚可，完成既定任务，避免冒险决策。',
        wealth: '财运平平，收支基本平衡，不宜进行大额投资。',
        health: '健康状况稳定，注意作息规律，适量运动。'
      },
      low: {
        overall: '今日运势较弱，宜静不宜动，多思考少行动。',
        love: '感情运势低迷，容易产生误会，需要更多沟通。',
        career: '工作运势不佳，容易出现阻碍，保持低调为宜。',
        wealth: '财运不济，避免投资和大额消费，理性消费。',
        health: '健康需要关注，注意休息，避免过度劳累。'
      }
    };
    
    return adviceTemplates[level][type];
  };
  
  const advice = {
    overall: getAdviceByScore(scores.overall, 'overall'),
    love: getAdviceByScore(scores.love, 'love'),
    career: getAdviceByScore(scores.career, 'career'),
    wealth: getAdviceByScore(scores.wealth, 'wealth'),
    health: getAdviceByScore(scores.health, 'health')
  };
  
  // 生成星座信息
  const getZodiacSign = (birthday) => {
    const month = parseInt(birthday.split('-')[1]);
    const day = parseInt(birthday.split('-')[2]);
    
    const zodiacSigns = [
      { name: '水瓶座', start: [1, 20], end: [2, 18] },
      { name: '双鱼座', start: [2, 19], end: [3, 20] },
      { name: '白羊座', start: [3, 21], end: [4, 19] },
      { name: '金牛座', start: [4, 20], end: [5, 20] },
      { name: '双子座', start: [5, 21], end: [6, 21] },
      { name: '巨蟹座', start: [6, 22], end: [7, 22] },
      { name: '狮子座', start: [7, 23], end: [8, 22] },
      { name: '处女座', start: [8, 23], end: [9, 22] },
      { name: '天秤座', start: [9, 23], end: [10, 23] },
      { name: '天蝎座', start: [10, 24], end: [11, 22] },
      { name: '射手座', start: [11, 23], end: [12, 21] },
      { name: '摩羯座', start: [12, 22], end: [1, 19] }
    ];
    
    for (const sign of zodiacSigns) {
      const [startMonth, startDay] = sign.start;
      const [endMonth, endDay] = sign.end;
      
      if ((month === startMonth && day >= startDay) || 
          (month === endMonth && day <= endDay)) {
        return sign.name;
      }
    }
    
    return '摩羯座'; // 默认
  };
  
  const timestamp = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  
  return {
    id: fortuneId,
    fortuneId,
    userId,
    userInfo: {
      name,
      birthday,
      gender,
      language,
      zodiacSign: getZodiacSign(birthday)
    },
    calculationMeta: {
      seed: seed,
      date: today,
      algorithm: 'v2.0'
    },
    scores,
    luckyElements,
    advice,
    summary: advice.overall,
    timestamp,
    createdAt: timestamp,
    expiresAt
  };
}

// ===== API路由 =====

// 健康检查
app.get('/health', (req, res) => {
  const uptime = Date.now() - performanceStats.startTime;
  
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    environment: NODE_ENV,
    uptime: Math.floor(uptime / 1000),
    services: {
      api: 'healthy',
      cache: 'healthy',
      performance: {
        totalRequests: performanceStats.requests.total,
        successRate: performanceStats.requests.total > 0 
          ? Math.round((performanceStats.requests.success / performanceStats.requests.total) * 100) 
          : 0,
        averageResponseTime: Math.round(performanceStats.requests.averageResponseTime * 100) / 100,
        cacheSize: cache.size
      }
    }
  });
});

// 性能统计端点
app.get('/stats', (req, res) => {
  res.json({
    performance: performanceStats,
    cache: {
      size: cache.size,
      keys: Array.from(cache.keys()).slice(0, 10) // 只显示前10个键
    },
    memory: process.memoryUsage(),
    uptime: process.uptime()
  });
});

// POST /api/fortune/calculate - 运势计算
app.post(`${API_PREFIX}/fortune/calculate`, validateFortuneRequest, async (req, res, next) => {
  try {
    const { name, birthday, gender, language = 'zh-CN' } = req.body;
    
    // 检查缓存
    const cached = getCachedFortune(name, birthday, gender, language);
    if (cached) {
      logger.info('Cache hit for fortune calculation', { name, birthday, gender });
      return res.json({
        success: true,
        data: cached,
        cached: true
      });
    }
    
    // 生成新的运势
    const fortuneData = generateFortune({ name, birthday, gender, language });
    
    // 缓存结果
    setCachedFortune(name, birthday, gender, language, fortuneData);
    
    logger.info('Fortune calculated successfully', { 
      fortuneId: fortuneData.fortuneId,
      userId: fortuneData.userId 
    });
    
    res.json({
      success: true,
      data: fortuneData,
      cached: false
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/products/recommend/:fortuneId - 商品推荐
app.get(`${API_PREFIX}/products/recommend/:fortuneId`, (req, res, next) => {
  try {
    const { fortuneId } = req.params;
    
    // 加载商品配置
    const productsPath = path.join(__dirname, 'config', 'products.json');
    let products = [];
    
    if (fs.existsSync(productsPath)) {
      const productsData = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
      products = productsData.products || [];
    }
    
    // 模拟推荐逻辑（基于fortuneId生成一致的推荐）
    const seed = parseInt(fortuneId.slice(-3));
    const recommendCount = Math.min(3, products.length);
    const recommendations = [];
    
    for (let i = 0; i < recommendCount; i++) {
      const index = (seed + i) % products.length;
      const product = { ...products[index] };
      product.matchScore = 75 + ((seed + i) % 20);
      product.recommendReason = `基于您的运势分析，这款商品能够提升您的${product.fortuneAspects?.[0] || '整体'}运势`;
      recommendations.push(product);
    }
    
    res.json({
      success: true,
      data: {
        fortuneId,
        recommendations,
        total: recommendations.length
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/i18n/translations/:language - 国际化
app.get(`${API_PREFIX}/i18n/translations/:language`, (req, res, next) => {
  try {
    const { language } = req.params;
    
    // 完整的翻译数据
    const translations = {
      'zh-CN': {
        common: { 
          appName: "本钱运势", 
          todayFortune: "今日运势", 
          calculate: "计算运势",
          home: "首页",
          fortune: "运势",
          history: "历史",
          profile: "我的",
          confirm: "确定",
          cancel: "取消"
        },
        home: { 
          title: "本钱运势", 
          subtitle: "探索你的每日运势，发现生活的无限可能", 
          startButton: "开始测算运势",
          learnMore: "了解更多",
          features: {
            title: "精准预测",
            accurate: {
              title: "精准预测",
              desc: "融合传统命理学与现代分析技术"
            },
            daily: {
              title: "每日更新", 
              desc: "实时更新运势数据，把握每日机遇"
            },
            personalized: {
              title: "个性化推荐",
              desc: "根据个人运势特点推荐专属商品"
            },
            comprehensive: {
              title: "多算法融合",
              desc: "结合生辰八字、星座、数字命理多种算法"
            },
            intelligent: {
              title: "AI智能分析",
              desc: "运用人工智能技术深度解析运势规律"
            }
          },
          recent: {
            title: "最近记录",
            viewAll: "查看全部"
          }
        },
        fortune: { 
          title: "运势计算",
          calculating: "计算中...",
          calculatingDetail: "正在为您计算运势...",
          form: { 
            name: "姓名", 
            namePlaceholder: "请输入您的姓名",
            nameRequired: "请输入姓名",
            nameLength: "姓名长度应在2-10个字符之间",
            namePattern: "姓名只能包含中文、英文字母",
            birthday: "出生日期", 
            birthdayPlaceholder: "请选择出生日期",
            birthdayRequired: "请选择出生日期",
            gender: "性别", 
            genderPlaceholder: "请选择性别",
            genderRequired: "请选择性别",
            male: "男", 
            female: "女", 
            submit: "开始计算运势",
            personalInfo: "个人信息",
            tip: "请准确填写个人信息，以获得更精准的运势分析",
            validationHint: "请完善所有必填信息",
            selectGender: "选择性别",
            selectBirthday: "选择出生日期",
            selectBirthtime: "选择出生时间",
            birthtime: "出生时间",
            birthtimePlaceholder: "请选择出生时间（可选）",
            birthtimeRequired: "请选择出生时间",
            completeness: "表单完整度",
            birthtimeHelp: {
              title: "出生时间说明",
              message: "出生时间可以提高运势计算的准确性，如不确定可留空"
            }
          },
          luckyNumbers: "幸运数字", luckyColor: "幸运颜色", luckyDirection: "幸运方位",
          loadingSteps: {
            analyzing: "分析生辰八字",
            calculating: "计算运势指数", 
            generating: "生成运势报告"
          }
        },
        result: { 
          title: "运势结果", overall: "综合运势", love: "爱情运势", career: "事业运势", 
          wealth: "财富运势", health: "健康运势", viewProducts: "查看推荐商品", calculateAgain: "重新计算",
          luckyElements: "幸运元素", advice: "运势建议", dimensions: "运势维度",
          loading: "加载中...", notFound: "运势数据未找到", backHome: "返回首页", calculatedAt: "计算时间"
        },
                products: {
          title: "推荐商品",
          loading: "加载中...",
          loadMore: "加载更多",
          loadError: "加载失败",
          intro: {
            title: "为您推荐的商品",
            text: "基于您的运势分析，这些商品能够提升您的运势"
          },
          off: "折扣",
          viewDetails: "查看详情",
          categories: {
            feng_shui: "风水用品",
            jewelry: "珠宝首饰",
            clothing: "服饰鞋包",
            home_decor: "家居装饰",
            books: "书籍文具",
            health: "健康养生",
            travel: "旅行度假",
            electronics: "电子产品",
            food: "美食饮品",
            entertainment: "娱乐休闲",
            education: "教育培训",
            crystal: "水晶饰品"
          }
        },
        history: {
          title: "历史记录",
          noRecords: "暂无历史记录",
          empty: "暂无历史记录",
          calculateNow: "立即测算",
          viewDetail: "查看详情",
          today: "今天",
          yesterday: "昨天",
          clearConfirm: {
            title: "清空历史记录",
            message: "确定要清空所有历史记录吗？此操作不可恢复。",
            confirm: "确定",
            cancel: "取消"
          }
        },
        profile: {
          title: "我的",
          guest: "访客用户",
          login: "登录",
          totalCalculations: "次测算",
          menu: {
            history: "历史记录",
            historyDesc: "查看您的运势历史记录",
            settings: "设置",
            settingsDesc: "个性化设置和偏好",
            about: "关于我们",
            aboutDesc: "了解本钱运势的更多信息"
          },
          stats: {
            title: "使用统计",
            calculations: "测算次数",
            averageScore: "平均运势分数",
            bestScore: "最佳运势分数",
            consecutive: "连续测算天数"
          },
          calculateNow: "立即测算",
          trend: {
            title: "运势趋势"
          },
          exportData: "导出数据"
        },
        settings: {
          title: "设置",
          language: {
            title: "语言设置",
            current: "当前语言"
          },
          notifications: {
            title: "通知设置",
            daily: "每日运势提醒",
            reminders: "运势提醒"
          },
          privacy: {
            title: "隐私设置",
            saveHistory: "保存历史记录",
            analytics: "数据分析"
          },
          display: {
            title: "显示设置",
            theme: "主题模式",
            animations: "动画效果"
          },
          data: {
            title: "数据管理",
            export: "导出数据",
            exportDesc: "导出您的运势历史数据",
            clear: "清空数据",
            clearDesc: "清空所有本地数据"
          },
          about: {
            title: "关于",
            version: "版本信息",
            feedback: "意见反馈"
          }
        },
        about: {
          title: "关于我们",
          appName: "本钱运势",
          version: "版本 1.0.0",
          description: "本钱运势是一款专业的运势分析应用，融合传统命理学与现代科技，为您提供精准的每日运势预测和个性化建议。",
          website: "官方网站",
          websiteUrl: "https://bengqian.com",
          email: "联系邮箱",
          copyright: "版权所有 © 2024 bengqian.com"
        },
        notFound: {
          title: "页面未找到",
          message: "抱歉，您访问的页面不存在",
          backHome: "返回首页"
        }
      },
      'zh-TW': {
        common: { 
          appName: "本錢運勢", 
          todayFortune: "今日運勢", 
          calculate: "計算運勢",
          home: "首頁",
          fortune: "運勢",
          history: "歷史",
          profile: "我的",
          confirm: "確定",
          cancel: "取消"
        },
        home: { 
          title: "本錢運勢", 
          subtitle: "探索你的每日運勢，發現生活的無限可能", 
          startButton: "開始測算運勢",
          learnMore: "了解更多",
          features: {
            title: "精準預測",
            accurate: {
              title: "精準預測",
              desc: "融合傳統命理學與現代分析技術"
            },
            daily: {
              title: "每日更新", 
              desc: "實時更新運勢數據，把握每日機遇"
            },
            personalized: {
              title: "個性化推薦",
              desc: "根據個人運勢特點推薦專屬商品"
            },
            comprehensive: {
              title: "多算法融合",
              desc: "結合生辰八字、星座、數字命理多種算法"
            },
            intelligent: {
              title: "AI智能分析",
              desc: "運用人工智能技術深度解析運勢規律"
            }
          },
          recent: {
            title: "最近記錄",
            viewAll: "查看全部"
          }
        },
        fortune: { 
          form: { 
            name: "姓名", 
            nameLength: "姓名長度應在2-10個字符之間",
            namePattern: "姓名只能包含中文、英文字母",
            birthday: "生日", 
            gender: "性別", 
            male: "男", 
            female: "女", 
            submit: "開始計算" 
          },
          luckyNumbers: "幸運數字", luckyColor: "幸運顏色", luckyDirection: "幸運方位"
        },
        result: { 
          title: "運勢結果", overall: "綜合運勢", love: "愛情運勢", career: "事業運勢", 
          wealth: "財富運勢", health: "健康運勢", viewProducts: "查看推薦商品", calculateAgain: "重新計算",
          luckyElements: "幸運元素", advice: "運勢建議", dimensions: "運勢維度",
          loading: "載入中...", notFound: "運勢資料未找到", backHome: "返回首頁", calculatedAt: "計算時間"
        },
        products: { 
          title: "推薦商品", 
          loading: "載入中...",
          loadMore: "載入更多", 
          loadError: "載入失敗",
          intro: {
            title: "為您推薦的商品",
            text: "基於您的運勢分析，這些商品能夠提升您的運勢"
          },
          off: "折扣",
          viewDetails: "查看詳情",
          categories: {
            feng_shui: "風水用品",
            jewelry: "珠寶首飾",
            clothing: "服飾鞋包",
            home_decor: "家居裝飾",
            books: "書籍文具",
            health: "健康養生",
            travel: "旅行度假",
            electronics: "電子產品",
            food: "美食飲品",
            entertainment: "娛樂休閒",
            education: "教育培訓",
            crystal: "水晶飾品"
          }
        },
        history: {
          title: "歷史記錄",
          noRecords: "暫無歷史記錄",
          empty: "暫無歷史記錄",
          calculateNow: "立即測算",
          viewDetail: "查看詳情",
          today: "今天",
          yesterday: "昨天",
          clearConfirm: {
            title: "清空歷史記錄",
            message: "確定要清空所有歷史記錄嗎？此操作不可恢復。",
            confirm: "確定",
            cancel: "取消"
          }
        },
        profile: {
          title: "我的",
          guest: "訪客用戶",
          login: "登錄",
          totalCalculations: "次測算",
          menu: {
            history: "歷史記錄",
            historyDesc: "查看您的運勢歷史記錄",
            settings: "設置",
            settingsDesc: "個性化設置和偏好",
            about: "關於我們",
            aboutDesc: "了解本錢運勢的更多信息"
          },
          stats: {
            title: "使用統計",
            calculations: "測算次數",
            averageScore: "平均運勢分數",
            bestScore: "最佳運勢分數",
            consecutive: "連續測算天數"
          },
          calculateNow: "立即測算",
          trend: {
            title: "運勢趨勢"
          },
          exportData: "導出數據"
        },
        settings: {
          title: "設置",
          language: {
            title: "語言設置",
            current: "當前語言"
          },
          notifications: {
            title: "通知設置",
            daily: "每日運勢提醒",
            reminders: "運勢提醒"
          },
          privacy: {
            title: "隱私設置",
            saveHistory: "保存歷史記錄",
            analytics: "數據分析"
          },
          display: {
            title: "顯示設置",
            theme: "主題模式",
            animations: "動畫效果"
          },
          data: {
            title: "數據管理",
            export: "導出數據",
            exportDesc: "導出您的運勢歷史數據",
            clear: "清空數據",
            clearDesc: "清空所有本地數據"
          },
          about: {
            title: "關於",
            version: "版本信息",
            feedback: "意見反饋"
          }
        },
        about: {
          title: "關於我們",
          appName: "本錢運勢",
          version: "版本 1.0.0",
          description: "本錢運勢是一款專業的運勢分析應用，融合傳統命理學與現代科技，為您提供精準的每日運勢預測和個性化建議。",
          website: "官方網站",
          websiteUrl: "https://bengqian.com",
          email: "聯繫郵箱",
          copyright: "版權所有 © 2024 bengqian.com"
        },
        notFound: {
          title: "頁面未找到",
          message: "抱歉，您訪問的頁面不存在",
          backHome: "返回首頁"
        }
      },
      'en-US': {
        common: { 
          appName: "Fortune Today", 
          todayFortune: "Today's Fortune", 
          calculate: "Calculate Fortune",
          home: "Home",
          fortune: "Fortune",
          history: "History",
          profile: "Profile"
        },
        home: { 
          title: "Fortune Today", 
          subtitle: "Explore your daily fortune and discover life's possibilities", 
          startButton: "Start Fortune Reading",
          learnMore: "Learn More",
          features: {
            title: "Accurate Prediction",
            accurate: {
              title: "Accurate Prediction",
              desc: "Combining traditional numerology with modern analytics"
            },
            daily: {
              title: "Daily Updates", 
              desc: "Real-time fortune updates to seize daily opportunities"
            },
            personalized: {
              title: "Personalized Recommendations",
              desc: "Tailored product suggestions based on your fortune"
            },
            comprehensive: {
              title: "Multi-Algorithm Fusion",
              desc: "Integrating Bazi, Astrology, and Numerology algorithms"
            },
            intelligent: {
              title: "AI Intelligent Analysis",
              desc: "Using artificial intelligence to deeply analyze fortune patterns"
            }
          },
          recent: {
            title: "Recent Records",
            viewAll: "View All"
          }
        },
        fortune: { 
          form: { 
            name: "Name", 
            nameLength: "Name length should be between 2-10 characters",
            namePattern: "Name can only contain Chinese characters and English letters",
            birthday: "Birthday", 
            gender: "Gender", 
            male: "Male", 
            female: "Female", 
            submit: "Calculate" 
          },
          luckyNumbers: "Lucky Numbers", luckyColor: "Lucky Color", luckyDirection: "Lucky Direction"
        },
        result: { 
          title: "Fortune Result", overall: "Overall Fortune", love: "Love Fortune", career: "Career Fortune", 
          wealth: "Wealth Fortune", health: "Health Fortune", viewProducts: "View Recommended Products", calculateAgain: "Calculate Again",
          luckyElements: "Lucky Elements", advice: "Fortune Advice", dimensions: "Fortune Dimensions",
          loading: "Loading...", notFound: "Fortune data not found", backHome: "Back to Home", calculatedAt: "Calculated at"
        },
        products: { 
          title: "Recommended Products", 
          loading: "Loading...",
          loadMore: "Load More", 
          loadError: "Load Failed",
          intro: {
            title: "Recommended Products for You",
            text: "Based on your fortune analysis, these products can enhance your luck"
          },
          off: "Off",
          viewDetails: "View Details",
          categories: {
            feng_shui: "Feng Shui Items",
            jewelry: "Jewelry",
            clothing: "Apparel & Bags",
            home_decor: "Home Decor",
            books: "Books & Stationery",
            health: "Health & Wellness",
            travel: "Travel & Vacation",
            electronics: "Electronics",
            food: "Food & Beverages",
            entertainment: "Entertainment & Leisure",
            education: "Education & Training",
            crystal: "Crystal Accessories"
          }
        },
        history: {
          title: "History",
          noRecords: "No history records",
          empty: "No history records",
          calculateNow: "Calculate Now",
          viewDetail: "View Detail",
          today: "Today",
          yesterday: "Yesterday",
          clearConfirm: {
            title: "Clear History",
            message: "Are you sure you want to clear all history records? This action cannot be undone.",
            confirm: "Confirm",
            cancel: "Cancel"
          }
        },
        profile: {
          title: "Profile",
          guest: "Guest User",
          login: "Login",
          totalCalculations: "calculations",
          menu: {
            history: "History",
            historyDesc: "View your fortune history records",
            settings: "Settings",
            settingsDesc: "Personalized settings and preferences",
            about: "About Us",
            aboutDesc: "Learn more about Fortune Today"
          },
          stats: {
            title: "Usage Statistics",
            calculations: "Calculations",
            averageScore: "Average Fortune Score",
            bestScore: "Best Fortune Score",
            consecutive: "Consecutive Days"
          },
          calculateNow: "Calculate Now",
          trend: {
            title: "Fortune Trend"
          },
          exportData: "Export Data"
        },
        settings: {
          title: "Settings",
          language: {
            title: "Language Settings",
            current: "Current Language"
          },
          notifications: {
            title: "Notification Settings",
            daily: "Daily Fortune Reminder",
            reminders: "Fortune Reminders"
          },
          privacy: {
            title: "Privacy Settings",
            saveHistory: "Save History",
            analytics: "Data Analytics"
          },
          display: {
            title: "Display Settings",
            theme: "Theme Mode",
            animations: "Animations"
          },
          data: {
            title: "Data Management",
            export: "Export Data",
            exportDesc: "Export your fortune history data",
            clear: "Clear Data",
            clearDesc: "Clear all local data"
          },
          about: {
            title: "About",
            version: "Version Info",
            feedback: "Feedback"
          }
        },
        about: {
          title: "About Us",
          appName: "Fortune Today",
          version: "Version 1.0.0",
          description: "Fortune Today is a professional fortune analysis app that combines traditional numerology with modern technology to provide accurate daily fortune predictions and personalized advice.",
          website: "Official Website",
          websiteUrl: "https://bengqian.com",
          email: "Contact Email",
          copyright: "Copyright © 2024 bengqian.com"
        },
        notFound: {
          title: "Page Not Found",
          message: "Sorry, the page you are looking for does not exist",
          backHome: "Back to Home"
        }
      }
    };
    
    // 在英文翻译中添加about对象
    translations['en-US'].about = {
      title: "About Us",
      appName: "Fortune Today",
      version: "Version 1.0.0", 
      description: "Fortune Today is a professional fortune analysis app that combines traditional numerology with modern technology to provide accurate daily fortune predictions and personalized advice.",
      website: "Official Website",
      websiteUrl: "https://bengqian.com",
      email: "Contact Email",
      copyright: "Copyright © 2024 bengqian.com"
    };
    
    const translation = translations[language] || translations['zh-CN'];
    
    res.json({
      success: true,
      data: {
        language,
        translations: translation,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/fortune/history/:userId - 历史记录
app.get(`${API_PREFIX}/fortune/history/:userId`, (req, res, next) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    
    // 模拟历史数据（实际应从数据库获取）
    const mockHistory = [];
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      mockHistory.push({
        id: `fortune_${dateStr.replace(/-/g, '')}_${i.toString().padStart(3, '0')}`,
        date: dateStr,
        overall: 60 + (i % 40),
        summary: `第${i + 1}天的运势分析结果...`
      });
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedHistory = mockHistory.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: {
        userId,
        history: paginatedHistory,
        pagination: {
          page,
          limit,
          total: mockHistory.length,
          totalPages: Math.ceil(mockHistory.length / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/products/reload - 重新加载商品配置
app.post(`${API_PREFIX}/admin/products/reload`, (req, res, next) => {
  try {
    // 清理商品相关缓存
    for (const key of cache.keys()) {
      if (key.includes('products')) {
        cache.delete(key);
      }
    }
    
    logger.info('Product configuration reloaded');
    
    res.json({
      success: true,
      message: '商品配置已重新加载',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// 根路径
app.get('/', (req, res) => {
  res.json({
    name: 'bengqian.com API v2.0',
    version: '2.0.0',
    description: '今日运势查询平台后端API服务 - 优化版',
    features: [
      '高性能缓存系统',
      '结构化日志记录',
      '实时性能监控',
      '智能错误处理',
      '速率限制保护',
      '安全中间件'
    ],
    endpoints: {
      health: '/health',
      stats: '/stats',
      fortune: `${API_PREFIX}/fortune/calculate`,
      products: `${API_PREFIX}/products/recommend/:fortuneId`,
      i18n: `${API_PREFIX}/i18n/translations/:language`,
      history: `${API_PREFIX}/fortune/history/:userId`,
      admin: `${API_PREFIX}/admin/products/reload`
    },
    documentation: 'https://github.com/bengqian/api-docs'
  });
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `端点 ${req.method} ${req.originalUrl} 不存在`,
      availableEndpoints: [
        'GET /',
        'GET /health',
        'GET /stats',
        `POST ${API_PREFIX}/fortune/calculate`,
        `GET ${API_PREFIX}/products/recommend/:fortuneId`,
        `GET ${API_PREFIX}/i18n/translations/:language`,
        `GET ${API_PREFIX}/fortune/history/:userId`,
        `POST ${API_PREFIX}/admin/products/reload`
      ]
    }
  });
});

// 错误处理中间件
app.use(errorHandler);

// ===== 服务器启动 =====

// 优雅关闭处理
function gracefulShutdown(signal) {
  logger.info(`收到${signal}信号，正在优雅关闭服务器...`);
  
  server.close(() => {
    logger.info('HTTP服务器已关闭');
    
    // 清理缓存
    cache.clear();
    
    logger.info('所有资源已清理，服务器已安全退出');
    process.exit(0);
  });
  
  // 强制退出超时
  setTimeout(() => {
    logger.error('强制退出：优雅关闭超时');
    process.exit(1);
  }, 10000);
}

// 启动服务器
const server = app.listen(PORT, HOST, () => {
  logger.info('🚀 bengqian.com API服务器启动成功!');
  logger.info(`📍 地址: http://${HOST}:${PORT}`);
  logger.info(`🔗 API端点:`);
  logger.info(`   POST http://${HOST}:${PORT}${API_PREFIX}/fortune/calculate`);
  logger.info(`   GET  http://${HOST}:${PORT}${API_PREFIX}/products/recommend/:fortuneId`);
  logger.info(`   GET  http://${HOST}:${PORT}${API_PREFIX}/i18n/translations/:language`);
  logger.info(`   GET  http://${HOST}:${PORT}${API_PREFIX}/fortune/history/:userId`);
  logger.info(`   POST http://${HOST}:${PORT}${API_PREFIX}/admin/products/reload`);
  logger.info(`🏥 健康检查: http://${HOST}:${PORT}/health`);
  logger.info(`📊 性能统计: http://${HOST}:${PORT}/stats`);
  logger.info('✅ 后端API现在可以接收前端请求了!');
});

// 监听退出信号
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// 监听未捕获的异常
process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝:', { reason, promise });
  gracefulShutdown('unhandledRejection');
});

module.exports = app; 