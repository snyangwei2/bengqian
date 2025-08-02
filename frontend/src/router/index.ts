import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// 路由配置
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: {
      title: '首页',
      keepAlive: true,
      requiresAuth: false
    }
  },
  {
    path: '/fortune',
    name: 'Fortune',
    component: () => import('@/views/Fortune.vue'),
    meta: {
      title: '运势查询',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/result/:fortuneId?',
    name: 'Result',
    component: () => import('@/views/Result.vue'),
    meta: {
      title: '运势结果',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/products/:fortuneId?',
    name: 'Products',
    component: () => import('@/views/Products.vue'),
    meta: {
      title: '商品推荐',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/history',
    name: 'History',
    component: () => import('@/views/History.vue'),
    meta: {
      title: '历史记录',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: {
      title: '个人中心',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/Settings.vue'),
    meta: {
      title: '设置',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('@/views/About.vue'),
    meta: {
      title: '关于我们',
      transition: 'slide-left',
      requiresAuth: false
    }
  },
  // 404页面
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: {
      title: '页面不存在'
    }
  }
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  // 加载应用状态
  const { useAppStore } = await import('@/stores/app')
  const appStore = useAppStore()

  // 设置页面标题
  const title = to.meta?.title || '本钱运势'
  document.title = `${title} - ${import.meta.env.VITE_APP_TITLE}`

  // 检查是否需要认证 (当前项目暂时不需要)
  if (to.meta?.requiresAuth && !appStore.isInitialized) {
    console.warn('页面需要认证，但应用未初始化')
  }

  // 路由跳转日志 (开发环境)
  if (import.meta.env.DEV) {
    console.log(`🧭 路由跳转: ${from.path} -> ${to.path}`)
  }

  next()
})

router.afterEach((to, from) => {
  // 路由跳转完成后的处理
  if (import.meta.env.DEV) {
    console.log(`✅ 路由跳转完成: ${to.path}`)
  }
})

// 路由错误处理
router.onError((error) => {
  console.error('❌ 路由错误:', error)
})

export default router 