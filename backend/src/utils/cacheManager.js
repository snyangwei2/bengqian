/**
 * 缓存管理器
 * 实现运势结果缓存和性能优化
 */

// 内存缓存（生产环境应使用Redis）
const cache = new Map()
const CACHE_TTL = 8 * 60 * 60 * 1000 // 8小时过期时间

/**
 * 生成缓存键
 */
function generateCacheKey(name, birthday, gender, language) {
  const today = new Date().toISOString().slice(0, 10)
  return `fortune_${name}_${birthday}_${gender}_${language}_${today}`
}

/**
 * 获取缓存的运势结果
 */
function getCachedFortune(name, birthday, gender, language) {
  const key = generateCacheKey(name, birthday, gender, language)
  const cached = cache.get(key)
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data
  }
  
  // 清理过期缓存
  if (cached) {
    cache.delete(key)
  }
  
  return null
}

/**
 * 缓存运势结果
 */
function setCachedFortune(name, birthday, gender, language, fortuneData) {
  const key = generateCacheKey(name, birthday, gender, language)
  cache.set(key, {
    data: fortuneData,
    timestamp: Date.now()
  })
  
  // 限制缓存大小，防止内存泄漏
  if (cache.size > 1000) {
    const oldestKey = cache.keys().next().value
    cache.delete(oldestKey)
  }
}

/**
 * 清理过期缓存
 */
function cleanExpiredCache() {
  const now = Date.now()
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp >= CACHE_TTL) {
      cache.delete(key)
    }
  }
}

/**
 * 获取缓存统计信息
 */
function getCacheStats() {
  const now = Date.now()
  let validCount = 0
  let expiredCount = 0
  
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp < CACHE_TTL) {
      validCount++
    } else {
      expiredCount++
    }
  }
  
  return {
    total: cache.size,
    valid: validCount,
    expired: expiredCount,
    hitRate: cache.hitCount / (cache.hitCount + cache.missCount) || 0
  }
}

/**
 * 性能监控
 */
const performanceStats = {
  totalRequests: 0,
  cacheHits: 0,
  cacheMisses: 0,
  averageResponseTime: 0,
  responseTimes: []
}

/**
 * 记录性能指标
 */
function recordPerformance(responseTime, cacheHit) {
  performanceStats.totalRequests++
  performanceStats.responseTimes.push(responseTime)
  
  if (cacheHit) {
    performanceStats.cacheHits++
  } else {
    performanceStats.cacheMisses++
  }
  
  // 保持最近100次请求的响应时间
  if (performanceStats.responseTimes.length > 100) {
    performanceStats.responseTimes.shift()
  }
  
  // 计算平均响应时间
  performanceStats.averageResponseTime = 
    performanceStats.responseTimes.reduce((sum, time) => sum + time, 0) / 
    performanceStats.responseTimes.length
}

/**
 * 获取性能统计
 */
function getPerformanceStats() {
  const cacheHitRate = performanceStats.totalRequests > 0 
    ? (performanceStats.cacheHits / performanceStats.totalRequests * 100).toFixed(2)
    : 0
    
  return {
    totalRequests: performanceStats.totalRequests,
    cacheHitRate: `${cacheHitRate}%`,
    averageResponseTime: `${performanceStats.averageResponseTime.toFixed(2)}ms`,
    cacheStats: getCacheStats()
  }
}

/**
 * 带缓存的运势计算包装器
 */
function withCache(fortuneCalculator) {
  return function(name, birthday, gender, language) {
    const startTime = Date.now()
    
    // 尝试从缓存获取
    const cached = getCachedFortune(name, birthday, gender, language)
    if (cached) {
      const responseTime = Date.now() - startTime
      recordPerformance(responseTime, true)
      return cached
    }
    
    // 计算新的运势
    const fortune = fortuneCalculator(name, birthday, gender, language)
    
    // 缓存结果
    setCachedFortune(name, birthday, gender, language, fortune)
    
    const responseTime = Date.now() - startTime
    recordPerformance(responseTime, false)
    
    return fortune
  }
}

/**
 * 预热缓存 - 预计算常见的运势组合
 */
function warmupCache(fortuneCalculator) {
  const commonNames = ['张三', '李四', '王五', '赵六', '孙七']
  const commonBirthdays = ['1990-01-01', '1985-06-15', '1992-12-25', '1988-03-20', '1995-09-10']
  const genders = ['male', 'female']
  const languages = ['zh-CN']
  
  console.log('🔥 开始预热缓存...')
  let count = 0
  
  commonNames.forEach(name => {
    commonBirthdays.forEach(birthday => {
      genders.forEach(gender => {
        languages.forEach(language => {
          try {
            fortuneCalculator(name, birthday, gender, language)
            count++
          } catch (error) {
            console.error(`预热失败: ${name}, ${birthday}, ${gender}, ${language}`, error)
          }
        })
      })
    })
  })
  
  console.log(`🔥 缓存预热完成，预计算了 ${count} 个运势结果`)
}

// 定期清理过期缓存
setInterval(cleanExpiredCache, 60 * 60 * 1000) // 每小时清理一次

module.exports = {
  getCachedFortune,
  setCachedFortune,
  cleanExpiredCache,
  getCacheStats,
  getPerformanceStats,
  withCache,
  warmupCache,
  recordPerformance
} 