import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { pinia } from './stores'
import i18n from './i18n'

// Vant UI
import 'vant/lib/index.css'
import { Lazyload } from 'vant'

// Touch Emulator (PC端模拟触摸)
import '@vant/touch-emulator'

// 全局样式 - 暂时注释掉以解决编译问题
// import './styles/index.scss'

// API调试（仅开发环境）
if (import.meta.env.DEV) {
  import('./utils/debug').then(({ setupDebugTools }) => {
    setupDebugTools()
  })
}

async function bootstrap() {
  const app = createApp(App)

  // 配置插件
  app.use(pinia)
  app.use(router)
  app.use(i18n)
  app.use(Lazyload, {
    lazyComponent: true,
    attempt: 3
  })

  try {
    // 初始化应用状态
    const { useAppStore } = await import('./stores/app')
    const appStore = useAppStore()

    // 初始化应用
    await appStore.initialize()
    
    // 设置网络监听
    appStore.setupNetworkListeners()
    
    console.log('🎉 应用启动成功')
  } catch (error) {
    console.error('❌ 应用初始化失败:', error)
    // 即使初始化失败也要挂载应用，让用户看到错误信息
  }

  // 挂载应用
  app.mount('#app')

  // 开发环境下暴露到全局
  if (import.meta.env.DEV) {
    ;(window as any).__app__ = app
    ;(window as any).__store__ = pinia
    ;(window as any).__router__ = router
  }

  return app
}

// 启动应用
bootstrap().catch(console.error) 