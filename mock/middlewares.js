const moment = require('moment');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

// 直接加载数据库文件
const dbPath = path.join(__dirname, 'db.json')
let db = JSON.parse(fs.readFileSync(dbPath, 'utf8'))

// 加载额外的Mock数据
const additionalFortunesPath = path.join(__dirname, 'data', 'additional-fortunes.json')
let additionalFortunes = []
if (fs.existsSync(additionalFortunesPath)) {
  additionalFortunes = JSON.parse(fs.readFileSync(additionalFortunesPath, 'utf8'))
}

// 合并运势数据
const allFortunes = [...db.fortunes, ...additionalFortunes]

// 生成运势ID的工具函数
function generateFortuneId() {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `fortune_${today}_${random}`
}

// 生成种子的工具函数
function generateSeed(name, birthday, gender) {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `${name}_${birthday}_${gender}_${today}`
}

// 简单的伪随机数生成器
class SeededRandom {
  constructor(seed) {
    this.seed = seed
  }
  
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280
    return this.seed / 233280
  }
  
  nextInt(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min
  }
  
  choose(array) {
    return array[Math.floor(this.next() * array.length)]
  }
}

// 生成运势数据
function generateFortune(name, birthday, gender, language = 'zh-CN') {
  const seed = generateSeed(name, birthday, gender)
  const rng = new SeededRandom(seed.split('').reduce((a, b) => a + b.charCodeAt(0), 0))
  
  const fortuneId = generateFortuneId()
  const userId = `u_${name}_${birthday}_${gender}`
  
  // 生成各项得分 (保持一定的关联性)
  const baseScore = rng.nextInt(30, 90)
  const scores = {
    overall: Math.max(20, Math.min(100, baseScore + rng.nextInt(-10, 10))),
    love: Math.max(20, Math.min(100, baseScore + rng.nextInt(-15, 15))),
    career: Math.max(20, Math.min(100, baseScore + rng.nextInt(-15, 15))),
    wealth: Math.max(20, Math.min(100, baseScore + rng.nextInt(-15, 15))),
    health: Math.max(20, Math.min(100, baseScore + rng.nextInt(-15, 15)))
  }
  
  // 幸运元素
  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8']
  const directions = ['东', '南', '西', '北', '东南', '西南', '东北', '西北']
  
  const luckyElements = {
    color: rng.choose(colors),
    numbers: [rng.nextInt(1, 9), rng.nextInt(10, 99), rng.nextInt(100, 999)],
    direction: rng.choose(directions)
  }
  
  // 根据得分生成建议
  const getAdviceByScore = (score, type) => {
    const adviceTemplates = {
      'zh-CN': {
        overall: {
          high: ['今日运势极佳，是展现才华的好时机。', '运势旺盛，适合进行重要决策。', '今日是你的幸运日，各方面都很顺利。'],
          medium: ['今日运势良好，适合社交和合作。', '运势平稳，适合稳扎稳打。', '整体运势不错，保持积极心态。'],
          low: ['今日运势较低，建议保守行事。', '运势低迷，宜静不宜动。', '今日需要谨慎，避免冒险。']
        },
        love: {
          high: ['爱情运势爆棚，单身者易遇真命天子。', '桃花运旺盛，已有伴侣的人感情更加稳定。', '感情运势良好，单身者桃花运旺。'],
          medium: ['桃花运佳，有机会发展新的感情。', '感情需要更多沟通，避免误会。', '爱情运势平稳，需要耐心经营。'],
          low: ['感情容易出现波折，需要耐心处理。', '爱情运势较差，避免争执。', '感情方面需要更多理解和包容。']
        },
        career: {
          high: ['事业运势旺盛，有升职加薪的机会。', '工作运势强劲，适合推进重要项目。', '事业运势极佳，升职加薪在望。'],
          medium: ['团队合作顺利，项目进展良好。', '工作中保持谨慎，注意细节。', '职场运势稳定，保持现状即可。'],
          low: ['工作压力较大，避免冲动决策。', '职场中需要谨慎处理人际关系。', '事业运势低迷，需要韬光养晦。']
        },
        wealth: {
          high: ['财运亨通，投资理财都有不错收益。', '偏财运不错，可考虑适度投资。', '财运旺盛，适合理财投资。'],
          medium: ['财运稳定，可考虑长期投资。', '财运一般，建议理性消费。', '财运平稳，投资需谨慎。'],
          low: ['财运不佳，不宜进行投资活动。', '财运较弱，建议控制开支。', '财运低迷，避免高风险投资。']
        },
        health: {
          high: ['身心愉悦，充满活力和正能量。', '精神状态饱满，适合户外活动。', '身心健康，精力充沛。'],
          medium: ['身体状况良好，心情愉快。', '注意休息，避免过度劳累。', '健康状况良好，可适当增加运动。'],
          low: ['注意身体健康，多休息少熬夜。', '健康状况需要关注，建议定期体检。', '身体状况一般，需要调理。']
        }
      }
    }
    
    const level = score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low'
    const templates = adviceTemplates[language] || adviceTemplates['zh-CN']
    return rng.choose(templates[type][level])
  }
  
  const advice = {
    overall: getAdviceByScore(scores.overall, 'overall'),
    love: getAdviceByScore(scores.love, 'love'),
    career: getAdviceByScore(scores.career, 'career'),
    wealth: getAdviceByScore(scores.wealth, 'wealth'),
    health: getAdviceByScore(scores.health, 'health')
  }
  
  return {
    id: fortuneId,
    calculationMeta: {
      seed: seed,
      date: new Date().toISOString().slice(0, 10),
      algorithm: 'v1.0'
    },
    request: {
      name,
      birthday,
      gender,
      language
    },
    scores,
    luckyElements,
    advice,
    summary: advice.overall,
    timestamp: new Date().toISOString(),
    // 额外字段供后端兼容
    fortuneId,
    userId,
    userInfo: {
      name,
      birthday,
      gender,
      language,
      zodiacSign: '天秤座' // 简化处理
    },
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString() // 8小时后过期
  }
}

