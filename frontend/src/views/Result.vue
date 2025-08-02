<template>
  <div class="result-page">
    <van-nav-bar 
      :title="$t('result.title')" 
      left-arrow 
      @click-left="goBack"
    >
      <template #right>
        <van-icon name="share-o" @click="shareResult" />
      </template>
    </van-nav-bar>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <van-loading size="24px" vertical>{{ $t('result.loading') }}</van-loading>
    </div>
    
    <!-- 结果内容 -->
    <div v-else-if="fortuneData" class="result-content">
      <!-- 总体运势 -->
      <div class="overall-section">
        <div class="overall-score">{{ fortuneData.scores.overall }}</div>
        <div class="overall-label">{{ $t('result.overall') }}</div>
        <div class="overall-summary">{{ fortuneData.advice.overall }}</div>
      </div>
      
      <!-- 各项得分 -->
      <div class="scores-section">
        <h3 class="section-title">{{ $t('result.dimensions') }}</h3>
        <div class="scores-grid">
          <div 
            class="score-item" 
            v-for="(score, key) in fortuneData.scores" 
            :key="key"
          >
            <div class="score-label">{{ $t(`result.${key}`) }}</div>
            <div class="score-bar">
              <div class="score-progress" :style="{ width: `${score}%` }"></div>
            </div>
            <div class="score-value">{{ score }}</div>
          </div>
        </div>
      </div>
      
      <!-- 幸运元素 -->
      <div class="lucky-section">
        <h3 class="section-title">{{ $t('result.luckyElements') }}</h3>
        <div class="lucky-grid">
          <div class="lucky-item">
            <div class="lucky-label">{{ $t('fortune.luckyColor') }}</div>
            <div class="lucky-value" :style="{ color: fortuneData.luckyElements.color }">
              {{ fortuneData.luckyElements.color }}
            </div>
          </div>
          <div class="lucky-item">
            <div class="lucky-label">{{ $t('fortune.luckyNumbers') }}</div>
            <div class="lucky-value">{{ fortuneData.luckyElements.numbers.join(', ') }}</div>
          </div>
          <div class="lucky-item">
            <div class="lucky-label">{{ $t('fortune.luckyDirection') }}</div>
            <div class="lucky-value">{{ fortuneData.luckyElements.direction }}</div>
          </div>
        </div>
      </div>
      
      <!-- 运势建议 -->
      <div class="advice-section">
        <h3 class="section-title">{{ $t('result.advice') }}</h3>
        <div class="advice-content">
          <div 
            class="advice-item" 
            v-for="(advice, key) in fortuneData.advice" 
            :key="key"
          >
            <div class="advice-label">{{ $t(`result.${key}`) }}</div>
            <div class="advice-text">{{ advice }}</div>
          </div>
        </div>
      </div>
      
      <!-- 操作按钮 -->
      <div class="actions-section">
        <van-button 
          type="primary" 
          size="large" 
          @click="viewRecommendations"
          block
          round
          class="action-button"
        >
          {{ $t('result.viewProducts') }}
        </van-button>
        
        <van-button 
          type="default" 
          size="large" 
          @click="calculateAgain"
          block
          round
          class="action-button secondary"
        >
          {{ $t('result.calculateAgain') }}
        </van-button>
      </div>
    </div>
    
    <!-- 错误状态 -->
    <div v-else class="error-container">
      <van-empty 
        :description="$t('result.notFound')"
        image="error"
      >
        <van-button type="primary" @click="goHome">
          {{ $t('result.backHome') }}
        </van-button>
      </van-empty>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import { showToast } from 'vant'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

const loading = ref(false)
const fortuneId = computed(() => route.params.fortuneId as string)

// 运势数据
const fortuneData = computed(() => {
  if (fortuneId.value) {
    // 从历史记录中查找
    return fortuneStore.history.find(f => f.id === fortuneId.value)
  }
  // 如果没有ID，返回当前运势
  return fortuneStore.currentFortune
})

// 返回上一页
function goBack() {
  router.back()
}

// 返回首页
function goHome() {
  router.push('/')
}

