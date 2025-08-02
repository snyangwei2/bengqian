import { i18nApi } from '@/api/i18n'
import { i18n } from '@/i18n'

/**
 * 设置调试工具
 */
export function setupDebugTools() {
  if (import.meta.env.DEV) {
    // 暴露调试函数到全局
    ;(window as any).__debug__ = {
      // 检查i18n状态
      checkI18nStatus() {
        console.log('🔍 Vue I18n 状态检查:')
        console.log('当前locale:', i18n.global.locale.value)
        console.log('fallback locale:', i18n.global.fallbackLocale.value)
        console.log('可用的messages keys:', Object.keys(i18n.global.messages.value))
        
        const currentLocale = i18n.global.locale.value
        const messages = i18n.global.messages.value[currentLocale]
        console.log(`${currentLocale} 的消息keys:`, messages ? Object.keys(messages) : 'undefined')
        
        if (messages && messages.home) {
          console.log('home 消息keys:', Object.keys(messages.home))
          console.log('home.title:', messages.home.title)
        } else {
          console.log('❌ 没有找到 home 消息')
        }
      },

      // 测试翻译API
      async testI18nAPI(language = 'zh-CN') {
        console.log('🧪 测试翻译API:', language)
        try {
          const result = await i18nApi.getTranslations(language as any)
          console.log('✅ API调用成功:', result)
          return result
        } catch (error) {
          console.error('❌ API调用失败:', error)
          throw error
        }
      },

      // 测试直接HTTP请求
      async testDirectAPI(language = 'zh-CN') {
        console.log('🧪 测试直接HTTP请求:', language)
        try {
          const response = await fetch(`http://localhost:3000/api/i18n/translations/${language}`)
          const result = await response.json()
          console.log('✅ 直接请求成功:', result)
          return result
        } catch (error) {
          console.error('❌ 直接请求失败:', error)
          throw error
        }
      },

      // 手动设置翻译数据
      async loadAndSetTranslations(language = 'zh-CN') {
        console.log('🔄 手动加载并设置翻译数据:', language)
        try {
          const result = await this.testDirectAPI(language)
          if (result.success && result.data && result.data.translations) {
            console.log('📝 设置翻译数据到 Vue I18n')
            i18n.global.setLocaleMessage(language, result.data.translations)
            console.log('✅ 翻译数据设置成功')
            this.checkI18nStatus()
          }
        } catch (error) {
          console.error('❌ 手动设置失败:', error)
        }
      }
    }

    console.log('🛠️ 调试工具已加载')
    console.log('使用 __debug__.checkI18nStatus() 检查i18n状态')
    console.log('使用 __debug__.loadAndSetTranslations() 手动加载翻译')
  }
}

// 开发环境日志工具
export function debugLog(module: string, message: string, data?: any) {
  if (import.meta.env.DEV) {
    const timestamp = new Date().toLocaleTimeString()
    console.log(`[${timestamp}] [${module}] ${message}`, data || '')
  }
}

// API调试工具
export function debugApiCall(method: string, url: string, data?: any) {
  if (import.meta.env.DEV) {
    debugLog('API', `${method} ${url}`, data)
  }
}

// Store调试工具  
export function debugStoreAction(storeName: string, action: string, payload?: any) {
  if (import.meta.env.DEV) {
    debugLog('STORE', `${storeName}.${action}`, payload)
  }
} 