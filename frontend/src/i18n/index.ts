import { createI18n } from 'vue-i18n'
import { languageUtils } from '@/api/i18n'
import type { Language } from '@/types/api'

// 本地基础翻译数据 (用于初始化，后续从API加载)
const messages = {
  'zh-CN': {
    common: {
      appName: '本钱运势',
      todayFortune: '今日运势',
      calculate: '计算运势',
      name: '姓名',
      birthday: '生日',
      gender: '性别',
      male: '男',
      female: '女',
      submit: '提交',
      loading: '计算中...',
      error: '计算失败，请重试',
      retry: '重试',
      cancel: '取消',
      confirm: '确认',
      back: '返回',
      next: '下一步',
      save: '保存',
      edit: '编辑',
      delete: '删除',
      search: '搜索',
      refresh: '刷新',
      home: '首页',
      fortune: '运势',
      history: '历史',
      profile: '我的'
    },
    home: {
      title: 'bengqian.com',
      subtitle: '每日运势，精准预测',
      startButton: '开始测运势',
      learnMore: '了解更多',
      todayFortune: '今日运势',
      features: {
        accurate: '精准预测',
        daily: '每日更新',
        personalized: '个性化推荐'
      }
    },
    fortune: {
      title: '运势计算',
      calculating: '计算中...',
      calculatingDetail: '正在为您计算运势...',
      overall: '综合运势',
      love: '感情运势',
      career: '事业运势',
      wealth: '财运',
      health: '健康运势',
      luckyColor: '幸运颜色',
      luckyNumbers: '幸运数字',
      luckyDirection: '幸运方位',
      advice: '运势建议',
      scores: '运势评分',
      form: {
        personalInfo: '个人信息',
        name: '姓名',
        namePlaceholder: '请输入您的姓名',
        nameRequired: '请输入姓名',
        gender: '性别',
        genderPlaceholder: '请选择性别',
        male: '男',
        female: '女',
        birthday: '出生日期',
        birthdayPlaceholder: '请选择出生日期',
        birthtime: '出生时间',
        birthtimePlaceholder: '请选择出生时间（可选）',
        submit: '开始计算运势',
        calculating: '计算中...',
        calculatingDetail: '正在为您计算运势...',
        calculateError: '计算失败，请重试',
        validationHint: '请完善所有必填信息',
        nameLength: '姓名长度应在2-20个字符之间',
        namePattern: '姓名只能包含中文、英文和空格',
        genderRequired: '请选择性别',
        birthdayRequired: '请选择出生日期',
        birthtimeRequired: '请选择出生时间',
        selectGender: '选择性别',
        selectBirthday: '选择出生日期',
        selectBirthtime: '选择出生时间',
        tip: '请准确填写个人信息，以获得更精准的运势分析'
      }
    },
    steps: {
      info: '填写信息',
      calculate: '计算运势',
      result: '查看结果'
    },
    loadingSteps: {
      analyzing: '分析生辰八字',
      calculating: '计算运势指数',
      generating: '生成运势报告'
    },
    result: {
      title: '运势结果',
      loading: '加载中...',
      overall: '综合运势',
      dimensions: '各项运势',
      love: '感情运势',
      career: '事业运势',
      wealth: '财运',
      health: '健康运势',
      luckyElements: '幸运元素',
      luckyColor: '幸运颜色',
      luckyNumber: '幸运数字',
      luckyDirection: '幸运方位',
      luckyTime: '幸运时间',
      advice: '运势建议',
      share: '分享结果',
      recalculate: '重新计算',
      calculateAgain: '重新计算',
      viewProducts: '查看推荐商品'
    },
    products: {
      title: '推荐商品',
      loading: '加载中...',
      recommended: '推荐商品',
      noRecommendations: '暂无推荐商品',
      calculateFirst: '先去测运势',
      price: '价格',
      originalPrice: '原价',
      sales: '销量',
      stock: '库存',
      buyNow: '立即购买',
      addToCart: '加入购物车',
      viewDetails: '查看详情',
      matchScore: '匹配度',
      recommendReason: '推荐理由',
      off: '折',
      intro: {
        title: '为您精选的开运好物',
        text: '根据您的运势特点，我们为您推荐以下商品，助您提升运势'
      },
      categories: {
        accessories: '配饰',
        jewelry: '珠宝',
        home: '家居',
        books: '书籍',
        health: '健康',
        feng_shui: '风水',
        crystal: '水晶',
        incense: '香薰'
      }
    }
  },
  'zh-TW': {
    common: {
      appName: '本錢運勢',
      todayFortune: '今日運勢',
      calculate: '計算運勢',
      name: '姓名',
      birthday: '生日',
      gender: '性別',
      male: '男',
      female: '女',
      submit: '提交',
      loading: '計算中...',
      error: '計算失敗，請重試',
      retry: '重試',
      cancel: '取消',
      confirm: '確認',
      back: '返回',
      next: '下一步',
      save: '保存',
      edit: '編輯',
      delete: '刪除',
      search: '搜索',
      refresh: '刷新',
      home: '首頁',
      fortune: '運勢',
      history: '歷史',
      profile: '我的'
    },
    home: {
      title: 'bengqian.com',
      subtitle: '每日運勢，精準預測',
      startButton: '開始測運勢',
      learnMore: '了解更多',
      todayFortune: '今日運勢',
      features: {
        accurate: '精準預測',
        daily: '每日更新',
        personalized: '個性化推薦'
      }
    },
    fortune: {
      title: '運勢計算',
      calculating: '計算中...',
      calculatingDetail: '正在為您計算運勢...',
      overall: '綜合運勢',
      love: '感情運勢',
      career: '事業運勢',
      wealth: '財運',
      health: '健康運勢',
      luckyColor: '幸運顏色',
      luckyNumbers: '幸運數字',
      luckyDirection: '幸運方位',
      advice: '運勢建議',
      scores: '運勢評分',
      form: {
        personalInfo: '個人信息',
        name: '姓名',
        namePlaceholder: '請輸入您的姓名',
        nameRequired: '請輸入姓名',
        gender: '性別',
        genderPlaceholder: '請選擇性別',
        male: '男',
        female: '女',
        birthday: '出生日期',
        birthdayPlaceholder: '請選擇出生日期',
        birthtime: '出生時間',
        birthtimePlaceholder: '請選擇出生時間（可選）',
        submit: '開始計算運勢',
        calculating: '計算中...',
        calculateError: '計算失敗，請重試'
      }
    },
    result: {
      title: '運勢結果',
      loading: '載入中...',
      overall: '綜合運勢',
      dimensions: '各項運勢',
      love: '感情運勢',
      career: '事業運勢',
      wealth: '財運',
      health: '健康運勢',
      luckyElements: '幸運元素',
      luckyColor: '幸運顏色',
      luckyNumber: '幸運數字',
      luckyDirection: '幸運方位',
      luckyTime: '幸運時間',
      advice: '運勢建議',
      share: '分享結果',
      recalculate: '重新計算',
      calculateAgain: '重新計算',
      viewProducts: '查看推薦商品'
    },
    products: {
      title: '推薦商品',
      loading: '載入中...',
      recommended: '推薦商品',
      noRecommendations: '暫無推薦商品',
      calculateFirst: '先去測運勢',
      price: '價格',
      originalPrice: '原價',
      sales: '銷量',
      stock: '庫存',
      buyNow: '立即購買',
      addToCart: '加入購物車',
      viewDetails: '查看詳情',
      matchScore: '匹配度',
      recommendReason: '推薦理由',
      off: '折',
      intro: {
        title: '為您精選的開運好物',
        text: '根據您的運勢特點，我們為您推薦以下商品，助您提升運勢'
      },
      categories: {
        accessories: '配飾',
        jewelry: '珠寶',
        home: '家居',
        books: '書籍',
        health: '健康',
        feng_shui: '風水',
        crystal: '水晶',
        incense: '香薰'
      }
    }
  },
  'en-US': {
    common: {
      appName: 'Bengqian Fortune',
      todayFortune: "Today's Fortune",
      calculate: 'Calculate Fortune',
      name: 'Name',
      birthday: 'Birthday',
      gender: 'Gender',
      male: 'Male',
      female: 'Female',
      submit: 'Submit',
      loading: 'Calculating...',
      error: 'Calculation failed, please try again',
      retry: 'Retry',
      cancel: 'Cancel',
      confirm: 'Confirm',
      back: 'Back',
      next: 'Next',
      save: 'Save',
      edit: 'Edit',
      delete: 'Delete',
      search: 'Search',
      refresh: 'Refresh',
      home: 'Home',
      fortune: 'Fortune',
      history: 'History',
      profile: 'Profile'
    },
    home: {
      title: 'bengqian.com',
      subtitle: 'Daily Fortune, Accurate Prediction',
      startButton: 'Start Fortune Reading',
      learnMore: 'Learn More',
      todayFortune: "Today's Fortune",
      features: {
        accurate: 'Accurate Prediction',
        daily: 'Daily Updates',
        personalized: 'Personalized Recommendations'
      }
    },
    fortune: {
      title: 'Fortune Calculation',
      calculating: 'Calculating...',
      calculatingDetail: 'Calculating your fortune...',
      overall: 'Overall Fortune',
      love: 'Love Fortune',
      career: 'Career Fortune',
      wealth: 'Wealth Fortune',
      health: 'Health Fortune',
      luckyColor: 'Lucky Color',
      luckyNumbers: 'Lucky Numbers',
      luckyDirection: 'Lucky Direction',
      advice: 'Fortune Advice',
      scores: 'Fortune Scores',
      form: {
        personalInfo: 'Personal Information',
        name: 'Name',
        namePlaceholder: 'Please enter your name',
        nameRequired: 'Please enter name',
        gender: 'Gender',
        genderPlaceholder: 'Please select gender',
        male: 'Male',
        female: 'Female',
        birthday: 'Birthday',
        birthdayPlaceholder: 'Please select birthday',
        birthtime: 'Birth Time',
        birthtimePlaceholder: 'Please select birth time (optional)',
        submit: 'Calculate Fortune',
        calculating: 'Calculating...',
        calculateError: 'Calculation failed, please try again'
      }
    },
    result: {
      title: 'Fortune Result',
      loading: 'Loading...',
      overall: 'Overall Fortune',
      dimensions: 'Fortune Dimensions',
      love: 'Love Fortune',
      career: 'Career Fortune',
      wealth: 'Wealth Fortune',
      health: 'Health Fortune',
      luckyElements: 'Lucky Elements',
      luckyColor: 'Lucky Color',
      luckyNumber: 'Lucky Number',
      luckyDirection: 'Lucky Direction',
      luckyTime: 'Lucky Time',
      advice: 'Fortune Advice',
      share: 'Share Result',
      recalculate: 'Recalculate',
      calculateAgain: 'Calculate Again',
      viewProducts: 'View Recommended Products'
    },
    products: {
      title: 'Recommended Products',
      loading: 'Loading...',
      recommended: 'Recommended Products',
      noRecommendations: 'No Recommendations',
      calculateFirst: 'Calculate Fortune First',
      price: 'Price',
      originalPrice: 'Original Price',
      sales: 'Sales',
      stock: 'Stock',
      buyNow: 'Buy Now',
      addToCart: 'Add to Cart',
      viewDetails: 'View Details',
      matchScore: 'Match Score',
      recommendReason: 'Recommend Reason',
      off: 'Off',
      intro: {
        title: 'Lucky Items Selected for You',
        text: 'Based on your fortune characteristics, we recommend the following items to enhance your luck'
      },
      categories: {
        accessories: 'Accessories',
        jewelry: 'Jewelry',
        home: 'Home',
        books: 'Books',
        health: 'Health',
        feng_shui: 'Feng Shui',
        crystal: 'Crystal',
        incense: 'Incense'
      }
    }
  }
}

