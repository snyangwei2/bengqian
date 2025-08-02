import { request } from './http'
import type { I18nTranslationsResponse, Language } from '@/types/api'

// 国际化API服务
export const i18nApi = {
  /**
   * 获取指定语言的翻译数据
   * @param language 语言代码
   * @returns 翻译数据
   */
  getTranslations(language: Language): Promise<I18nTranslationsResponse> {
    return request.get<I18nTranslationsResponse>(`/api/i18n/translations/${language}`)
  },

  /**
   * 批量获取多种语言的翻译数据
   * @param languages 语言代码数组
   * @returns 多语言翻译数据
   */
  async getMultipleTranslations(languages: Language[]): Promise<Record<Language, I18nTranslationsResponse>> {
    const results: Record<string, I18nTranslationsResponse> = {}
    
    await Promise.all(
      languages.map(async (lang) => {
        try {
          results[lang] = await this.getTranslations(lang)
        } catch (error) {
          console.error(`获取${lang}翻译数据失败:`, error)
          throw error
        }
      })
    )
    
    return results as Record<Language, I18nTranslationsResponse>
  }
}

// 国际化示例函数 (用于测试)
export const i18nExamples = {
  /**
   * 测试获取中文简体翻译
   */
  async testChineseSimplified() {
    try {
      const result = await i18nApi.getTranslations('zh-CN')
      console.log('中文简体翻译数据:', result)
      return result
    } catch (error) {
      console.error('获取中文简体翻译失败:', error)
      throw error
    }
  },

  /**
   * 测试获取中文繁体翻译
   */
  async testChineseTraditional() {
    try {
      const result = await i18nApi.getTranslations('zh-TW')
      console.log('中文繁體翻譯數據:', result)
      return result
    } catch (error) {
      console.error('獲取中文繁體翻譯失敗:', error)
      throw error
    }
  },

  /**
   * 测试获取英文翻译
   */
  async testEnglish() {
    try {
      const result = await i18nApi.getTranslations('en')
      console.log('English translation data:', result)
      return result
    } catch (error) {
      console.error('Failed to get English translations:', error)
      throw error
    }
  },

  /**
   * 测试批量获取所有语言翻译
   */
  async testAllLanguages() {
    try {
      const languages: Language[] = ['zh-CN', 'zh-TW', 'en']
      const results = await i18nApi.getMultipleTranslations(languages)
      
      console.log('所有语言翻译数据:', {
        'zh-CN': !!results['zh-CN'],
        'zh-TW': !!results['zh-TW'],
        'en': !!results['en']
      })
      
      return results
    } catch (error) {
      console.error('批量获取翻译数据失败:', error)
      throw error
    }
  }
}

// 语言检测和切换工具
export const languageUtils = {
  /**
   * 检测浏览器语言
   */
  detectBrowserLanguage(): Language {
    const browserLang = navigator.language || 'zh-CN'
    
    if (browserLang.startsWith('zh')) {
      // 检测是简体还是繁体
      if (browserLang.includes('TW') || browserLang.includes('HK') || browserLang.includes('MO')) {
        return 'zh-TW'
      }
      return 'zh-CN'
    }
    
    if (browserLang.startsWith('en')) {
      return 'en'
    }
    
    // 默认返回中文简体
    return 'zh-CN'
  },

  /**
   * 验证语言代码是否支持
   */
  isLanguageSupported(language: string): language is Language {
    const supportedLanguages: Language[] = ['zh-CN', 'zh-TW', 'en-US']
    return supportedLanguages.includes(language as Language)
  },

  /**
   * 获取语言显示名称
   */
  getLanguageDisplayName(language: Language): string {
    const displayNames: Record<Language, string> = {
      'zh-CN': '简体中文',
      'zh-TW': '繁體中文',
      'en-US': 'English'
    }
    return displayNames[language]
  },

  /**
   * 获取所有支持的语言列表
   */
  getSupportedLanguages(): Array<{ code: Language; name: string }> {
    const languages: Language[] = ['zh-CN', 'zh-TW', 'en-US']
    return languages.map(code => ({
      code,
      name: this.getLanguageDisplayName(code)
    }))
  }
} 