import { defineStore } from 'pinia'
import { ref, computed, readonly, nextTick } from 'vue'
import type { 
  UIState,
  ModalState,
  ToastState,
  ToastAction,
  LoadingState,
  ThemeState,
  LayoutState,
  AnimationState
} from './types'

export const useUIStore = defineStore('ui', () => {
  // 状态
  const sidebarOpen = ref(false)
  const modalStack = ref<ModalState[]>([])
  const toasts = ref<ToastState[]>([])
  
  // 加载状态
  const loading = ref<LoadingState>({
    global: false,
    components: {},
    requests: {}
  })
  
  // 主题状态
  const theme = ref<ThemeState>({
    mode: 'light',
    primaryColor: '#667eea',
    accentColor: '#764ba2',
    customColors: {}
  })
  
  // 布局状态
  const layout = ref<LayoutState>({
    viewport: 'mobile',
    orientation: 'portrait',
    headerHeight: 60,
    footerHeight: 80,
    contentPadding: 16
  })
  
  // 动画状态
  const animations = ref<AnimationState>({
    enabled: true,
    duration: 'normal',
    easing: 'ease-out',
    reducedMotion: false
  })

  // 计算属性
  const hasModals = computed(() => modalStack.value.length > 0)
  const currentModal = computed(() => modalStack.value[modalStack.value.length - 1] || null)
  const hasToasts = computed(() => toasts.value.length > 0)
  const isGlobalLoading = computed(() => loading.value.global)
  const isMobile = computed(() => layout.value.viewport === 'mobile')
  const isTablet = computed(() => layout.value.viewport === 'tablet')
  const isDesktop = computed(() => layout.value.viewport === 'desktop')
  const isDarkMode = computed(() => theme.value.mode === 'dark')
  const isLightMode = computed(() => theme.value.mode === 'light')
  const isAutoMode = computed(() => theme.value.mode === 'auto')

  // 侧边栏管理
  function openSidebar() {
    sidebarOpen.value = true
    console.log('📱 打开侧边栏')
  }

  function closeSidebar() {
    sidebarOpen.value = false
    console.log('📱 关闭侧边栏')
  }

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
    console.log('📱 切换侧边栏:', sidebarOpen.value ? '打开' : '关闭')
  }

  // 模态框管理
  function openModal(modalConfig: Omit<ModalState, 'id'>) {
    const id = `modal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const modal: ModalState = {
      id,
      ...modalConfig
    }
    
    modalStack.value.push(modal)
    console.log('🔲 打开模态框:', modal.type, modal.id)
    
    return id
  }

  function closeModal(modalId?: string) {
    if (modalId) {
      const index = modalStack.value.findIndex(m => m.id === modalId)
      if (index > -1) {
        const modal = modalStack.value[index]
        modalStack.value.splice(index, 1)
        console.log('🔲 关闭指定模态框:', modal.type, modalId)
      }
    } else {
      const modal = modalStack.value.pop()
      if (modal) {
        console.log('🔲 关闭最后模态框:', modal.type, modal.id)
      }
    }
  }

  function closeAllModals() {
    const count = modalStack.value.length
    modalStack.value = []
    console.log('🔲 关闭所有模态框:', count, '个')
  }

  function updateModalProps(modalId: string, props: Record<string, any>) {
    const modal = modalStack.value.find(m => m.id === modalId)
    if (modal) {
      modal.props = { ...modal.props, ...props }
      console.log('🔲 更新模态框属性:', modalId, props)
    }
  }

  // 提示消息管理
  function showToast(toastConfig: Omit<ToastState, 'id'>) {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const toast: ToastState = {
      id,
      duration: 3000,
      ...toastConfig
    }
    
    toasts.value.push(toast)
    console.log('🍞 显示提示:', toast.type, toast.message)
    
    // 自动隐藏
    if (toast.duration && toast.duration > 0) {
      setTimeout(() => {
        hideToast(id)
      }, toast.duration)
    }
    
    return id
  }

  function hideToast(toastId: string) {
    const index = toasts.value.findIndex(t => t.id === toastId)
    if (index > -1) {
      const toast = toasts.value[index]
      toasts.value.splice(index, 1)
      console.log('🍞 隐藏提示:', toast.type, toastId)
    }
  }

  function clearAllToasts() {
    const count = toasts.value.length
    toasts.value = []
    console.log('🍞 清空所有提示:', count, '个')
  }

  // 便捷提示方法
  function showSuccess(message: string, title?: string, actions?: ToastAction[]) {
    return showToast({
      type: 'success',
      title,
      message,
      actions
    })
  }

  function showError(message: string, title?: string, actions?: ToastAction[]) {
    return showToast({
      type: 'error',
      title,
      message,
      duration: 5000, // 错误提示显示更久
      actions
    })
  }

  function showWarning(message: string, title?: string, actions?: ToastAction[]) {
    return showToast({
      type: 'warning',
      title,
      message,
      actions
    })
  }

  function showInfo(message: string, title?: string, actions?: ToastAction[]) {
    return showToast({
      type: 'info',
      title,
      message,
      actions
    })
  }

  // 加载状态管理
  function setGlobalLoading(isLoading: boolean) {
    loading.value.global = isLoading
    console.log('🔄 全局加载状态:', isLoading)
  }

  function setComponentLoading(componentName: string, isLoading: boolean) {
    loading.value.components[componentName] = isLoading
    console.log('🔄 组件加载状态:', componentName, isLoading)
  }

  function setRequestLoading(requestKey: string, isLoading: boolean) {
    loading.value.requests[requestKey] = isLoading
    console.log('🔄 请求加载状态:', requestKey, isLoading)
  }

  function isComponentLoading(componentName: string): boolean {
    return loading.value.components[componentName] || false
  }

  function isRequestLoading(requestKey: string): boolean {
    return loading.value.requests[requestKey] || false
  }

  function clearLoadingStates() {
    loading.value = {
      global: false,
      components: {},
      requests: {}
    }
    console.log('🔄 清空所有加载状态')
  }

  // 主题管理
  function setThemeMode(mode: 'light' | 'dark' | 'auto') {
    theme.value.mode = mode
    applyTheme()
    saveThemeToStorage()
    console.log('🎨 设置主题模式:', mode)
  }

  function setPrimaryColor(color: string) {
    theme.value.primaryColor = color
    applyTheme()
    saveThemeToStorage()
    console.log('🎨 设置主色调:', color)
  }

  function setAccentColor(color: string) {
    theme.value.accentColor = color
    applyTheme()
    saveThemeToStorage()
    console.log('🎨 设置强调色:', color)
  }

  function setCustomColor(key: string, color: string) {
    if (!theme.value.customColors) {
      theme.value.customColors = {}
    }
    theme.value.customColors[key] = color
    applyTheme()
    saveThemeToStorage()
    console.log('🎨 设置自定义颜色:', key, color)
  }

  function applyTheme() {
    const root = document.documentElement
    
    // 应用主题模式
    root.setAttribute('data-theme', theme.value.mode)
    
    // 应用颜色变量
    root.style.setProperty('--primary-color', theme.value.primaryColor)
    root.style.setProperty('--accent-color', theme.value.accentColor)
    
    // 应用自定义颜色
    if (theme.value.customColors) {
      Object.entries(theme.value.customColors).forEach(([key, color]) => {
        root.style.setProperty(`--custom-${key}`, color)
      })
    }
    
    // 处理自动模式
    if (theme.value.mode === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.setAttribute('data-actual-theme', prefersDark ? 'dark' : 'light')
    } else {
      root.setAttribute('data-actual-theme', theme.value.mode)
    }
  }

  // 布局管理
  function updateViewport() {
    const width = window.innerWidth
    const height = window.innerHeight
    
    let viewport: 'mobile' | 'tablet' | 'desktop'
    if (width < 768) {
      viewport = 'mobile'
    } else if (width < 1024) {
      viewport = 'tablet'
    } else {
      viewport = 'desktop'
    }
    
    const orientation = width > height ? 'landscape' : 'portrait'
    
    layout.value = {
      ...layout.value,
      viewport,
      orientation
    }
    
    console.log('📱 更新视口:', viewport, orientation, `${width}x${height}`)
  }

  function setHeaderHeight(height: number) {
    layout.value.headerHeight = height
    document.documentElement.style.setProperty('--header-height', `${height}px`)
  }

  function setFooterHeight(height: number) {
    layout.value.footerHeight = height
    document.documentElement.style.setProperty('--footer-height', `${height}px`)
  }

  function setContentPadding(padding: number) {
    layout.value.contentPadding = padding
    document.documentElement.style.setProperty('--content-padding', `${padding}px`)
  }

  // 动画管理
  function setAnimationsEnabled(enabled: boolean) {
    animations.value.enabled = enabled
    applyAnimationSettings()
    saveAnimationsToStorage()
    console.log('🎭 设置动画开关:', enabled)
  }

  function setAnimationDuration(duration: 'fast' | 'normal' | 'slow') {
    animations.value.duration = duration
    applyAnimationSettings()
    saveAnimationsToStorage()
    console.log('🎭 设置动画速度:', duration)
  }

  function setReducedMotion(reduced: boolean) {
    animations.value.reducedMotion = reduced
    applyAnimationSettings()
    saveAnimationsToStorage()
    console.log('🎭 设置减少动画:', reduced)
  }

  function applyAnimationSettings() {
    const root = document.documentElement
    
    // 设置动画开关
    root.setAttribute('data-animations', animations.value.enabled ? 'enabled' : 'disabled')
    
    // 设置动画速度
    const durationMap = {
      fast: '0.2s',
      normal: '0.3s',
      slow: '0.5s'
    }
    root.style.setProperty('--animation-duration', durationMap[animations.value.duration])
    
    // 设置缓动函数
    root.style.setProperty('--animation-easing', animations.value.easing)
    
    // 设置减少动画
    root.setAttribute('data-reduced-motion', animations.value.reducedMotion ? 'reduce' : 'no-preference')
  }

  // 数据持久化
  function saveThemeToStorage() {
    try {
      localStorage.setItem('bengqian-theme', JSON.stringify(theme.value))
    } catch (err) {
      console.warn('保存主题到本地存储失败:', err)
    }
  }

  function loadThemeFromStorage() {
    try {
      const saved = localStorage.getItem('bengqian-theme')
      if (saved) {
        theme.value = { ...theme.value, ...JSON.parse(saved) }
        applyTheme()
      }
    } catch (err) {
      console.warn('从本地存储加载主题失败:', err)
    }
  }

  function saveAnimationsToStorage() {
    try {
      localStorage.setItem('bengqian-animations', JSON.stringify(animations.value))
    } catch (err) {
      console.warn('保存动画设置到本地存储失败:', err)
    }
  }

  function loadAnimationsFromStorage() {
    try {
      const saved = localStorage.getItem('bengqian-animations')
      if (saved) {
        animations.value = { ...animations.value, ...JSON.parse(saved) }
        applyAnimationSettings()
      }
    } catch (err) {
      console.warn('从本地存储加载动画设置失败:', err)
    }
  }

  // 初始化和监听
  function initialize() {
    // 加载保存的设置
    loadThemeFromStorage()
    loadAnimationsFromStorage()
    
    // 更新视口信息
    updateViewport()
    
    // 监听窗口大小变化
    window.addEventListener('resize', updateViewport)
    
    // 监听系统主题变化
    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      mediaQuery.addListener(() => {
        if (theme.value.mode === 'auto') {
          applyTheme()
        }
      })
    }
    
    // 监听减少动画偏好
    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      animations.value.reducedMotion = mediaQuery.matches
      applyAnimationSettings()
      
      mediaQuery.addListener((e) => {
        animations.value.reducedMotion = e.matches
        applyAnimationSettings()
      })
    }
    
    console.log('🎨 UI状态管理初始化完成')
  }

  // 重置状态
  function reset() {
    sidebarOpen.value = false
    modalStack.value = []
    toasts.value = []
    clearLoadingStates()
    
    // 重置主题
    theme.value = {
      mode: 'light',
      primaryColor: '#667eea',
      accentColor: '#764ba2',
      customColors: {}
    }
    
    // 重置动画设置
    animations.value = {
      enabled: true,
      duration: 'normal',
      easing: 'ease-out',
      reducedMotion: false
    }
    
    applyTheme()
    applyAnimationSettings()
    
    console.log('🎨 UI状态已重置')
  }

  return {
    // 状态
    sidebarOpen: readonly(sidebarOpen),
    modalStack: readonly(modalStack),
    toasts: readonly(toasts),
    loading: readonly(loading),
    theme: readonly(theme),
    layout: readonly(layout),
    animations: readonly(animations),
    
    // 计算属性
    hasModals,
    currentModal,
    hasToasts,
    isGlobalLoading,
    isMobile,
    isTablet,
    isDesktop,
    isDarkMode,
    isLightMode,
    isAutoMode,
    
    // 侧边栏方法
    openSidebar,
    closeSidebar,
    toggleSidebar,
    
    // 模态框方法
    openModal,
    closeModal,
    closeAllModals,
    updateModalProps,
    
    // 提示方法
    showToast,
    hideToast,
    clearAllToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    
    // 加载状态方法
    setGlobalLoading,
    setComponentLoading,
    setRequestLoading,
    isComponentLoading,
    isRequestLoading,
    clearLoadingStates,
    
    // 主题方法
    setThemeMode,
    setPrimaryColor,
    setAccentColor,
    setCustomColor,
    applyTheme,
    
    // 布局方法
    updateViewport,
    setHeaderHeight,
    setFooterHeight,
    setContentPadding,
    
    // 动画方法
    setAnimationsEnabled,
    setAnimationDuration,
    setReducedMotion,
    applyAnimationSettings,
    
    // 工具方法
    initialize,
    reset
  }
}) 