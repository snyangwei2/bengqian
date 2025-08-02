import { request } from './http'
import type {
  FortuneCalculateRequest,
  FortuneCalculateResponse,
  FortuneHistoryResponse
} from '@/types/api'

// 运势API服务
export const fortuneApi = {
  /**
   * 计算运势
   * @param params 运势计算参数
   * @returns 运势计算结果
   */
  calculate(params: FortuneCalculateRequest): Promise<FortuneCalculateResponse> {
    return request.post<FortuneCalculateResponse>('/api/fortune/calculate', params)
  },

  /**
   * 获取用户历史记录
   * @param userId 用户ID
   * @param page 页码
   * @param limit 每页数量
   * @returns 历史记录列表
   */
  getHistory(userId: string, page = 1, limit = 10): Promise<FortuneHistoryResponse> {
    return request.get<FortuneHistoryResponse>(`/api/fortune/history/${userId}`, {
      params: { page, limit }
    })
  }
}

// 运势计算示例函数 (用于测试)
export const fortuneExamples = {
  /**
   * 测试运势计算 - 中文简体
   */
  async testChineseSimplified() {
    try {
      const result = await fortuneApi.calculate({
        name: '张三',
        birthday: '1990-05-15',
        gender: 'male',
        language: 'zh-CN'
      })
      console.log('运势计算结果 (中文简体):', result)
      return result
    } catch (error) {
      console.error('运势计算失败:', error)
      throw error
    }
  },

  /**
   * 测试运势计算 - 英文
   */
  async testEnglish() {
    try {
      const result = await fortuneApi.calculate({
        name: 'John Smith',
        birthday: '1988-07-14',
        gender: 'male',
        language: 'en'
      })
      console.log('Fortune calculation result (English):', result)
      return result
    } catch (error) {
      console.error('Fortune calculation failed:', error)
      throw error
    }
  },

  /**
   * 测试运势计算 - 中文繁体
   */
  async testChineseTraditional() {
    try {
      const result = await fortuneApi.calculate({
        name: '陳小明',
        birthday: '1995-11-08',
        gender: 'male',
        language: 'zh-TW'
      })
      console.log('運勢計算結果 (中文繁體):', result)
      return result
    } catch (error) {
      console.error('運勢計算失敗:', error)
      throw error
    }
  },

  /**
   * 测试历史记录获取
   */
  async testHistory() {
    try {
      const result = await fortuneApi.getHistory('user_001', 1, 5)
      console.log('历史记录:', result)
      return result
    } catch (error) {
      console.error('获取历史记录失败:', error)
      throw error
    }
  }
} 