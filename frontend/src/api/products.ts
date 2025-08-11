import { request } from './http'
import type {
  ProductRecommendResponse,
  AdminConfigReloadRequest,
  AdminConfigReloadResponse,
  Product,
  Language
} from '@/types/api'

// 商品API服务
export const productsApi = {
  /**
   * 获取商品推荐
   * @param fortuneId 运势ID
   * @returns 推荐商品列表
   */
  getRecommendations(fortuneId: string): Promise<ProductRecommendResponse> {
    return request.get<ProductRecommendResponse>(`/api/products/recommend/${fortuneId}`)
  },

  /**
   * 获取商品列表
   * @param params 查询参数
   * @returns 商品列表
   */
  getProducts(params?: {
    category?: string
    page?: number
    limit?: number
    language?: Language
  }): Promise<{
    products: Product[]
    pagination: {
      page: number
      limit: number
      total: number
      hasMore: boolean
    }
  }> {
    return request.get('/api/products', { params })
  },

  /**
   * 获取商品分类
   * @param language 语言
   * @returns 分类列表
   */
  getCategories(language?: Language): Promise<{
    categories: Array<{
      id: string
      name: string
      icon?: string
      count: number
    }>
  }> {
    return request.get('/api/products/categories', { params: { language } })
  },

  /**
   * 根据ID获取商品详情
   * @param productId 商品ID
   * @param language 语言
   * @returns 商品详情
   */
  getProductById(productId: string, language?: Language): Promise<Product> {
    return request.get<Product>(`/api/products/${productId}`, { params: { language } })
  },

  /**
   * 搜索商品
   * @param query 搜索关键词
   * @param options 搜索选项
   * @returns 搜索结果
   */
  searchProducts(query: string, options?: {
    category?: string
    language?: Language
  }): Promise<{
    products: Product[]
    total: number
    query: string
  }> {
    return request.get('/api/products/search', { 
      params: { 
        q: query, 
        ...options 
      } 
    })
  },

  /**
   * 重载商品配置 (管理员功能)
   * @param params 重载参数
   * @returns 重载结果
   */
  reloadConfig(params?: AdminConfigReloadRequest): Promise<AdminConfigReloadResponse> {
    return request.post<AdminConfigReloadResponse>('/api/admin/products/reload', params || {})
  }
}

// 商品推荐示例函数 (用于测试)
export const productsExamples = {
  /**
   * 测试商品推荐
   */
  async testRecommendations() {
    try {
      // 使用Mock数据中的运势ID
      const fortuneId = 'fortune_20240115_001'
      const result = await productsApi.getRecommendations(fortuneId)
      console.log('商品推荐结果:', result)
      return result
    } catch (error) {
      console.error('获取商品推荐失败:', error)
      throw error
    }
  },

  /**
   * 测试配置重载
   */
  async testConfigReload() {
    try {
      const result = await productsApi.reloadConfig({
        configPath: '/config/products.json'
      })
      console.log('配置重载结果:', result)
      return result
    } catch (error) {
      console.error('配置重载失败:', error)
      throw error
    }
  },

  /**
   * 完整的运势 + 商品推荐流程测试
   */
  async testFullFlow() {
    try {
      // 先导入运势API
      const { fortuneApi } = await import('./fortune')
      
      console.log('🚀 开始完整流程测试...')
      
      // 1. 计算运势
      console.log('1. 计算运势...')
      const fortuneResult = await fortuneApi.calculate({
        name: '测试用户',
        birthday: '1990-01-01',
        gender: 'male',
        language: 'zh-CN'
      })
      
      console.log('✅ 运势计算完成:', {
        id: fortuneResult.id,
        scores: fortuneResult.scores
      })
      
      // 2. 获取商品推荐
      console.log('2. 获取商品推荐...')
      const recommendResult = await productsApi.getRecommendations(fortuneResult.id)
      
      console.log('✅ 商品推荐完成:', {
        fortuneId: recommendResult.fortuneId,
        productCount: recommendResult.total,
        topProduct: recommendResult.products[0]?.name
      })
      
      console.log('🎉 完整流程测试成功!')
      return {
        fortune: fortuneResult,
        recommendations: recommendResult
      }
    } catch (error) {
      console.error('❌ 完整流程测试失败:', error)
      throw error
    }
  }
} 