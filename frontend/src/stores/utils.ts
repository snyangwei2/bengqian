import type { 
  PersistConfig, 
  StoreEvent, 
  StoreEventBus,
  StorePerformance 
} from './types'

// ===== 数据持久化工具 =====
export class StorePersistence {
  static serialize(value: any, config?: PersistConfig): string {
    if (config?.serialize) {
      return config.serialize(value)
    }
    return JSON.stringify(value)
  }

  static deserialize(value: string, config?: PersistConfig): any {
    if (config?.deserialize) {
      return config.deserialize(value)
    }
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  static save(key: string, value: any, config?: PersistConfig): void {
    try {
      const serialized = this.serialize(value, config)
      const storage = this.getStorage(config?.storage || 'localStorage')
      
      if (config?.expire) {
        const expireData = {
          value: serialized,
          expire: Date.now() + config.expire
        }
        storage.setItem(key, JSON.stringify(expireData))
      } else {
        storage.setItem(key, serialized)
      }
    } catch (error) {
      console.warn(`保存数据失败 [${key}]:`, error)
    }
  }

  static load(key: string, config?: PersistConfig): any {
    try {
      const storage = this.getStorage(config?.storage || 'localStorage')
      const saved = storage.getItem(key)
      
      if (!saved) return null

      if (config?.expire) {
        const expireData = JSON.parse(saved)
        if (Date.now() > expireData.expire) {
          storage.removeItem(key)
          return null
        }
        return this.deserialize(expireData.value, config)
      }
      
      return this.deserialize(saved, config)
    } catch (error) {
      console.warn(`加载数据失败 [${key}]:`, error)
      return null
    }
  }

  static remove(key: string, storage: 'localStorage' | 'sessionStorage' = 'localStorage'): void {
    try {
      this.getStorage(storage).removeItem(key)
    } catch (error) {
      console.warn(`删除数据失败 [${key}]:`, error)
    }
  }

  static clear(storage: 'localStorage' | 'sessionStorage' = 'localStorage'): void {
    try {
      this.getStorage(storage).clear()
    } catch (error) {
      console.warn('清空存储失败:', error)
    }
  }

  private static getStorage(type: 'localStorage' | 'sessionStorage' | 'indexedDB' = 'localStorage') {
    switch (type) {
      case 'sessionStorage':
        return sessionStorage
      case 'localStorage':
      default:
        return localStorage
    }
  }
}

// ===== 事件总线 =====
export class StoreEventBusImpl implements StoreEventBus {
  private listeners: Map<string, Array<(event: StoreEvent) => void>> = new Map()

  emit(event: StoreEvent): void {
    const listeners = this.listeners.get(event.type) || []
    listeners.forEach(callback => {
      try {
        callback(event)
      } catch (error) {
        console.error(`事件处理器错误 [${event.type}]:`, error)
      }
    })
  }

  on(type: string, callback: (event: StoreEvent) => void): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, [])
    }
    this.listeners.get(type)!.push(callback)

    // 返回取消监听的函数
    return () => this.off(type, callback)
  }

  off(type: string, callback?: (event: StoreEvent) => void): void {
    if (!callback) {
      this.listeners.delete(type)
      return
    }

    const listeners = this.listeners.get(type)
    if (listeners) {
      const index = listeners.indexOf(callback)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }

  once(type: string, callback: (event: StoreEvent) => void): void {
    const onceCallback = (event: StoreEvent) => {
      callback(event)
      this.off(type, onceCallback)
    }
    this.on(type, onceCallback)
  }
}

// 全局事件总线实例
export const storeEventBus = new StoreEventBusImpl()

// ===== 性能监控 =====
export class StorePerformanceMonitor {
  private static instance: StorePerformanceMonitor
  private performance: StorePerformance = {
    actionDuration: {},
    stateSize: {},
    cacheHitRate: {},
    errorRate: {}
  }

  static getInstance(): StorePerformanceMonitor {
    if (!this.instance) {
      this.instance = new StorePerformanceMonitor()
    }
    return this.instance
  }

