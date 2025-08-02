import type { 
  FortuneCalculateResponse,
  ProductRecommendResponse,
  Language,
  Gender
} from '@/types/api'

// 运势状态类型
export interface FortuneState {
  currentFortune: FortuneCalculateResponse | null
  currentRecommendations: ProductRecommendResponse | null
  loading: boolean
  error: string | null
  history: FortuneCalculateResponse[]
}

// 用户状态类型
export interface UserState {
  userId: string | null
  profile: UserProfile | null
  preferences: UserPreferences
  loginTime: string | null
}

export interface UserProfile {
  name: string
  birthday: string
  gender: Gender
  avatar?: string
  favoriteProducts: string[]
  fortuneCount: number
}

export interface UserPreferences {
  language: Language
  theme: 'light' | 'dark' | 'auto'
  notifications: boolean
  saveHistory: boolean
}

// 应用状态类型
export interface AppState {
  initialized: boolean
  loading: boolean
  error: string | null
  networkStatus: 'online' | 'offline'
  apiMode: 'mock' | 'production'
  version: string
}

// 表单状态类型
export interface FortuneFormData {
  name: string
  birthday: string
  gender: Gender | null
  language: Language
}

// 通用状态类型
export interface LoadingState {
  [key: string]: boolean
}

export interface ErrorState {
  [key: string]: string | null
} 