// 分享结果
function shareResult() {
  if (navigator.share && fortuneData.value) {
    navigator.share({
      title: t('result.shareTitle'),
      text: `${t('result.myFortune')}: ${fortuneData.value.overall}分`,
      url: window.location.href
    }).catch(() => {
      // 复制到剪贴板作为降级方案
      copyToClipboard()
    })
  } else {
    copyToClipboard()
  }
}

// 复制到剪贴板
function copyToClipboard() {
  if (fortuneData.value) {
    const text = `${t('result.shareTitle')}\n${t('result.overall')}: ${fortuneData.value.overall}分\n${fortuneData.value.summary}\n${window.location.href}`
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(t('result.copied'))
      }).catch(() => {
        showToast(t('result.copyFailed'))
      })
    } else {
      // 降级方案
      const textArea = document.createElement('textarea')
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.select()
      
      try {
        document.execCommand('copy')
        showToast(t('result.copied'))
      } catch {
        showToast(t('result.copyFailed'))
      }
      
      document.body.removeChild(textArea)
    }
  }
}

// 查看商品推荐
function viewRecommendations() {
  if (fortuneId.value) {
    router.push(`/products/${fortuneId.value}`)
  } else if (fortuneData.value) {
    router.push(`/products/${fortuneData.value.id}`)
  }
}

// 重新计算
function calculateAgain() {
  router.push('/fortune')
}

// 组件挂载时加载数据
onMounted(async () => {
  if (fortuneId.value && !fortuneData.value) {
    loading.value = true
    try {
      // 尝试从历史记录加载
      await fortuneStore.loadHistoryFromStorage()
    } catch (error) {
      console.error('加载运势数据失败:', error)
    } finally {
      loading.value = false
    }
  }
})
</script>

<style scoped>
.result-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 50vh;
  color: white;
}

.error-container {
  padding: 40px 20px;
}

.result-content {
  padding: 20px;
  padding-bottom: 40px;
}

.overall-section {
  text-align: center;
  color: white;
  margin-bottom: 30px;
}

.overall-score {
  font-size: 4rem;
  font-weight: bold;
  margin-bottom: 8px;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.overall-label {
  font-size: 1.1rem;
  opacity: 0.9;
  margin-bottom: 16px;
}

.overall-summary {
  font-size: 1rem;
  line-height: 1.6;
  opacity: 0.95;
  max-width: 300px;
  margin: 0 auto;
}

.scores-section,
.lucky-section,
.advice-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 1.2rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
  text-align: center;
}

.scores-grid {
  display: grid;
  gap: 16px;
}

.score-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.score-label {
  min-width: 60px;
  font-size: 0.9rem;
  color: #666;
}

.score-bar {
  flex: 1;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.score-progress {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px;
  transition: width 0.6s ease;
}

.score-value {
  min-width: 40px;
  font-weight: bold;
  color: #333;
  text-align: right;
}

.lucky-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.lucky-item {
  text-align: center;
  padding: 16px;
  background: #f8f9ff;
  border-radius: 12px;
}

.lucky-label {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 8px;
}

.lucky-value {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
}

.advice-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.advice-item {
  padding: 16px;
  background: #f8f9ff;
  border-radius: 12px;
  border-left: 4px solid #667eea;
}

.advice-label {
  font-size: 0.9rem;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 8px;
}

.advice-text {
  font-size: 1rem;
  line-height: 1.6;
  color: #333;
}

.actions-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
  font-weight: 600;
}

.action-button.secondary {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
  box-shadow: none;
}

.action-button:active {
  transform: translateY(1px);
}

:deep(.van-nav-bar) {
  background: transparent;
  border-bottom: none;
}

:deep(.van-nav-bar__title) {
  color: white;
}

:deep(.van-nav-bar .van-icon) {
  color: white;
}

@media (max-width: 375px) {
  .result-content {
    padding: 16px;
  }
  
  .overall-score {
    font-size: 3rem;
  }
  
  .scores-section,
  .lucky-section,
  .advice-section {
    padding: 20px;
  }
  
  .lucky-grid {
    grid-template-columns: 1fr;
  }
}
</style> 