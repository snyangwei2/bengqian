/**
 * 星座运势计算算法
 * 基于西方占星学理论实现
 */

export interface AstrologyInfo {
  zodiacSign: string
  element: string  // 火、土、风、水
  quality: string  // 基本、固定、变动
  rulingPlanet: string
  luckyNumbers: number[]
  luckyColors: string[]
  compatibleSigns: string[]
}

export interface AstrologyScores {
  overall: number
  love: number
  career: number
  wealth: number
  health: number
}

// 星座基础信息
const ZODIAC_INFO: Record<string, AstrologyInfo> = {
  '白羊座': {
    zodiacSign: '白羊座',
    element: '火',
    quality: '基本',
    rulingPlanet: '火星',
    luckyNumbers: [1, 8, 17],
    luckyColors: ['#FF4500', '#DC143C'],
    compatibleSigns: ['狮子座', '射手座', '双子座', '水瓶座']
  },
  '金牛座': {
    zodiacSign: '金牛座',
    element: '土',
    quality: '固定',
    rulingPlanet: '金星',
    luckyNumbers: [2, 6, 20],
    luckyColors: ['#228B22', '#8FBC8F'],
    compatibleSigns: ['处女座', '摩羯座', '巨蟹座', '双鱼座']
  },
  '双子座': {
    zodiacSign: '双子座',
    element: '风',
    quality: '变动',
    rulingPlanet: '水星',
    luckyNumbers: [3, 12, 21],
    luckyColors: ['#FFD700', '#FFA500'],
    compatibleSigns: ['天秤座', '水瓶座', '白羊座', '狮子座']
  },
  '巨蟹座': {
    zodiacSign: '巨蟹座',
    element: '水',
    quality: '基本',
    rulingPlanet: '月亮',
    luckyNumbers: [4, 13, 22],
    luckyColors: ['#C0C0C0', '#E6E6FA'],
    compatibleSigns: ['天蝎座', '双鱼座', '金牛座', '处女座']
  },
  '狮子座': {
    zodiacSign: '狮子座',
    element: '火',
    quality: '固定',
    rulingPlanet: '太阳',
    luckyNumbers: [5, 14, 23],
    luckyColors: ['#FFD700', '#FF8C00'],
    compatibleSigns: ['白羊座', '射手座', '双子座', '天秤座']
  },
  '处女座': {
    zodiacSign: '处女座',
    element: '土',
    quality: '变动',
    rulingPlanet: '水星',
    luckyNumbers: [6, 15, 24],
    luckyColors: ['#8FBC8F', '#20B2AA'],
    compatibleSigns: ['金牛座', '摩羯座', '巨蟹座', '天蝎座']
  },
  '天秤座': {
    zodiacSign: '天秤座',
    element: '风',
    quality: '基本',
    rulingPlanet: '金星',
    luckyNumbers: [7, 16, 25],
    luckyColors: ['#FFB6C1', '#DDA0DD'],
    compatibleSigns: ['双子座', '水瓶座', '狮子座', '射手座']
  },
  '天蝎座': {
    zodiacSign: '天蝎座',
    element: '水',
    quality: '固定',
    rulingPlanet: '冥王星',
    luckyNumbers: [8, 17, 26],
    luckyColors: ['#8B0000', '#800080'],
    compatibleSigns: ['巨蟹座', '双鱼座', '处女座', '摩羯座']
  },
  '射手座': {
    zodiacSign: '射手座',
    element: '火',
    quality: '变动',
    rulingPlanet: '木星',
    luckyNumbers: [9, 18, 27],
    luckyColors: ['#4169E1', '#9370DB'],
    compatibleSigns: ['白羊座', '狮子座', '天秤座', '水瓶座']
  },
  '摩羯座': {
    zodiacSign: '摩羯座',
    element: '土',
    quality: '基本',
    rulingPlanet: '土星',
    luckyNumbers: [10, 19, 28],
    luckyColors: ['#2F4F4F', '#696969'],
    compatibleSigns: ['金牛座', '处女座', '天蝎座', '双鱼座']
  },
  '水瓶座': {
    zodiacSign: '水瓶座',
    element: '风',
    quality: '固定',
    rulingPlanet: '天王星',
    luckyNumbers: [11, 20, 29],
    luckyColors: ['#00CED1', '#87CEEB'],
    compatibleSigns: ['双子座', '天秤座', '白羊座', '射手座']
  },
  '双鱼座': {
    zodiacSign: '双鱼座',
    element: '水',
    quality: '变动',
    rulingPlanet: '海王星',
    luckyNumbers: [12, 21, 30],
    luckyColors: ['#4682B4', '#6495ED'],
    compatibleSigns: ['巨蟹座', '天蝎座', '金牛座', '摩羯座']
  }
}

/**
 * 根据出生日期计算星座
 */
