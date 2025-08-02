import { defineStore } from 'pinia'
import { ref, computed, readonly } from 'vue'
import type { 
  FortuneState, 
  FortuneFormData,
  FortuneCalculateResponse,
  ProductRecommendResponse,
  FortuneCalculateRequest
} from './types'
import { fortuneApi, productsApi } from '@/api'

export const useFortuneStore = defineStore('fortune', () => {
  // 状态
  const currentFortune = ref<FortuneCalculateResponse | null>(null)
  const currentRecommendations = ref<ProductRecommendResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const history = ref<FortuneCalculateResponse[]>([])
  
  // 表单数据
  const formData = ref<FortuneFormData>({
    name: '',
    birthday: '',
    gender: null,
    language: 'zh-CN'
  })

  // 计算属性
  const hasCurrentFortune = computed(() => !!currentFortune.value)
  const hasRecommendations = computed(() => !!currentRecommendations.value)
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => !!error.value)
  const historyCount = computed(() => history.value.length)
  
  const currentScores = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.scores
  })

  const currentLuckyElements = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.luckyElements
  })

  const currentAdvice = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.advice
  })

  // 方法
  async function calculateFortune(params: FortuneCalculateRequest) {
    try {
      loading.value = true
      error.value = null

      console.log('🔮 开始计算运势...', params)

      // 调用运势计算API
      const result = await fortuneApi.calculate(params)
      
      // 保存结果
      currentFortune.value = result
      
      // 添加到历史记录
      addToHistory(result)
      
      console.log('✅ 运势计算完成:', result.id)
      
      return result

    } catch (err) {
      const message = err instanceof Error ? err.message : '运势计算失败'
      error.value = message
      console.error('❌ 运势计算失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function getRecommendations(fortuneId?: string) {
    try {
      const targetFortuneId = fortuneId || currentFortune.value?.id
      
      if (!targetFortuneId) {
        throw new Error('运势ID不存在，请先计算运势')
      }

      loading.value = true
      error.value = null

      console.log('🛍️ 获取商品推荐...', targetFortuneId)

      // 调用商品推荐API
      const result = await productsApi.getRecommendations(targetFortuneId)
      
      // 保存结果
      currentRecommendations.value = result
      
      console.log('✅ 商品推荐获取完成:', result.total)
      
      return result

    } catch (err) {
      const message = err instanceof Error ? err.message : '获取商品推荐失败'
      error.value = message
      console.error('❌ 获取商品推荐失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function calculateFortuneAndRecommend(params: FortuneCalculateRequest) {
    try {
      // 1. 计算运势
      const fortuneResult = await calculateFortune(params)
      
      // 2. 获取商品推荐
      const recommendResult = await getRecommendations(fortuneResult.id)
      
      return {
        fortune: fortuneResult,
        recommendations: recommendResult
      }

    } catch (err) {
      console.error('❌ 完整运势流程失败:', err)
      throw err
    }
  }

  function updateFormData(data: Partial<FortuneFormData>) {
    formData.value = { ...formData.value, ...data }
  }

  function resetFormData() {
    formData.value = {
      name: '',
      birthday: '',
      gender: null,
      language: 'zh-CN'
    }
  }

  function addToHistory(fortune: FortuneCalculateResponse) {
    // 避免重复添加
    const exists = history.value.some(item => item.id === fortune.id)
    if (!exists) {
      history.value.unshift(fortune)
      
      // 限制历史记录数量 (最多50条)
      if (history.value.length > 50) {
        history.value = history.value.slice(0, 50)
      }
      
      // 保存到本地存储
      saveHistoryToStorage()
    }
  }

  function removeFromHistory(fortuneId: string) {
    const index = history.value.findIndex(item => item.id === fortuneId)
    if (index > -1) {
      history.value.splice(index, 1)
      saveHistoryToStorage()
    }
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem('fortune-history')
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem('fortune-history', JSON.stringify(history.value))
    } catch (err) {
      console.warn('保存历史记录到本地存储失败:', err)
    }
  }

  function loadHistoryFromStorage() {
    try {
      const saved = localStorage.getItem('fortune-history')
      if (saved) {
        history.value = JSON.parse(saved)
      }
    } catch (err) {
      console.warn('从本地存储加载历史记录失败:', err)
    }
  }

  function setCurrentFortune(fortune: FortuneCalculateResponse | null) {
    currentFortune.value = fortune
  }

  function setCurrentRecommendations(recommendations: ProductRecommendResponse | null) {
    currentRecommendations.value = recommendations
  }

  function setError(errorMessage: string | null) {
    error.value = errorMessage
  }

  function clearError() {
    error.value = null
  }

  function clearCurrentData() {
    currentFortune.value = null
    currentRecommendations.value = null
    error.value = null
  }

  function reset() {
    currentFortune.value = null
    currentRecommendations.value = null
    loading.value = false
    error.value = null
    history.value = []
    resetFormData()
  }

  // 初始化时加载历史记录
  loadHistoryFromStorage()

  return {
    // 状态
    currentFortune: readonly(currentFortune),
    currentRecommendations: readonly(currentRecommendations),
    loading: readonly(loading),
    error: readonly(error),
    history: readonly(history),
    formData,
    
    // 计算属性
    hasCurrentFortune,
    hasRecommendations,
    isLoading,
    hasError,
    historyCount,
    currentScores,
    currentLuckyElements,
    currentAdvice,
    
    // 方法
    calculateFortune,
    getRecommendations,
    calculateFortuneAndRecommend,
    updateFormData,
    resetFormData,
    addToHistory,
    removeFromHistory,
    clearHistory,
    loadHistoryFromStorage,
    saveHistoryToStorage,
    setCurrentFortune,
    setCurrentRecommendations,
    setError,
    clearError,
    clearCurrentData,
    reset
  }
}) 