// 推荐商品函数
function recommendProducts(fortuneId) {
  // 查找运势数据
  let fortune = allFortunes.find(f => f.id === fortuneId)
  
  // 如果找不到，创建一个默认的运势对象
  if (!fortune) {
    fortune = {
      id: fortuneId,
      scores: { overall: 70, love: 65, career: 75, wealth: 60, health: 80 }
    }
  }
  
  // 根据运势推荐商品
  const products = db.products || []
  const recommendations = products
    .map(product => {
      // 计算匹配分数
      const matchScore = Math.floor(Math.random() * 40) + 60 // 60-100分
      
      return {
        ...product,
        matchScore,
        recommendReason: `根据您的${Object.keys(fortune.scores)[Math.floor(Math.random() * 5)]}运势推荐`,
        categoryKey: getCategoryKey(product.category)
      }
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6) // 返回前6个推荐
  
  return recommendations
}

// 分类映射函数
function getCategoryKey(category) {
  const categoryMap = {
    '风水摆件': 'feng_shui',
    '开运饰品': 'lucky_accessories', 
    '水晶宝石': 'crystals',
    '护身符': 'amulets',
    '香薰用品': 'aromatherapy',
    '风水植物': 'feng_shui_plants',
    '开运书籍': 'lucky_books',
    '其他': 'others'
  }
  return categoryMap[category] || 'others'
}

// 错误处理中间件
function handleError(res, error, code = 500) {
  console.error('Mock API Error:', error)
  res.status(code).json({
    success: false,
    error: {
      code: code === 400 ? 'INVALID_PARAMS' : 'SERVER_ERROR',
      message: error.message || '服务器错误',
      details: error.details || {}
    }
  })
}

// 主中间件函数
module.exports = (req, res, next) => {
  // 添加CORS头
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With')
  
  // 处理预检请求
  if (req.method === 'OPTIONS') {
    res.sendStatus(200)
    return
  }
  
  // 添加请求日志
  console.log(`[${new Date().toLocaleString()}] ${req.method} ${req.path}`)
  
  try {
    // 运势计算接口
    if (req.method === 'POST' && req.path === '/api/fortune/calculate') {
      const { name, birthday, gender, language = 'zh-CN' } = req.body
      
      if (!name || !birthday || !gender) {
        return handleError(res, { 
          message: '缺少必要参数',
          details: { name: !name, birthday: !birthday, gender: !gender }
        }, 400)
      }
      
      const fortune = generateFortune(name, birthday, gender, language)
      
      return res.json({
        success: true,
        data: fortune
      })
    }
    
    // 商品推荐接口
    if (req.method === 'GET' && req.path.startsWith('/api/products/recommend/')) {
      const fortuneId = req.path.split('/').pop()
      
      if (!fortuneId) {
        return handleError(res, { message: '缺少运势ID' }, 400)
      }
      
      const recommendations = recommendProducts(fortuneId)
      
      return res.json({
        success: true,
        data: {
          fortuneId,
          recommendations,
          total: recommendations.length,
          timestamp: new Date().toISOString()
        }
      })
    }
    
    // 国际化接口
    if (req.method === 'GET' && req.path.startsWith('/api/i18n/translations/')) {
      const language = req.path.split('/').pop()
      
      const translations = db.translations && db.translations[language]
      
      if (!translations) {
        return handleError(res, { message: '不支持的语言' }, 404)
      }
      
      return res.json({
        success: true,
        data: {
          language,
          translations,
          lastUpdated: new Date().toISOString()
        }
      })
    }
    
    // 健康检查接口
    if (req.method === 'GET' && req.path === '/health') {
      return res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        services: {
          mock: 'running',
          database: 'connected'
        }
      })
    }
    
  } catch (error) {
    return handleError(res, error)
  }
  
  // 继续到默认处理器
  next()
} 