// 检测默认语言
const detectedLanguage = import.meta.env.VITE_DEFAULT_LANGUAGE as Language || languageUtils.detectBrowserLanguage()
const defaultLanguage: Language = detectedLanguage === 'zh' ? 'zh-CN' : detectedLanguage

console.log('🌐 语言检测结果:', detectedLanguage, '→', defaultLanguage)

// 创建i18n实例
export const i18n = createI18n({
  legacy: false,
  locale: defaultLanguage,
  fallbackLocale: 'zh-CN',
  messages,
  globalInjection: true,
  silentTranslationWarn: false, // 暂时启用警告以便调试
  silentFallbackWarn: false
})

// 语言管理工具
export const i18nUtils = {
  /**
   * 切换语言
   */
  async switchLanguage(language: Language) {
    try {
      // 验证语言是否支持
      if (!languageUtils.isLanguageSupported(language)) {
        throw new Error(`不支持的语言: ${language}`)
      }

      // 如果是当前语言，直接返回
      if (i18n.global.locale.value === language) {
        return
      }

      console.log(`🌐 切换语言到: ${languageUtils.getLanguageDisplayName(language)}`)

      // 从API加载翻译数据
      try {
        console.log('🔄 开始从API加载翻译数据...')
        const { i18nApi } = await import('@/api/i18n')
        const translations = await i18nApi.getTranslations(language)
        
        console.log('🔍 API返回的原始数据:', translations)
        console.log('🔍 翻译数据结构:', typeof translations, Object.keys(translations))
        console.log('🔍 translations.translations:', translations.translations)
        
        // 合并到现有消息中，API数据优先
        const mergedMessages = {
          ...messages[language],
          ...translations.translations
        }
        
        console.log('🔍 本地消息keys:', Object.keys(messages[language] || {}))
        console.log('🔍 API翻译keys:', Object.keys(translations.translations || {}))
        console.log('🔍 合并后的消息keys:', Object.keys(mergedMessages))
        console.log('🔍 合并后home部分:', mergedMessages.home)
        
        i18n.global.setLocaleMessage(language, mergedMessages)
        
        console.log(`✅ 从API加载 ${language} 翻译数据成功`)
      } catch (apiError) {
        console.warn(`⚠️ 从API加载 ${language} 翻译数据失败，使用本地数据:`, apiError)
      }

      // 切换语言
      i18n.global.locale.value = language

      // 更新HTML lang属性
      document.documentElement.lang = language

      // 保存到本地存储
      localStorage.setItem('preferred-language', language)

      console.log(`✅ 语言切换完成: ${language}`)

    } catch (error) {
      console.error('❌ 语言切换失败:', error)
      throw error
    }
  },

  /**
   * 获取当前语言
   */
  getCurrentLanguage(): Language {
    return i18n.global.locale.value as Language
  },

  /**
   * 获取支持的语言列表
   */
  getSupportedLanguages() {
    return languageUtils.getSupportedLanguages()
  },

  /**
   * 初始化语言设置
   */
  async initializeLanguage() {
    try {
      // 从本地存储获取用户偏好语言
      const savedLanguage = localStorage.getItem('preferred-language') as Language
      
      if (savedLanguage && languageUtils.isLanguageSupported(savedLanguage)) {
        await this.switchLanguage(savedLanguage)
      } else {
        // 使用默认语言或浏览器检测语言
        const detectedLanguage = languageUtils.detectBrowserLanguage()
        await this.switchLanguage(detectedLanguage)
      }
      
      console.log('✅ 语言初始化完成')
    } catch (error) {
      console.error('❌ 语言初始化失败:', error)
    }
  },

  /**
   * 预加载所有语言数据
   */
  async preloadAllLanguages() {
    try {
      console.log('🔄 预加载所有语言数据...')
      
      const { i18nApi } = await import('@/api/i18n')
      const languages: Language[] = ['zh-CN', 'zh-TW', 'en-US']
      
      const results = await i18nApi.getMultipleTranslations(languages)
      
      // 合并所有翻译数据
      Object.entries(results).forEach(([lang, data]) => {
        i18n.global.setLocaleMessage(lang, {
          ...messages[lang as Language],
          ...data.translations
        })
      })
      
      console.log('✅ 所有语言数据预加载完成')
    } catch (error) {
      console.warn('⚠️ 预加载语言数据失败，将在需要时加载:', error)
    }
  }
}

// 导出默认实例
export default i18n 