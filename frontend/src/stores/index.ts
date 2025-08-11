import { createPinia } from 'pinia'

// 创建pinia实例
export const pinia = createPinia()

// 导出所有store
export { useFortuneStore } from './fortune'
export { useUserStore } from './user'
export { useAppStore } from './app'
export { useProductStore } from './product'
export { useUIStore } from './ui'

// 导出类型
export type * from './types'

export default pinia 