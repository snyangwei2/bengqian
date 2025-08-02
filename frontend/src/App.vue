<template>
  <div id="app" class="app">
    <!-- 加载状态 -->
    <div v-if="appStore.loading" class="app-loading">
      <van-loading type="spinner" size="24px">
        {{ $t('common.loading') }}
      </van-loading>
    </div>
    
    <!-- 网络断开提示 -->
    <van-notice-bar
      v-if="!appStore.isOnline"
      left-icon="wifi"
      :text="$t('common.networkOffline')"
      color="#1989fa"
      background="#ecf9ff"
    />
    
    <!-- 错误提示 -->
    <van-notice-bar
      v-if="appStore.error"
      left-icon="warning-o"
      :text="appStore.error"
      color="#ee0a24"
      background="#ffeaea"
      closeable
      @close="appStore.clearError"
    />
    
    <!-- 主要内容 -->
    <router-view v-slot="{ Component }">
      <transition
        name="fade"
        mode="out-in"
      >
        <component :is="Component" />
      </transition>
    </router-view>
    
    <!-- 底部导航栏 -->
    <van-tabbar 
      v-model="activeTab" 
      @change="onTabChange"
      fixed
      placeholder
      safe-area-inset-bottom
    >
      <van-tabbar-item icon="home-o" to="/">
        {{ $t('common.home') || '首页' }}
      </van-tabbar-item>
      <van-tabbar-item icon="star-o" to="/fortune">
        {{ $t('common.fortune') || '测运势' }}
      </van-tabbar-item>
      <van-tabbar-item icon="orders-o" to="/history">
        {{ $t('common.history') || '历史' }}
      </van-tabbar-item>
      <van-tabbar-item icon="user-o" to="/profile">
        {{ $t('common.profile') || '我的' }}
      </van-tabbar-item>
    </van-tabbar>
    
    <!-- 调试面板 (暂时禁用) -->
    <!-- <DebugPanel v-if="showDebugPanel" /> -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

// 暂时注释掉有问题的导入
// import { useAppStore } from '@/stores/app'
// import DebugPanel from '@/components/DebugPanel.vue'

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()

// 模拟appStore
const appStore = {
  loading: false,
  isOnline: true,
  error: null,
  clearError: () => {}
}

// 底部导航相关
const activeTab = ref(0)

// 根据当前路由设置活跃标签
function updateActiveTab() {
  const path = route.path
  if (path === '/') activeTab.value = 0
  else if (path === '/fortune') activeTab.value = 1
  else if (path === '/history') activeTab.value = 2
  else if (path === '/profile') activeTab.value = 3
}

// 标签切换处理
function onTabChange(index: number) {
  const routes = ['/', '/fortune', '/history', '/profile']
  router.push(routes[index])
}

const { t } = useI18n()

// 是否显示调试面板 (暂时禁用)
const showDebugPanel = computed(() => false)

onMounted(() => {
  // 设置应用标题
  document.title = t('common.appName') || 'bengqian.com'
  
  // 初始化时更新活跃标签
  updateActiveTab()
})
</script>

<!-- 暂时注释掉样式导入以解决编译问题 -->
<!-- <style lang="scss">
@use '@/styles/app.scss';
</style> -->

<style lang="scss" scoped>
.app {
  min-height: 100vh;
  background-color: var(--van-background-color);
  
  &-loading {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(255, 255, 255, 0.9);
    z-index: 9999;
  }
}

// 页面切换动画
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-left-enter-active,
.slide-left-leave-active {
  transition: transform 0.3s ease;
}

.slide-left-enter-from {
  transform: translateX(100%);
}

.slide-left-leave-to {
  transform: translateX(-100%);
}

.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s ease;
}

.slide-right-enter-from {
  transform: translateX(-100%);
}

.slide-right-leave-to {
  transform: translateX(100%);
}
</style> 