/**
 * 生辰八字分析算法
 * 基于传统命理学理论，结合现代算法实现
 */

export interface BaziInfo {
  year: string    // 年柱
  month: string   // 月柱
  day: string     // 日柱
  hour: string    // 时柱
  elements: {
    year: string
    month: string
    day: string
    hour: string
  }
  wuxing: {
    jin: number   // 金
    mu: number    // 木
    shui: number  // 水
    huo: number   // 火
    tu: number    // 土
  }
  strength: number  // 八字强弱
  favorableElements: string[]  // 喜用神
}

export interface BaziScores {
  overall: number
  love: number
  career: number
  wealth: number
  health: number
}

// 天干地支对照表
const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

// 五行对照表
const WUXING_MAP: Record<string, string> = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
  '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
  '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土',
  '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金',
  '戌': '土', '亥': '水'
}

// 五行相生相克关系
const WUXING_RELATIONS = {
  sheng: { // 相生
    '木': '火',
    '火': '土',
    '土': '金',
    '金': '水',
    '水': '木'
  },
  ke: { // 相克
    '木': '土',
    '火': '金',
    '土': '水',
    '金': '木',
    '水': '火'
  }
}

/**
 * 计算生辰八字
 */
export function calculateBazi(birthday: string, birthtime: string = '12:00'): BaziInfo {
  const birthDate = new Date(`${birthday}T${birthtime}:00`)
  const year = birthDate.getFullYear()
  const month = birthDate.getMonth() + 1
  const day = birthDate.getDate()
  const hour = birthDate.getHours()

  // 计算年柱
  const yearGanZhi = getYearGanZhi(year)
  
  // 计算月柱
  const monthGanZhi = getMonthGanZhi(year, month)
  
  // 计算日柱
  const dayGanZhi = getDayGanZhi(year, month, day)
  
  // 计算时柱
  const hourGanZhi = getHourGanZhi(dayGanZhi.charAt(0), hour)

  // 统计五行
  const wuxing = countWuxing([yearGanZhi, monthGanZhi, dayGanZhi, hourGanZhi])
  
  // 计算八字强弱
  const strength = calculateBaziStrength(dayGanZhi.charAt(0), wuxing)
  
  // 确定喜用神
  const favorableElements = getFavorableElements(dayGanZhi.charAt(0), wuxing, strength)

  return {
    year: yearGanZhi,
    month: monthGanZhi,
    day: dayGanZhi,
    hour: hourGanZhi,
    elements: {
      year: WUXING_MAP[yearGanZhi.charAt(0)] + WUXING_MAP[yearGanZhi.charAt(1)],
      month: WUXING_MAP[monthGanZhi.charAt(0)] + WUXING_MAP[monthGanZhi.charAt(1)],
      day: WUXING_MAP[dayGanZhi.charAt(0)] + WUXING_MAP[dayGanZhi.charAt(1)],
      hour: WUXING_MAP[hourGanZhi.charAt(0)] + WUXING_MAP[hourGanZhi.charAt(1)]
    },
    wuxing,
    strength,
    favorableElements
  }
}

/**
 * 基于八字计算运势得分
 */
export function calculateBaziScores(baziInfo: BaziInfo, seed: number): BaziScores {
  const rng = new SeededRandom(seed)
  
  // 基础分数（基于八字强弱）
  const baseScore = Math.max(30, Math.min(90, 50 + baziInfo.strength))
  
  // 五行平衡度影响
  const balanceScore = calculateWuxingBalance(baziInfo.wuxing)
  
  // 喜用神影响
  const favorableBonus = baziInfo.favorableElements.length * 5
  
  const scores = {
    overall: Math.round(baseScore + balanceScore + favorableBonus + rng.nextInt(-10, 10)),
    love: Math.round(baseScore + getElementInfluence('love', baziInfo) + rng.nextInt(-15, 15)),
    career: Math.round(baseScore + getElementInfluence('career', baziInfo) + rng.nextInt(-15, 15)),
    wealth: Math.round(baseScore + getElementInfluence('wealth', baziInfo) + rng.nextInt(-15, 15)),
    health: Math.round(baseScore + getElementInfluence('health', baziInfo) + rng.nextInt(-15, 15))
  }

  // 确保分数在合理范围内
  Object.keys(scores).forEach(key => {
    scores[key as keyof BaziScores] = Math.max(20, Math.min(100, scores[key as keyof BaziScores]))
  })

  return scores
}

/**
 * 获取年柱干支
 */
function getYearGanZhi(year: number): string {
  // 以1984年为甲子年基准
  const baseYear = 1984
  const offset = (year - baseYear) % 60
  const ganIndex = offset % 10
  const zhiIndex = offset % 12
  
  return TIANGAN[ganIndex] + DIZHI[zhiIndex]
}

/**
 * 获取月柱干支
 */
function getMonthGanZhi(year: number, month: number): string {
  const yearGan = getYearGanZhi(year).charAt(0)
  const yearGanIndex = TIANGAN.indexOf(yearGan)
  
  // 月干计算公式
  const monthGanIndex = (yearGanIndex * 2 + month + 1) % 10
  const monthZhiIndex = (month + 1) % 12
  
  return TIANGAN[monthGanIndex] + DIZHI[monthZhiIndex]
}

/**
 * 获取日柱干支
 */
