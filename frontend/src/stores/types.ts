import type { 
  FortuneCalculateResponse,
  ProductRecommendResponse,
  Language,
  Gender,
  Product
} from '@/types/api'

// ===== 运势状态类型 =====
export interface FortuneState {
  currentFortune: FortuneCalculateResponse | null
  currentRecommendations: ProductRecommendResponse | null
  loading: boolean
  error: string | null
  history: FortuneCalculateResponse[]
  formData: FortuneFormData
  validationErrors: ValidationErrors
}

export interface FortuneFormData {
  name: string
  birthday: string
  gender: Gender | null
  language: Language
}

export interface ValidationErrors {
  name?: string
  birthday?: string
  gender?: string
}

// ===== 用户状态类型 =====
export interface UserState {
  userId: string | null
  profile: UserProfile | null
  preferences: UserPreferences
  statistics: UserStatistics
  loginTime: string | null
  isGuest: boolean
}

export interface UserProfile {
  name: string
  birthday: string
  gender: Gender
  avatar?: string
  zodiacSign?: string
  favoriteProducts: string[]
  fortuneCount: number
  createdAt?: string
  updatedAt?: string
}

export interface UserPreferences {
  language: Language
  theme: 'light' | 'dark' | 'auto'
  notifications: boolean
  saveHistory: boolean
  autoCalculate: boolean
  showAnimations: boolean
}

export interface UserStatistics {
  fortuneCount: number
  favoriteProducts: string[]
  lastFortuneDate?: string
  totalSessions: number
  averageScore?: number
  bestScore?: number
}

// ===== 应用状态类型 =====
export interface AppState {
  initialized: boolean
  loading: boolean
  error: string | null
  networkStatus: 'online' | 'offline'
  currentLanguage: Language
  theme: 'light' | 'dark' | 'auto'
  version: string
  debug: boolean
}

// ===== 商品状态类型 ===== ⭐ 新增
export interface ProductState {
  products: Product[]
  categories: ProductCategory[]
  currentProduct: Product | null
  favorites: string[]
  cart: CartItem[]
  loading: boolean
  error: string | null
  filters: ProductFilters
  pagination: PaginationState
}

export interface ProductCategory {
  id: string
  name: string
  icon?: string
  count: number
}

export interface CartItem {
  productId: string
  quantity: number
  addedAt: string
}

export interface ProductFilters {
  category?: string
  priceRange?: [number, number]
  fortuneAspects?: string[]
  minRating?: number
  inStock?: boolean
}

export interface PaginationState {
  page: number
  limit: number
  total: number
  hasMore: boolean
}

// ===== UI状态类型 ===== ⭐ 新增
export interface UIState {
  sidebarOpen: boolean
  modalStack: ModalState[]
  toasts: ToastState[]
  loading: LoadingState
  theme: ThemeState
  layout: LayoutState
  animations: AnimationState
}

export interface ModalState {
  id: string
  type: string
  props?: Record<string, any>
  persistent?: boolean
}

export interface ToastState {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title?: string
  message: string
  duration?: number
  actions?: ToastAction[]
}

export interface ToastAction {
  label: string
  action: () => void
  style?: 'primary' | 'secondary'
}

export interface LoadingState {
  global: boolean
  components: Record<string, boolean>
  requests: Record<string, boolean>
}

export interface ThemeState {
  mode: 'light' | 'dark' | 'auto'
  primaryColor: string
  accentColor: string
  customColors?: Record<string, string>
}

export interface LayoutState {
  viewport: 'mobile' | 'tablet' | 'desktop'
  orientation: 'portrait' | 'landscape'
  headerHeight: number
  footerHeight: number
  contentPadding: number
}

export interface AnimationState {
  enabled: boolean
  duration: 'fast' | 'normal' | 'slow'
  easing: string
  reducedMotion: boolean
}

// ===== 缓存状态类型 ===== ⭐ 新增
export interface CacheState {
  fortune: CacheLayer<FortuneCalculateResponse>
  products: CacheLayer<Product[]>
  translations: CacheLayer<Record<string, any>>
  user: CacheLayer<UserProfile>
  config: CacheLayer<Record<string, any>>
}

export interface CacheLayer<T> {
  data: Record<string, CacheItem<T>>
  maxSize: number
  defaultTTL: number
}

export interface CacheItem<T> {
  key: string
  value: T
  timestamp: number
  ttl: number
  hits: number
}

// ===== 通用状态类型 =====
export interface LoadingStates {
  [key: string]: boolean
}

export interface ErrorStates {
  [key: string]: string | null
}

export interface PersistConfig {
  key: string
  storage: 'localStorage' | 'sessionStorage' | 'indexedDB'
  serialize?: (value: any) => string
  deserialize?: (value: string) => any
  expire?: number
}

// ===== Store配置类型 =====
export interface StoreConfig {
  persist?: PersistConfig
  sync?: boolean
  debug?: boolean
  middleware?: StoreMiddleware[]
}

export interface StoreMiddleware {
  name: string
  before?: (action: string, state: any, payload?: any) => void
  after?: (action: string, state: any, payload?: any, result?: any) => void
  error?: (action: string, error: Error, state: any, payload?: any) => void
}

// ===== 状态管理工具类型 =====
export interface StateManager<T = any> {
  state: T
  getters: Record<string, any>
  actions: Record<string, Function>
  mutations: Record<string, Function>
  persist: (config: PersistConfig) => void
  reset: () => void
  subscribe: (callback: (mutation: any, state: T) => void) => () => void
}

// ===== 事件类型 =====
export interface StoreEvent {
  type: string
  store: string
  payload?: any
  timestamp: number
}

export interface StoreEventBus {
  emit: (event: StoreEvent) => void
  on: (type: string, callback: (event: StoreEvent) => void) => () => void
  off: (type: string, callback?: (event: StoreEvent) => void) => void
  once: (type: string, callback: (event: StoreEvent) => void) => void
}

// ===== 性能监控类型 =====
export interface StorePerformance {
  actionDuration: Record<string, number[]>
  stateSize: Record<string, number>
  cacheHitRate: Record<string, number>
  errorRate: Record<string, number>
}

// ===== 导出所有类型 =====
export type {
  // API相关
  FortuneCalculateResponse,
  ProductRecommendResponse,
  Language,
  Gender,
  Product
} 