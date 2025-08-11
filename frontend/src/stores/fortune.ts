import { defineStore } from 'pinia'
import { ref, computed, readonly } from 'vue'
import type { 
  FortuneState, 
  FortuneFormData,
  ValidationErrors,
  FortuneCalculateResponse,
  ProductRecommendResponse
} from './types'
import type { FortuneCalculateRequest } from '@/types/api'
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
  
  // 验证错误
  const validationErrors = ref<ValidationErrors>({})

  // 计算属性
  const hasCurrentFortune = computed(() => !!currentFortune.value)
  const hasRecommendations = computed(() => !!currentRecommendations.value)
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => !!error.value)
  const historyCount = computed(() => history.value.length)
  const hasValidationErrors = computed(() => Object.keys(validationErrors.value).length > 0)
  
  const currentScores = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.scores || null
  })

  const currentLuckyElements = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.luckyElements || null
  })

  const currentSuggestions = computed(() => {
    if (!currentFortune.value) return null
    return currentFortune.value.advice || null
  })

  const isFormValid = computed(() => {
    return formData.value.name.trim() !== '' &&
           formData.value.birthday !== '' &&
           formData.value.gender !== null &&
           !hasValidationErrors.value
  })

  // 表单验证方法
  function validateName(name: string): string | null {
    if (!name || name.trim().length === 0) {
      return '请输入姓名'
    }
    if (name.trim().length < 2) {
      return '姓名至少需要2个字符'
    }
    if (name.trim().length > 20) {
      return '姓名不能超过20个字符'
    }
    // 检查是否包含有效字符（中文、英文、空格）
    const namePattern = /^[\u4e00-\u9fa5a-zA-Z\s]+$/
    if (!namePattern.test(name.trim())) {
      return '姓名只能包含中文、英文和空格'
    }
    return null
  }

  function validateBirthday(birthday: string): string | null {
    if (!birthday) {
      return '请选择生日'
    }
    
    const date = new Date(birthday)
    const now = new Date()
    const minDate = new Date('1900-01-01')
    
    if (isNaN(date.getTime())) {
      return '请输入有效的日期格式'
    }
    if (date > now) {
      return '生日不能是未来日期'
    }
    if (date < minDate) {
      return '请输入1900年之后的日期'
    }
    return null
  }

  function validateGender(gender: string | null): string | null {
    if (!gender) {
      return '请选择性别'
    }
    if (!['male', 'female'].includes(gender)) {
      return '请选择有效的性别'
    }
    return null
  }

  function validateForm(): boolean {
    const errors: ValidationErrors = {}
    
    const nameError = validateName(formData.value.name)
    if (nameError) errors.name = nameError
    
    const birthdayError = validateBirthday(formData.value.birthday)
    if (birthdayError) errors.birthday = birthdayError
    
    const genderError = validateGender(formData.value.gender)
    if (genderError) errors.gender = genderError
    
    validationErrors.value = errors
    return Object.keys(errors).length === 0
  }

  function clearValidationErrors() {
    validationErrors.value = {}
  }

  function clearFieldError(field: keyof ValidationErrors) {
    if (validationErrors.value[field]) {
      delete validationErrors.value[field]
    }
  }

  // 方法
  async function calculateFortune(params?: FortuneCalculateRequest) {
    try {
      loading.value = true
      error.value = null

      // 使用传入的参数或表单数据
      const requestParams = params || {
        name: formData.value.name.trim(),
        birthday: formData.value.birthday,
        gender: formData.value.gender!,
        language: formData.value.language
      }

      // 验证参数
      if (!params) {
        if (!validateForm()) {
          throw new Error('表单验证失败，请检查输入信息')
        }
      }

      console.log('🔮 开始计算运势...', requestParams)

      // 调用运势计算API
      const result = await fortuneApi.calculate(requestParams)
      
      // 保存结果
      currentFortune.value = result
      
      // 添加到历史记录
      if (result && result.id) {
        addToHistory(result)
      }
      
      // 清空验证错误
      clearValidationErrors()
      
      console.log('✅ 运势计算完成:', result?.id)
      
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
      const targetFortuneId = fortuneId || currentFortune.value?.data?.fortuneId
      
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
      
      console.log('✅ 商品推荐获取完成:', result.data?.total)
      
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

  async function calculateFortuneAndRecommend(params?: FortuneCalculateRequest) {
    try {
      // 1. 计算运势
      const fortuneResult = await calculateFortune(params)
      
      // 2. 获取商品推荐
      const recommendResult = await getRecommendations(fortuneResult.data?.fortuneId)
      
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
    
    // 实时验证更新的字段
    if (data.name !== undefined) {
      const nameError = validateName(data.name)
      if (nameError) {
        validationErrors.value.name = nameError
      } else {
        clearFieldError('name')
      }
    }
    
    if (data.birthday !== undefined) {
      const birthdayError = validateBirthday(data.birthday)
      if (birthdayError) {
        validationErrors.value.birthday = birthdayError
      } else {
        clearFieldError('birthday')
      }
    }
    
    if (data.gender !== undefined) {
      const genderError = validateGender(data.gender)
      if (genderError) {
        validationErrors.value.gender = genderError
      } else {
        clearFieldError('gender')
      }
    }
  }

  function resetFormData() {
    formData.value = {
      name: '',
      birthday: '',
      gender: null,
      language: 'zh-CN'
    }
    clearValidationErrors()
  }

  function addToHistory(fortune: FortuneCalculateResponse) {
    console.log('🔍 添加历史记录，数据结构:', {
      hasId: !!fortune.id,
      id: fortune.id,
      timestamp: fortune.timestamp
    })
    
    // 避免重复添加
    const exists = history.value.some(item => item.id === fortune.id)
    
    if (!exists && fortune.id) {
      history.value.unshift(fortune)
      
      // 限制历史记录数量 (最多50条)
      if (history.value.length > 50) {
        history.value = history.value.slice(0, 50)
      }
      
      // 保存到本地存储
      saveHistoryToStorage()
      console.log('✅ 历史记录已添加，当前数量:', history.value.length)
    } else {
      console.log('⚠️ 历史记录未添加 - exists:', exists, 'fortuneId:', fortune.id)
    }
  }

  function removeFromHistory(fortuneId: string) {
    const index = history.value.findIndex(item => 
      item.data?.fortuneId === fortuneId
    )
    if (index > -1) {
      history.value.splice(index, 1)
      saveHistoryToStorage()
    }
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem('bengqian-fortune-history')
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem('bengqian-fortune-history', JSON.stringify(history.value))
    } catch (err) {
      console.warn('保存历史记录到本地存储失败:', err)
    }
  }

  function loadHistoryFromStorage() {
    try {
      const saved = localStorage.getItem('bengqian-fortune-history')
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
    clearValidationErrors()
  }

  function reset() {
    currentFortune.value = null
    currentRecommendations.value = null
    loading.value = false
    error.value = null
    history.value = []
    resetFormData()
    clearValidationErrors()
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
    validationErrors: readonly(validationErrors),
    
    // 计算属性
    hasCurrentFortune,
    hasRecommendations,
    isLoading,
    hasError,
    historyCount,
    hasValidationErrors,
    currentScores,
    currentLuckyElements,
    currentSuggestions,
    isFormValid,
    
    // 验证方法
    validateName,
    validateBirthday,
    validateGender,
    validateForm,
    clearValidationErrors,
    clearFieldError,
    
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