  startAction(storeName: string, actionName: string): () => void {
    const startTime = performance.now()
    const key = `${storeName}.${actionName}`
    
    return () => {
      const duration = performance.now() - startTime
      if (!this.performance.actionDuration[key]) {
        this.performance.actionDuration[key] = []
      }
      this.performance.actionDuration[key].push(duration)
      
      // 只保留最近100次记录
      if (this.performance.actionDuration[key].length > 100) {
        this.performance.actionDuration[key] = this.performance.actionDuration[key].slice(-100)
      }
    }
  }

  recordStateSize(storeName: string, size: number): void {
    this.performance.stateSize[storeName] = size
  }

  recordCacheHit(cacheKey: string, hit: boolean): void {
    if (!this.performance.cacheHitRate[cacheKey]) {
      this.performance.cacheHitRate[cacheKey] = 0
    }
    
    // 简单的移动平均
    const current = this.performance.cacheHitRate[cacheKey]
    this.performance.cacheHitRate[cacheKey] = (current * 0.9) + (hit ? 0.1 : 0)
  }

  recordError(storeName: string, actionName: string): void {
    const key = `${storeName}.${actionName}`
    if (!this.performance.errorRate[key]) {
      this.performance.errorRate[key] = 0
    }
    this.performance.errorRate[key]++
  }

  getPerformanceReport(): StorePerformance & {
    summary: {
      avgActionDuration: Record<string, number>
      totalStateSize: number
      avgCacheHitRate: number
      totalErrors: number
    }
  } {
    const avgActionDuration: Record<string, number> = {}
    Object.entries(this.performance.actionDuration).forEach(([key, durations]) => {
      avgActionDuration[key] = durations.reduce((sum, d) => sum + d, 0) / durations.length
    })

    const totalStateSize = Object.values(this.performance.stateSize)
      .reduce((sum, size) => sum + size, 0)

    const cacheHitRates = Object.values(this.performance.cacheHitRate)
    const avgCacheHitRate = cacheHitRates.length > 0 
      ? cacheHitRates.reduce((sum, rate) => sum + rate, 0) / cacheHitRates.length 
      : 0

    const totalErrors = Object.values(this.performance.errorRate)
      .reduce((sum, count) => sum + count, 0)

    return {
      ...this.performance,
      summary: {
        avgActionDuration,
        totalStateSize,
        avgCacheHitRate,
        totalErrors
      }
    }
  }

  reset(): void {
    this.performance = {
      actionDuration: {},
      stateSize: {},
      cacheHitRate: {},
      errorRate: {}
    }
  }
}

// ===== Store装饰器和工具函数 =====
export function withPersistence<T>(
  store: T,
  config: PersistConfig
): T & { $persist: () => void; $hydrate: () => void } {
  const persistedStore = store as any

  persistedStore.$persist = () => {
    StorePersistence.save(config.key, persistedStore.$state, config)
  }

  persistedStore.$hydrate = () => {
    const saved = StorePersistence.load(config.key, config)
    if (saved) {
      persistedStore.$patch(saved)
    }
  }

  return persistedStore
}

export function withPerformanceMonitoring<T>(
  store: T,
  storeName: string
): T {
  const monitor = StorePerformanceMonitor.getInstance()
  const monitoredStore = store as any

  // 包装所有action方法
  Object.keys(monitoredStore).forEach(key => {
    if (typeof monitoredStore[key] === 'function' && !key.startsWith('$')) {
      const originalMethod = monitoredStore[key]
      monitoredStore[key] = function (...args: any[]) {
        const endTimer = monitor.startAction(storeName, key)
        try {
          const result = originalMethod.apply(this, args)
          
          // 如果是Promise，等待完成
          if (result && typeof result.then === 'function') {
            return result
              .then((res: any) => {
                endTimer()
                return res
              })
              .catch((error: any) => {
                endTimer()
                monitor.recordError(storeName, key)
                throw error
              })
          }
          
          endTimer()
          return result
        } catch (error) {
          endTimer()
          monitor.recordError(storeName, key)
          throw error
        }
      }
    }
  })

  return monitoredStore
}

