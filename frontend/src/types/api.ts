// API响应基础类型
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: ApiError
}

export interface ApiError {
  code: string
  message: string
  details?: any
}

// 运势计算相关类型
export interface FortuneCalculateRequest {
  name: string
  birthday: string // YYYY-MM-DD格式
  gender: 'male' | 'female'
  language?: 'zh-CN' | 'zh-TW' | 'en-US'
}

export interface FortuneCalculateResponse {
  id: string
  calculationMeta: {
    seed: string
    date: string
    algorithm: string
  }
  request: FortuneCalculateRequest
  scores: FortuneScores
  luckyElements: LuckyElements
  advice: FortuneAdvice
  timestamp: string
}

export interface FortuneScores {
  overall: number    // 综合运势 0-100
  love: number      // 感情运势 0-100
  career: number    // 事业运势 0-100
  wealth: number    // 财运 0-100
  health: number    // 健康运势 0-100
}

export interface LuckyElements {
  color: string       // 幸运颜色 (hex)
  numbers: number[]   // 幸运数字
  direction: string   // 幸运方位
}

export interface FortuneAdvice {
  overall: string
  love: string
  career: string
  wealth: string
  health: string
}

// 商品推荐相关类型
export interface ProductRecommendResponse {
  fortuneId: string
  products: Product[]
  total: number
  timestamp: string
}

export interface Product {
  id: string
  name: string
  category: string
  price: number
  originalPrice: number
  currency: string
  images: ProductImages
  description: string
  tags: string[]
  seller: ProductSeller
  stock: number
  sales: number
  fortuneAspects: string[]
  matchScore: number
  recommendReason: string
}

export interface ProductImages {
  thumbnail: string
  medium: string
  large: string
}

export interface ProductSeller {
  name: string
  rating: number
  location: string
}

export interface ProductRecommendation {
  id: string
  name: string
  category: string
  price: number
  originalPrice?: number
  currency: string
  images: ProductImages
  description: string
  tags: string[]
  seller: ProductSeller
  stock: number
  sales: number
  fortuneAspects: string[]
  matchScore: number
  recommendReason?: string
  // 前端使用的计算属性
  image?: string
  discount?: number
  reason?: string
  link?: string
  categoryKey?: string
}

// 国际化相关类型
export interface I18nTranslationsResponse {
  language: string
  translations: TranslationData
  lastUpdated: string
}

export interface TranslationData {
  common: Record<string, string>
  fortune: Record<string, string>
  products: Record<string, string>
  [key: string]: Record<string, string>
}

// 历史记录相关类型
export interface FortuneHistoryResponse {
  userId: string
  history: HistoryRecord[]
  pagination: PaginationInfo
  statistics: HistoryStatistics
}

export interface HistoryRecord {
  id: string
  userId: string
  fortuneId: string
  queryDate: string
  name: string
  birthday: string
  gender: string
  fortune?: FortuneCalculateResponse
}

export interface PaginationInfo {
  page: number
  limit: number
  total: number
  pages: number
}

export interface HistoryStatistics {
  totalQueries: number
  averageScore: number
}

// 管理员配置相关类型
export interface AdminConfigReloadRequest {
  configPath?: string
}

export interface AdminConfigReloadResponse {
  success: boolean
  reloadTime: string
  configPath: string
  productsLoaded: number
  validation: ValidationResult
}

export interface ValidationResult {
  passed: boolean
  errors: string[]
  warnings: string[]
}

// 通用类型
export type Language = 'zh-CN' | 'zh-TW' | 'en-US'
export type Gender = 'male' | 'female'
export type FortuneAspect = 'overall' | 'love' | 'career' | 'wealth' | 'health' 