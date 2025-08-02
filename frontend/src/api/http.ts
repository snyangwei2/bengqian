import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import type { ApiResponse, ApiError } from '@/types/api'

// 创建axios实例
const createHttpInstance = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: parseInt(import.meta.env.VITE_REQUEST_TIMEOUT) || 10000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Accept-Language': import.meta.env.VITE_DEFAULT_LANGUAGE || 'zh-CN'
    }
  })

  // 请求拦截器
  instance.interceptors.request.use(
    (config) => {
      // 如果启用了请求日志
      if (import.meta.env.VITE_ENABLE_REQUEST_LOG === 'true') {
        console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, {
          params: config.params,
          data: config.data,
          headers: config.headers
        })
      }

      // 添加API模式标识
      if (config.headers) {
        config.headers['X-API-Mode'] = import.meta.env.VITE_API_MODE
        config.headers['X-App-Version'] = import.meta.env.VITE_APP_VERSION
      }

      return config
    },
    (error) => {
      console.error('[API Request Error]', error)
      return Promise.reject(error)
    }
  )

  // 响应拦截器
  instance.interceptors.response.use(
    (response: AxiosResponse<ApiResponse>) => {
      // 如果启用了请求日志
      if (import.meta.env.VITE_ENABLE_REQUEST_LOG === 'true') {
        console.log(`[API Response] ${response.config.method?.toUpperCase()} ${response.config.url}`, {
          status: response.status,
          data: response.data
        })
      }

      // 检查业务状态码
      if (response.data && !response.data.success) {
        const error: ApiError = response.data.error || {
          code: 'UNKNOWN_ERROR',
          message: '未知错误'
        }
        return Promise.reject(error)
      }

      return response
    },
    (error) => {
      console.error('[API Response Error]', error)

      // 处理网络错误
      if (!error.response) {
        const networkError: ApiError = {
          code: 'NETWORK_ERROR',
          message: '网络连接失败，请检查网络设置',
          details: error.message
        }
        return Promise.reject(networkError)
      }

      // 处理HTTP错误状态码
      const { status, data } = error.response
      let apiError: ApiError

      switch (status) {
        case 400:
          apiError = {
            code: 'BAD_REQUEST',
            message: '请求参数错误',
            details: data
          }
          break
        case 401:
          apiError = {
            code: 'UNAUTHORIZED',
            message: '未授权访问',
            details: data
          }
          break
        case 403:
          apiError = {
            code: 'FORBIDDEN',
            message: '访问被禁止',
            details: data
          }
          break
        case 404:
          apiError = {
            code: 'NOT_FOUND',
            message: '请求的资源不存在',
            details: data
          }
          break
        case 500:
          apiError = {
            code: 'INTERNAL_SERVER_ERROR',
            message: '服务器内部错误',
            details: data
          }
          break
        default:
          apiError = {
            code: 'HTTP_ERROR',
            message: `HTTP错误 ${status}`,
            details: data
          }
      }

      return Promise.reject(apiError)
    }
  )

  return instance
}

// 导出HTTP实例
export const http = createHttpInstance()

// 导出请求方法
export const request = {
  get: <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return http.get<ApiResponse<T>>(url, config).then(res => res.data.data!)
  },

  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return http.post<ApiResponse<T>>(url, data, config).then(res => res.data.data!)
  },

  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return http.put<ApiResponse<T>>(url, data, config).then(res => res.data.data!)
  },

  delete: <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return http.delete<ApiResponse<T>>(url, config).then(res => res.data.data!)
  }
}

// 环境检测工具
export const apiUtils = {
  // 检查是否为Mock模式
  isMockMode(): boolean {
    return import.meta.env.VITE_API_MODE === 'mock' || import.meta.env.VITE_ENABLE_MOCK === 'true'
  },

  // 获取当前API基础URL
  getBaseURL(): string {
    return import.meta.env.VITE_API_BASE_URL
  },

  // 获取Mock服务URL
  getMockURL(): string {
    return import.meta.env.VITE_MOCK_SERVER_URL || 'http://localhost:3000'
  },

  // 获取真实API服务URL
  getRealAPIURL(): string {
    return import.meta.env.VITE_REAL_API_SERVER_URL || 'https://api.bengqian.com'
  },

  // 切换API模式 (仅开发环境)
  switchAPIMode(mode: 'mock' | 'production'): void {
    if (import.meta.env.DEV) {
      const newBaseURL = mode === 'mock' ? this.getMockURL() : this.getRealAPIURL()
      http.defaults.baseURL = newBaseURL
      console.log(`[API Mode Switched] ${mode} - ${newBaseURL}`)
    }
  }
} 