export function getZodiacSign(birthday: string): string {
  const date = new Date(birthday)
  const month = date.getMonth() + 1
  const day = date.getDate()

  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return '白羊座'
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return '金牛座'
  if ((month === 5 && day >= 21) || (month === 6 && day <= 21)) return '双子座'
  if ((month === 6 && day >= 22) || (month === 7 && day <= 22)) return '巨蟹座'
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return '狮子座'
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return '处女座'
  if ((month === 9 && day >= 23) || (month === 10 && day <= 23)) return '天秤座'
  if ((month === 10 && day >= 24) || (month === 11 && day <= 22)) return '天蝎座'
  if ((month === 11 && day >= 23) || (month === 12 && day <= 21)) return '射手座'
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return '摩羯座'
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return '水瓶座'
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return '双鱼座'

  return '天秤座' // 默认值
}

/**
 * 获取星座信息
 */
export function getAstrologyInfo(zodiacSign: string): AstrologyInfo {
  return ZODIAC_INFO[zodiacSign] || ZODIAC_INFO['天秤座']
}

/**
 * 基于星座计算运势得分
 */
export function calculateAstrologyScores(
  astrologyInfo: AstrologyInfo, 
  currentDate: Date,
  seed: number
): AstrologyScores {
  const rng = new SeededRandom(seed)
  
  // 基于星座元素的基础分数
  const elementScores = getElementBaseScores(astrologyInfo.element)
  
  // 基于星座性质的调整
  const qualityAdjustment = getQualityAdjustment(astrologyInfo.quality)
  
  // 基于当前日期的周期性影响
  const dateInfluence = getDateInfluence(currentDate, astrologyInfo)
  
  const scores = {
    overall: Math.round(elementScores.overall + qualityAdjustment + dateInfluence + rng.nextInt(-10, 10)),
    love: Math.round(elementScores.love + qualityAdjustment + dateInfluence + rng.nextInt(-15, 15)),
    career: Math.round(elementScores.career + qualityAdjustment + dateInfluence + rng.nextInt(-15, 15)),
    wealth: Math.round(elementScores.wealth + qualityAdjustment + dateInfluence + rng.nextInt(-15, 15)),
    health: Math.round(elementScores.health + qualityAdjustment + dateInfluence + rng.nextInt(-15, 15))
  }

  // 确保分数在合理范围内
  Object.keys(scores).forEach(key => {
    scores[key as keyof AstrologyScores] = Math.max(20, Math.min(100, scores[key as keyof AstrologyScores]))
  })

  return scores
}

/**
 * 获取元素基础分数
 */
function getElementBaseScores(element: string): AstrologyScores {
  const elementScores: Record<string, AstrologyScores> = {
    '火': { overall: 75, love: 80, career: 85, wealth: 70, health: 75 },
    '土': { overall: 70, love: 65, career: 80, wealth: 85, health: 80 },
    '风': { overall: 80, love: 85, career: 75, wealth: 70, health: 70 },
    '水': { overall: 65, love: 90, career: 60, wealth: 75, health: 85 }
  }
  
  return elementScores[element] || elementScores['风']
}

/**
 * 获取性质调整分数
 */
function getQualityAdjustment(quality: string): number {
  const qualityAdjustments: Record<string, number> = {
    '基本': 5,   // 主动性强
    '固定': 0,   // 稳定性好
    '变动': -5   // 灵活性高但稳定性差
  }
  
  return qualityAdjustments[quality] || 0
}

/**
 * 获取日期影响
 */
function getDateInfluence(currentDate: Date, astrologyInfo: AstrologyInfo): number {
  const dayOfYear = getDayOfYear(currentDate)
  const cyclePosition = (dayOfYear % 365) / 365
  
  // 基于星座的周期性波动
  const zodiacCycle = Math.sin(cyclePosition * 2 * Math.PI) * 10
  
  // 基于月相的影响（简化）
  const moonPhase = (currentDate.getDate() % 28) / 28
  const moonInfluence = Math.sin(moonPhase * 2 * Math.PI) * 5
  
  return Math.round(zodiacCycle + moonInfluence)
}

/**
 * 获取一年中的第几天
 */
function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0)
  const diff = date.getTime() - start.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

/**
 * 生成星座幸运元素
 */
export function generateAstrologyLuckyElements(
  astrologyInfo: AstrologyInfo,
  seed: number
): {
  color: string
  numbers: number[]
  direction: string
} {
  const rng = new SeededRandom(seed)
  
  // 从星座幸运颜色中选择
  const color = rng.choose(astrologyInfo.luckyColors)
  
  // 基于星座幸运数字生成
  const baseNumbers = astrologyInfo.luckyNumbers
  const numbers = [
    rng.choose(baseNumbers),
    rng.nextInt(10, 99),
    rng.nextInt(100, 999)
  ]
  
  // 基于星座元素确定方向
  const directions = getElementDirections(astrologyInfo.element)
  const direction = rng.choose(directions)
  
  return { color, numbers, direction }
}

/**
 * 获取元素对应方向
 */
function getElementDirections(element: string): string[] {
  const elementDirections: Record<string, string[]> = {
    '火': ['南', '东南'],
    '土': ['中央', '西南', '东北'],
    '风': ['东', '西'],
    '水': ['北', '西北']
  }
  
  return elementDirections[element] || ['东', '南', '西', '北']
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
    return array[Math.floor(this.next() * array.length)]
  }
} 