function getDayGanZhi(year: number, month: number, day: number): string {
  // 简化的日柱计算（实际应该考虑更复杂的历法）
  const date = new Date(year, month - 1, day)
  const dayOffset = Math.floor(date.getTime() / (1000 * 60 * 60 * 24)) % 60
  
  const ganIndex = dayOffset % 10
  const zhiIndex = dayOffset % 12
  
  return TIANGAN[ganIndex] + DIZHI[zhiIndex]
}

/**
 * 获取时柱干支
 */
function getHourGanZhi(dayGan: string, hour: number): string {
  const dayGanIndex = TIANGAN.indexOf(dayGan)
  
  // 时辰对应地支
  const hourZhiIndex = Math.floor((hour + 1) / 2) % 12
  
  // 时干计算
  const hourGanIndex = (dayGanIndex * 2 + hourZhiIndex) % 10
  
  return TIANGAN[hourGanIndex] + DIZHI[hourZhiIndex]
}

/**
 * 统计五行数量
 */
function countWuxing(ganzhiList: string[]): BaziInfo['wuxing'] {
  const count = { jin: 0, mu: 0, shui: 0, huo: 0, tu: 0 }
  
  ganzhiList.forEach(ganzhi => {
    for (let char of ganzhi) {
      const element = WUXING_MAP[char]
      switch (element) {
        case '金': count.jin++; break
        case '木': count.mu++; break
        case '水': count.shui++; break
        case '火': count.huo++; break
        case '土': count.tu++; break
      }
    }
  })
  
  return count
}

/**
 * 计算八字强弱
 */
function calculateBaziStrength(dayGan: string, wuxing: BaziInfo['wuxing']): number {
  const dayElement = WUXING_MAP[dayGan]
  let strength = 0
  
  // 同类五行增强
  switch (dayElement) {
    case '金': strength += wuxing.jin * 10; break
    case '木': strength += wuxing.mu * 10; break
    case '水': strength += wuxing.shui * 10; break
    case '火': strength += wuxing.huo * 10; break
    case '土': strength += wuxing.tu * 10; break
  }
  
  // 生我者增强
  const shengElement = Object.keys(WUXING_RELATIONS.sheng).find(
    key => WUXING_RELATIONS.sheng[key as keyof typeof WUXING_RELATIONS.sheng] === dayElement
  )
  if (shengElement) {
    switch (shengElement) {
      case '金': strength += wuxing.jin * 5; break
      case '木': strength += wuxing.mu * 5; break
      case '水': strength += wuxing.shui * 5; break
      case '火': strength += wuxing.huo * 5; break
      case '土': strength += wuxing.tu * 5; break
    }
  }
  
  return Math.max(-50, Math.min(50, strength - 40)) // 标准化到-50到50之间
}

/**
 * 计算五行平衡度
 */
function calculateWuxingBalance(wuxing: BaziInfo['wuxing']): number {
  const total = Object.values(wuxing).reduce((sum, count) => sum + count, 0)
  const average = total / 5
  
  // 计算方差
  const variance = Object.values(wuxing).reduce((sum, count) => {
    return sum + Math.pow(count - average, 2)
  }, 0) / 5
  
  // 平衡度越高，得分越高
  return Math.max(0, 20 - variance * 5)
}

/**
 * 获取喜用神
 */
function getFavorableElements(dayGan: string, wuxing: BaziInfo['wuxing'], strength: number): string[] {
  const dayElement = WUXING_MAP[dayGan]
  const favorable: string[] = []
  
  if (strength > 0) {
    // 身强，需要泄耗
    const keElement = WUXING_RELATIONS.ke[dayElement as keyof typeof WUXING_RELATIONS.ke]
    if (keElement) favorable.push(keElement)
    
    const xieElement = WUXING_RELATIONS.sheng[dayElement as keyof typeof WUXING_RELATIONS.sheng]
    if (xieElement) favorable.push(xieElement)
  } else {
    // 身弱，需要扶助
    favorable.push(dayElement)
    
    const shengElement = Object.keys(WUXING_RELATIONS.sheng).find(
      key => WUXING_RELATIONS.sheng[key as keyof typeof WUXING_RELATIONS.sheng] === dayElement
    )
    if (shengElement) favorable.push(shengElement)
  }
  
  return [...new Set(favorable)] // 去重
}

/**
 * 获取五行对特定方面的影响
 */
function getElementInfluence(aspect: string, baziInfo: BaziInfo): number {
  const influences: Record<string, Record<string, number>> = {
    love: { '火': 10, '水': 8, '木': 5, '土': 3, '金': 0 },
    career: { '金': 10, '土': 8, '火': 5, '木': 3, '水': 0 },
    wealth: { '土': 10, '金': 8, '水': 5, '火': 3, '木': 0 },
    health: { '木': 10, '水': 8, '土': 5, '金': 3, '火': 0 }
  }
  
  let totalInfluence = 0
  const aspectInfluences = influences[aspect] || {}
  
  Object.entries(baziInfo.wuxing).forEach(([element, count]) => {
    const elementName = { jin: '金', mu: '木', shui: '水', huo: '火', tu: '土' }[element as keyof typeof baziInfo.wuxing]
    if (elementName && aspectInfluences[elementName]) {
      totalInfluence += aspectInfluences[elementName] * count
    }
  })
  
  return Math.min(15, totalInfluence)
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
} 