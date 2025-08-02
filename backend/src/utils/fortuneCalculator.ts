/**
 * 综合运势计算器
 * 整合生辰八字、星座学、数字命理学等多种算法
 */

import { calculateBazi, calculateBaziScores, BaziInfo, BaziScores } from './baziCalculator'
import { 
  getZodiacSign, 
  getAstrologyInfo, 
  calculateAstrologyScores, 
  generateAstrologyLuckyElements,
  AstrologyInfo, 
  AstrologyScores 
} from './astrologyCalculator'
import { 
  calculateNumerology, 
  calculateNumerologyScores, 
  NumerologyInfo, 
  NumerologyScores 
} from './numerologyCalculator'

export interface FortuneRequest {
  name: string
  birthday: string
  birthtime?: string
  gender: string
  language: string
}

export interface FortuneResult {
  id: string
  calculationMeta: {
    seed: number
    date: string
    algorithm: string
  }
  request: FortuneRequest
  scores: {
    overall: number
    love: number
    career: number
    wealth: number
    health: number
  }
  luckyElements: {
    color: string
    numbers: number[]
    direction: string
  }
  advice: {
    overall: string
    love: string
    career: string
    wealth: string
    health: string
  }
  summary: string
  timestamp: string
  // 详细分析信息
  analysis: {
    bazi: BaziInfo
    astrology: AstrologyInfo
    numerology: NumerologyInfo
    weights: {
      bazi: number
      astrology: number
      numerology: number
    }
  }
  // 后端兼容字段
  fortuneId: string
  userId: string
  userInfo: {
    name: string
    birthday: string
    gender: string
    language: string
    zodiacSign: string
  }
  createdAt: string
  expiresAt: string
}

// 算法权重配置（可根据需要调整）
const ALGORITHM_WEIGHTS = {
  bazi: 0.5,      // 生辰八字权重50%
  astrology: 0.3,  // 星座学权重30%
  numerology: 0.2  // 数字命理学权重20%
}

// 建议模板
const ADVICE_TEMPLATES = {
  'zh-CN': {
    overall: {
      high: [
        '今日运势极佳，各方面都有不错的表现，是展现才华的好时机。',
        '运势旺盛，适合进行重要决策和开展新的计划。',
        '今日是你的幸运日，把握机会，积极行动。'
      ],
      medium: [
        '今日运势平稳，保持现状，稳扎稳打是最好的策略。',
        '运势良好，适合处理日常事务和维护人际关系。',
        '整体运势不错，保持积极心态，会有意外收获。'
      ],
      low: [
        '今日运势较低，建议保守行事，避免冒险决策。',
        '运势低迷，宜静不宜动，多思考少行动。',
        '今日需要谨慎，专注于内在修养和休息调整。'
      ]
    },
    love: {
      high: [
        '爱情运势爆棚，单身者易遇真命天子，有伴者感情升温。',
        '桃花运旺盛，是表达爱意和增进感情的好时机。',
        '感情运势极佳，适合约会、求婚等重要感情决定。'
      ],
      medium: [
        '感情运势平稳，需要更多沟通和理解来维系关系。',
        '爱情运势良好，适合与伴侣共度温馨时光。',
        '桃花运一般，保持真诚待人的态度很重要。'
      ],
      low: [
        '感情容易出现波折，需要耐心处理感情问题。',
        '爱情运势较差，避免在感情上做重大决定。',
        '感情方面需要更多理解和包容，避免争执。'
      ]
    },
    career: {
      high: [
        '事业运势旺盛，有升职加薪的机会，适合展现才能。',
        '工作运势强劲，适合推进重要项目和寻求突破。',
        '职场运势极佳，是争取机会和表现自己的好时机。'
      ],
      medium: [
        '工作运势稳定，保持现有节奏，注重细节处理。',
        '事业运势良好，团队合作会带来不错的成果。',
        '职场表现平稳，专注于技能提升和经验积累。'
      ],
      low: [
        '工作压力较大，避免冲动决策，谨慎处理职场关系。',
        '事业运势低迷，需要韬光养晦，积蓄实力。',
        '职场中需要更加谨慎，避免与同事发生冲突。'
      ]
    },
    wealth: {
      high: [
        '财运亨通，投资理财都有不错收益，是理财的好时机。',
        '偏财运不错，可考虑适度投资，但仍需谨慎。',
        '财运旺盛，收入有望增加，适合制定理财计划。'
      ],
      medium: [
        '财运稳定，收支平衡，可考虑长期投资规划。',
        '财运一般，建议理性消费，避免不必要的支出。',
        '经济状况平稳，适合储蓄和稳健投资。'
      ],
      low: [
        '财运不佳，不宜进行投资活动，控制消费为宜。',
        '经济压力较大，建议开源节流，谨慎理财。',
        '财运低迷，避免高风险投资，保守理财为上。'
      ]
    },
    health: {
      high: [
        '身心愉悦，充满活力和正能量，是锻炼身体的好时机。',
        '健康运势极佳，精神状态饱满，适合户外活动。',
        '身体状况良好，可以适当增加运动量，保持活力。'
      ],
      medium: [
        '身体状况良好，保持规律作息，注意劳逸结合。',
        '健康运势平稳，适度运动和均衡饮食很重要。',
        '身心状态不错，保持现有的健康习惯即可。'
      ],
      low: [
        '注意身体健康，多休息少熬夜，避免过度劳累。',
        '健康状况需要关注，建议定期体检和调理。',
        '身体状况一般，需要加强养生和调理身心。'
      ]
    }
  }
}

