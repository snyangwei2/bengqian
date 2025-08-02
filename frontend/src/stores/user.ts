import { defineStore } from 'pinia'
import type { UserState, UserProfile, UserPreferences } from './types'

// 用户状态管理
export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    userId: null,
    profile: null,
    preferences: {
      language: 'zh-CN',
      theme: 'light',
      notifications: true,
      saveHistory: true
    },
    loginTime: null
  }),

  getters: {
    // 是否已登录
    isLoggedIn: (state) => !!state.userId,
    
    // 用户显示名称
    displayName: (state) => {
      return state.profile?.name || '游客用户'
    },
    
    // 用户头像
    avatar: (state) => {
      return state.profile?.avatar || null
    },
    
    // 当前语言
    currentLanguage: (state) => state.preferences.language,
    
    // 运势计算次数
    fortuneCount: (state) => state.profile?.fortuneCount || 0
  },

  actions: {
    // 设置用户ID和登录时间
    login(userId: string) {
      this.userId = userId
      this.loginTime = new Date().toISOString()
      // 保存到localStorage
      localStorage.setItem('bengqian-user-id', userId)
      localStorage.setItem('bengqian-login-time', this.loginTime)
    },
    
    // 登出
    logout() {
      this.userId = null
      this.loginTime = null
      this.profile = null
      // 清除localStorage
      localStorage.removeItem('bengqian-user-id')
      localStorage.removeItem('bengqian-login-time')
      localStorage.removeItem('bengqian-user-profile')
    },
    
    // 设置用户档案
    setProfile(profile: UserProfile) {
      this.profile = profile
      // 保存到localStorage
      localStorage.setItem('bengqian-user-profile', JSON.stringify(profile))
    },
    
    // 更新用户偏好
    updatePreferences(preferences: Partial<UserPreferences>) {
      this.preferences = { ...this.preferences, ...preferences }
      // 保存到localStorage
      localStorage.setItem('bengqian-user-preferences', JSON.stringify(this.preferences))
    },
    
    // 设置语言
    setLanguage(language: 'zh-CN' | 'zh-TW' | 'en') {
      this.preferences.language = language
      this.updatePreferences({ language })
    },
    
    // 增加运势计算次数
    incrementFortuneCount() {
      if (this.profile) {
        this.profile.fortuneCount += 1
        this.setProfile(this.profile)
      }
    },
    
    // 添加收藏商品
    addFavoriteProduct(productId: string) {
      if (this.profile && !this.profile.favoriteProducts.includes(productId)) {
        this.profile.favoriteProducts.push(productId)
        this.setProfile(this.profile)
      }
    },
    
    // 移除收藏商品
    removeFavoriteProduct(productId: string) {
      if (this.profile) {
        this.profile.favoriteProducts = this.profile.favoriteProducts.filter(id => id !== productId)
        this.setProfile(this.profile)
      }
    },
    
    // 从localStorage加载数据
    loadFromStorage() {
      try {
        // 加载用户ID和登录时间
        const userId = localStorage.getItem('bengqian-user-id')
        const loginTime = localStorage.getItem('bengqian-login-time')
        if (userId && loginTime) {
          this.userId = userId
          this.loginTime = loginTime
        }
        
        // 加载用户档案
        const profile = localStorage.getItem('bengqian-user-profile')
        if (profile) {
          this.profile = JSON.parse(profile)
        }
        
        // 加载用户偏好
        const preferences = localStorage.getItem('bengqian-user-preferences')
        if (preferences) {
          this.preferences = { ...this.preferences, ...JSON.parse(preferences) }
        }
      } catch (error) {
        console.error('加载用户数据失败:', error)
      }
    },
    
    // 重置用户状态
    reset() {
      this.$reset()
      // 清除localStorage
      localStorage.removeItem('bengqian-user-id')
      localStorage.removeItem('bengqian-login-time')
      localStorage.removeItem('bengqian-user-profile')
      localStorage.removeItem('bengqian-user-preferences')
    }
  }
}) 