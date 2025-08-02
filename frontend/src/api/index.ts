// 导出所有API服务
export { http, request, apiUtils } from './http'
export { fortuneApi, fortuneExamples } from './fortune'
export { productsApi, productsExamples } from './products'
export { i18nApi, i18nExamples, languageUtils } from './i18n'

// 导出类型定义
export type * from '@/types/api'

// API测试工具
export const apiTestUtils = {
  /**
   * 测试所有API接口
   */
  async testAllAPIs() {
    console.log('🧪 开始测试所有API接口...')
    
    try {
      // 测试运势计算
      console.log('\n1️⃣ 测试运势计算API...')
      const { fortuneExamples } = await import('./fortune')
      await fortuneExamples.testChineseSimplified()
      
      // 测试商品推荐
      console.log('\n2️⃣ 测试商品推荐API...')
      const { productsExamples } = await import('./products')
      await productsExamples.testRecommendations()
      
      // 测试国际化
      console.log('\n3️⃣ 测试国际化API...')
      const { i18nExamples } = await import('./i18n')
      await i18nExamples.testChineseSimplified()
      
      // 测试完整流程
      console.log('\n4️⃣ 测试完整业务流程...')
      await productsExamples.testFullFlow()
      
      console.log('\n✅ 所有API测试完成!')
      
    } catch (error) {
      console.error('\n❌ API测试失败:', error)
      throw error
    }
  },

  /**
   * 检查API连接状态
   */
  async checkAPIConnection() {
    try {
      const { apiUtils } = await import('./http')
      console.log('🔍 检查API连接状态...')
      console.log(`当前API模式: ${apiUtils.isMockMode() ? 'Mock' : 'Production'}`)
      console.log(`API基础URL: ${apiUtils.getBaseURL()}`)
      
      // 尝试获取翻译数据来测试连接
      const { i18nApi } = await import('./i18n')
      await i18nApi.getTranslations('zh-CN')
      
      console.log('✅ API连接正常')
      return true
    } catch (error) {
      console.error('❌ API连接失败:', error)
      return false
    }
  },

  /**
   * 获取API状态信息
   */
  getAPIStatus() {
    const { apiUtils } = require('./http')
    return {
      mode: apiUtils.isMockMode() ? 'mock' : 'production',
      baseURL: apiUtils.getBaseURL(),
      mockURL: apiUtils.getMockURL(),
      realAPIURL: apiUtils.getRealAPIURL(),
      environment: import.meta.env.MODE,
      version: import.meta.env.VITE_APP_VERSION
    }
  }
} 