/**
 * 生成运势种子
 */
export function generateSeed(name: string, birthday: string, gender: string): number {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const seedString = `${name}_${birthday}_${gender}_${today}`
  
  let hash = 0
  for (let i = 0; i < seedString.length; i++) {
    const char = seedString.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  
  return Math.abs(hash)
}

/**
 * 综合运势计算主函数
 */
export async function generateFortune(request: FortuneRequest): Promise<FortuneResult> {
  const { name, birthday, birthtime = '12:00', gender, language } = request
  
  // 生成唯一种子确保幂等性
  const seed = generateSeed(name, birthday, gender)
  const rng = new SeededRandom(seed)
  
  // 生成运势ID
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const fortuneId = `fortune_${today}_${Math.abs(seed % 999).toString().padStart(3, '0')}`
  const userId = `u_${name}_${birthday}_${gender}`
  
  // 1. 计算生辰八字
  const baziInfo = calculateBazi(birthday, birthtime)
  const baziScores = calculateBaziScores(baziInfo, seed)
  
  // 2. 计算星座运势
  const zodiacSign = getZodiacSign(birthday)
  const astrologyInfo = getAstrologyInfo(zodiacSign)
  const astrologyScores = calculateAstrologyScores(astrologyInfo, new Date(), seed + 1)
  
  // 3. 计算数字命理学
  const numerologyInfo = calculateNumerology(name, birthday)
  const numerologyScores = calculateNumerologyScores(numerologyInfo, seed + 2)
  
  // 4. 综合计算最终得分
  const finalScores = {
    overall: Math.round(
      baziScores.overall * ALGORITHM_WEIGHTS.bazi +
      astrologyScores.overall * ALGORITHM_WEIGHTS.astrology +
      numerologyScores.overall * ALGORITHM_WEIGHTS.numerology
    ),
    love: Math.round(
      baziScores.love * ALGORITHM_WEIGHTS.bazi +
      astrologyScores.love * ALGORITHM_WEIGHTS.astrology +
      numerologyScores.love * ALGORITHM_WEIGHTS.numerology
    ),
    career: Math.round(
      baziScores.career * ALGORITHM_WEIGHTS.bazi +
      astrologyScores.career * ALGORITHM_WEIGHTS.astrology +
      numerologyScores.career * ALGORITHM_WEIGHTS.numerology
    ),
    wealth: Math.round(
      baziScores.wealth * ALGORITHM_WEIGHTS.bazi +
      astrologyScores.wealth * ALGORITHM_WEIGHTS.astrology +
      numerologyScores.wealth * ALGORITHM_WEIGHTS.numerology
    ),
    health: Math.round(
      baziScores.health * ALGORITHM_WEIGHTS.bazi +
      astrologyScores.health * ALGORITHM_WEIGHTS.astrology +
      numerologyScores.health * ALGORITHM_WEIGHTS.numerology
    )
  }
  
  // 5. 生成幸运元素（主要基于星座）
  const luckyElements = generateAstrologyLuckyElements(astrologyInfo, seed + 3)
  
  // 6. 生成建议
  const advice = generateAdvice(finalScores, language, seed + 4)
  
  const timestamp = new Date().toISOString()
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString() // 8小时后过期
  
  return {
    id: fortuneId,
    calculationMeta: {
      seed,
      date: today.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'),
      algorithm: 'v2.0-integrated'
    },
    request,
    scores: finalScores,
    luckyElements,
    advice,
    summary: advice.overall,
    timestamp,
    analysis: {
      bazi: baziInfo,
      astrology: astrologyInfo,
      numerology: numerologyInfo,
      weights: ALGORITHM_WEIGHTS
    },
    // 后端兼容字段
    fortuneId,
    userId,
    userInfo: {
      name,
      birthday,
      gender,
      language,
      zodiacSign
    },
    createdAt: timestamp,
    expiresAt
  }
}

/**
 * 生成运势建议
 */
function generateAdvice(
  scores: { overall: number; love: number; career: number; wealth: number; health: number },
  language: string,
  seed: number
): { overall: string; love: string; career: string; wealth: string; health: string } {
  const rng = new SeededRandom(seed)
  const templates = ADVICE_TEMPLATES[language as keyof typeof ADVICE_TEMPLATES] || ADVICE_TEMPLATES['zh-CN']
  
  const getAdviceByScore = (score: number, type: keyof typeof templates): string => {
    const level = score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low'
    const adviceList = templates[type][level]
    return rng.choose(adviceList)
  }
  
  return {
    overall: getAdviceByScore(scores.overall, 'overall'),
    love: getAdviceByScore(scores.love, 'love'),
    career: getAdviceByScore(scores.career, 'career'),
    wealth: getAdviceByScore(scores.wealth, 'wealth'),
    health: getAdviceByScore(scores.health, 'health')
  }
}

/**
 * 伪随机数生成器（确保幂等性）
 */
class SeededRandom {
  private seed: number

  constructor(seed: number) {
    this.seed = seed
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280
    return this.seed / 233280
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  choose<T>(array: T[]): T {
    if (array.length === 0) throw new Error('Cannot choose from empty array')
    return array[Math.floor(this.next() * array.length)]
  }
} 