// ===== 缓存工具 =====
export class StoreCache<T> {
  private cache = new Map<string, { value: T; timestamp: number; ttl: number; hits: number }>()
  private maxSize: number
  private defaultTTL: number

  constructor(maxSize: number = 100, defaultTTL: number = 300000) {
    this.maxSize = maxSize
    this.defaultTTL = defaultTTL
  }

  set(key: string, value: T, ttl?: number): void {
    // 清理过期项
    this.cleanup()

    // 如果超出大小限制，删除最旧的项
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey)
      }
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL,
      hits: 0
    })
  }

  get(key: string): T | null {
    const item = this.cache.get(key)
    if (!item) {
      StorePerformanceMonitor.getInstance().recordCacheHit(key, false)
      return null
    }

    // 检查是否过期
    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key)
      StorePerformanceMonitor.getInstance().recordCacheHit(key, false)
      return null
    }

    // 更新命中次数
    item.hits++
    StorePerformanceMonitor.getInstance().recordCacheHit(key, true)
    return item.value
  }

  has(key: string): boolean {
    return this.get(key) !== null
  }

  delete(key: string): boolean {
    return this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
  }

  size(): number {
    return this.cache.size
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        this.cache.delete(key)
      }
    }
  }

  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      items: Array.from(this.cache.entries()).map(([key, item]) => ({
        key,
        age: Date.now() - item.timestamp,
        ttl: item.ttl,
        hits: item.hits
      }))
    }
  }
}

// ===== 状态同步工具 =====
export class StoreSync {
  private static instances = new Map<string, any>()

  static register(storeName: string, store: any): void {
    this.instances.set(storeName, store)
  }

  static sync(fromStore: string, toStore: string, field: string): void {
    const from = this.instances.get(fromStore)
    const to = this.instances.get(toStore)

    if (!from || !to) {
      console.warn(`同步失败: 找不到store ${fromStore} 或 ${toStore}`)
      return
    }

    // 监听源store的变化
    if (from.$subscribe) {
      from.$subscribe((mutation: any) => {
        if (mutation.events?.some((e: any) => e.key === field)) {
          to.$patch({ [field]: from[field] })
        }
      })
    }
  }

  static broadcast(eventType: string, payload: any): void {
    const event: StoreEvent = {
      type: eventType,
      store: 'system',
      payload,
      timestamp: Date.now()
    }
    storeEventBus.emit(event)
  }
}

// ===== 调试工具 =====
export class StoreDebugger {
  private static enabled = import.meta.env.DEV

  static log(storeName: string, action: string, payload?: any): void {
    if (!this.enabled) return
    
    console.group(`🏪 [${storeName}] ${action}`)
    if (payload !== undefined) {
      console.log('Payload:', payload)
    }
    console.log('Timestamp:', new Date().toISOString())
    console.groupEnd()
  }

  static error(storeName: string, action: string, error: any): void {
    if (!this.enabled) return
    
    console.group(`❌ [${storeName}] ${action} 失败`)
    console.error('Error:', error)
    console.log('Timestamp:', new Date().toISOString())
    console.groupEnd()
  }

  static state(storeName: string, state: any): void {
    if (!this.enabled) return
    
    console.group(`📊 [${storeName}] 状态快照`)
    console.log('State:', JSON.parse(JSON.stringify(state)))
    console.log('Timestamp:', new Date().toISOString())
    console.groupEnd()
  }
}

// ===== 导出工具函数 =====
export const storeUtils = {
  persistence: StorePersistence,
  eventBus: storeEventBus,
  performance: StorePerformanceMonitor.getInstance(),
  cache: StoreCache,
  sync: StoreSync,
  debugger: StoreDebugger,
  withPersistence,
  withPerformanceMonitoring
} 