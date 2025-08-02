import { defineStore } from 'pinia'
import { ref, computed, readonly } from 'vue'
import type { AppState, Language } from './types'
import { i18nUtils } from '@/i18n'
import { apiUtils } from '@/api'

export const useAppStore = defineStore('app', () => {
  // 状态
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const networkStatus = ref<'online' | 'offline'>('online')
  const currentLanguage = ref<Language>('zh-CN')
  
  // 计算属性
  const apiMode = computed(() => apiUtils.isMockMode() ? 'mock' : 'production')
  const version = computed(() => import.meta.env.VITE_APP_VERSION || '1.0.0')
  const isOnline = computed(() => networkStatus.value === 'online')
  const isInitialized = computed(() => initialized.value)

  // 方法
  async function initialize() {
    if (initialized.value) return

    try {
      loading.value = true
      error.value = null

      console.log('🚀 初始化应用...')

      // 1. 检查网络状态
      updateNetworkStatus()

      // 2. 初始化语言设置
      await i18nUtils.initializeLanguage()
      currentLanguage.value = i18nUtils.getCurrentLanguage()

      // 3. 检查API连接
      const { apiTestUtils } = await import('@/api')
      const connected = await apiTestUtils.checkAPIConnection()
      
      if (!connected) {
        throw new Error('API连接失败')
      }

      // 4. 预加载关键数据
      console.log('🔄 预加载翻译数据...')
      await i18nUtils.preloadAllLanguages()

      initialized.value = true
      console.log('✅ 应用初始化完成')

    } catch (err) {
      const message = err instanceof Error ? err.message : '应用初始化失败'
      error.value = message
      console.error('❌ 应用初始化失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function switchLanguage(language: Language) {
    try {
      loading.value = true
      await i18nUtils.switchLanguage(language)
      currentLanguage.value = language
    } catch (err) {
      const message = err instanceof Error ? err.message : '语言切换失败'
      error.value = message
      throw err
    } finally {
      loading.value = false
    }
  }

  function setLoading(isLoading: boolean) {
    loading.value = isLoading
  }

  function setError(errorMessage: string | null) {
    error.value = errorMessage
  }

  function clearError() {
    error.value = null
  }

  function updateNetworkStatus() {
    networkStatus.value = navigator.onLine ? 'online' : 'offline'
  }

  // 监听网络状态变化
  function setupNetworkListeners() {
    window.addEventListener('online', () => {
      networkStatus.value = 'online'
      console.log('🌐 网络已连接')
    })

    window.addEventListener('offline', () => {
      networkStatus.value = 'offline'
      console.log('📴 网络已断开')
    })
  }

  // 获取应用状态信息
  function getAppInfo() {
    const { apiTestUtils } = require('@/api')
    return {
      initialized: initialized.value,
      loading: loading.value,
      error: error.value,
      networkStatus: networkStatus.value,
      currentLanguage: currentLanguage.value,
      ...apiTestUtils.getAPIStatus()
    }
  }

  // 重置应用状态
  function reset() {
    initialized.value = false
    loading.value = false
    error.value = null
    networkStatus.value = 'online'
    currentLanguage.value = 'zh-CN'
  }

  return {
    // 状态
    initialized: readonly(initialized),
    loading: readonly(loading),
    error: readonly(error),
    networkStatus: readonly(networkStatus),
    currentLanguage: readonly(currentLanguage),
    
    // 计算属性
    apiMode,
    version,
    isOnline,
    isInitialized,
    
    // 方法
    initialize,
    switchLanguage,
    setLoading,
    setError,
    clearError,
    updateNetworkStatus,
    setupNetworkListeners,
    getAppInfo,
    reset
  }
}) 