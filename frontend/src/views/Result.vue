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
      <!-- 用户信息卡片 -->
      <div class="user-info-card" :class="{ 'animate-in': showContent }">
        <div class="user-avatar">
          <van-icon name="user-circle-o" size="48" />
        </div>
        <div class="user-details">
          <h2 class="user-name">{{ fortuneData.userInfo?.name || fortuneData.user?.name }}</h2>
          <div class="user-meta">
            <span class="birth-date">{{ formatBirthday(fortuneData.userInfo?.birthday) }}</span>
            <span class="gender">{{ $t(`fortune.form.${fortuneData.userInfo?.gender}`) }}</span>
          </div>
          <div class="calculation-time">
            {{ $t('result.calculatedAt') }}: {{ formatTime(fortuneData.timestamp) }}
          </div>
        </div>
      </div>

      <!-- 总体运势 - 大圆形显示 -->
      <div class="overall-section" :class="{ 'animate-in': showContent }">
        <div class="overall-circle">
          <van-circle
            v-model:current-rate="animatedOverallScore"
            :rate="fortuneData.scores?.overall || 0"
            :speed="100"
            :stroke-width="8"
            color="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
            layer-color="#f0f4ff"
            size="160"
            :clockwise="true"
          >
            <div class="circle-content">
              <div class="overall-score">{{ Math.round(animatedOverallScore) }}</div>
              <div class="overall-label">{{ $t('result.overall') }}</div>
            </div>
          </van-circle>
        </div>
        <div class="overall-summary">{{ getOverallAdvice() }}</div>
      </div>
      
      <!-- 各项得分 - 圆形进度条网格 -->
      <div class="scores-section" :class="{ 'animate-in': showContent }">
        <h3 class="section-title">{{ $t('result.dimensions') }}</h3>
        <div class="scores-grid">
          <div 
            class="score-item" 
            v-for="(score, key, index) in getFilteredScores()" 
            :key="key"
            :style="{ animationDelay: `${index * 100}ms` }"
          >
            <van-circle
              v-model:current-rate="animatedScores[key]"
              :rate="score"
              :speed="80"
              :stroke-width="6"
              :color="getScoreColor(score)"
              layer-color="#f5f5f5"
              size="80"
              :clockwise="true"
            >
              <div class="mini-score">{{ Math.round(animatedScores[key] || 0) }}</div>
            </van-circle>
            <div class="score-label">{{ $t(`result.${key}`) }}</div>
          </div>
        </div>
      </div>
      
      <!-- 幸运元素 - 卡片式布局 -->
      <div class="lucky-section" :class="{ 'animate-in': showContent }">
        <h3 class="section-title">{{ $t('result.luckyElements') }}</h3>
        <div class="lucky-grid">
          <div class="lucky-card" v-for="(element, index) in getLuckyElements()" :key="element.type" 
               :style="{ animationDelay: `${index * 150}ms` }">
            <div class="lucky-icon">
              <van-icon :name="element.icon" :color="element.color" size="24" />
            </div>
            <div class="lucky-content">
              <div class="lucky-label">{{ element.label }}</div>
              <div class="lucky-value" :style="{ color: element.color }">{{ element.value }}</div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 运势建议 - 折叠面板 -->
      <div class="advice-section" :class="{ 'animate-in': showContent }">
        <h3 class="section-title">{{ $t('result.advice') }}</h3>
        <van-collapse v-model="activeAdvice" accordion>
          <van-collapse-item 
            v-for="(advice, key, index) in getFilteredAdvice()" 
            :key="key"
            :name="key"
            :title="$t(`result.${key}`)"
            :icon="getAdviceIcon(key)"
          >
            <div class="advice-content">
              <p class="advice-text">{{ advice }}</p>
              <div class="advice-tags">
                <van-tag 
                  v-for="tag in getAdviceTags(key)" 
                  :key="tag"
                  type="primary"
                  size="small"
                  plain
                >
                  {{ tag }}
                </van-tag>
              </div>
            </div>
          </van-collapse-item>
        </van-collapse>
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
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import { showToast } from 'vant'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

// 响应式数据
const loading = ref(true)
const fortuneData = ref(null)
const showContent = ref(false)

// 动画相关
const animatedOverallScore = ref(0)
const animatedScores = ref({})
const activeAdvice = ref(['overall']) // 默认展开总体建议

// 数据处理方法
const getFilteredScores = () => {
  if (!fortuneData.value?.scores) return {}
  
  const { overall, ...otherScores } = fortuneData.value.scores
  return otherScores
}

const getFilteredAdvice = () => {
  if (!fortuneData.value?.advice) return {}
  
  return fortuneData.value.advice
}

const getOverallAdvice = () => {
  return fortuneData.value?.advice?.overall || fortuneData.value?.summary || ''
}

// 获取分数对应的颜色
const getScoreColor = (score) => {
  if (score >= 80) return 'linear-gradient(135deg, #52c41a 0%, #73d13d 100%)'
  if (score >= 60) return 'linear-gradient(135deg, #faad14 0%, #ffc53d 100%)'
  if (score >= 40) return 'linear-gradient(135deg, #fa8c16 0%, #ffab00 100%)'
  return 'linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)'
}

// 获取幸运元素数据
const getLuckyElements = () => {
  if (!fortuneData.value?.luckyElements) return []
  
  const elements = []
  const lucky = fortuneData.value.luckyElements
  
  if (lucky.color) {
    elements.push({
      type: 'color',
      label: t('fortune.luckyColor'),
      value: lucky.color,
      icon: 'brush-o',
      color: lucky.color
    })
  }
  
  if (lucky.numbers && lucky.numbers.length) {
    elements.push({
      type: 'numbers',
      label: t('fortune.luckyNumbers'),
      value: lucky.numbers.join(', '),
      icon: 'medal-o',
      color: '#667eea'
    })
  }
  
  if (lucky.direction) {
    elements.push({
      type: 'direction',
      label: t('fortune.luckyDirection'),
      value: lucky.direction,
      icon: 'location-o',
      color: '#52c41a'
    })
  }
  
  return elements
}

// 获取建议图标
const getAdviceIcon = (key) => {
  const iconMap = {
    overall: 'star-o',
    love: 'like-o',
    career: 'shop-o',
    wealth: 'gold-coin-o',
    health: 'medic-o'
  }
  return iconMap[key] || 'info-o'
}

// 获取建议标签
const getAdviceTags = (key) => {
  const tagMap = {
    overall: ['综合', '总体'],
    love: ['感情', '爱情', '人际'],
    career: ['事业', '工作', '发展'],
    wealth: ['财运', '投资', '理财'],
    health: ['健康', '养生', '运动']
  }
  return tagMap[key] || []
}

// 格式化方法
const formatBirthday = (birthday) => {
  return dayjs(birthday).format('YYYY年MM月DD日')
}

const formatTime = (timestamp) => {
  return dayjs(timestamp).format('YYYY-MM-DD HH:mm')
}

const fortuneId = computed(() => route.params.fortuneId as string)

// 运势数据
const fortuneDataComputed = computed(() => {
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
  console.log('🔍 Result页面加载，fortuneId:', fortuneId.value)
  console.log('🔍 当前运势数据:', fortuneStore.currentFortune)
  console.log('🔍 历史记录:', fortuneStore.history)
  
  // 首先尝试使用当前运势数据
  if (fortuneStore.currentFortune && fortuneStore.currentFortune.id === fortuneId.value) {
    console.log('✅ 使用当前运势数据')
    console.log('📊 数据结构检查:', {
      hasScores: !!fortuneStore.currentFortune.scores,
      hasUserInfo: !!fortuneStore.currentFortune.userInfo,
      hasAdvice: !!fortuneStore.currentFortune.advice,
      userInfo: fortuneStore.currentFortune.userInfo,
      scores: fortuneStore.currentFortune.scores
    })
    fortuneData.value = fortuneStore.currentFortune
    initializeAnimations()
    return
  }
  
  // 然后尝试从历史记录中查找
  const historyData = fortuneStore.history.find(f => f.id === fortuneId.value)
  if (historyData) {
    console.log('✅ 从历史记录中找到数据')
    console.log('📊 历史数据结构检查:', {
      hasScores: !!historyData.scores,
      hasUserInfo: !!historyData.userInfo,
      hasAdvice: !!historyData.advice
    })
    fortuneData.value = historyData
    initializeAnimations()
    return
  }
  
  // 如果都没有找到，显示错误
  console.log('❌ 未找到运势数据')
  loading.value = false
})

// 初始化动画
const initializeAnimations = () => {
  loading.value = false
  
  nextTick(() => {
    // 延迟显示内容以创建动画效果
    setTimeout(() => {
      showContent.value = true
    }, 300)
    
    // 初始化分数动画
    if (fortuneData.value?.scores) {
      const scores = fortuneData.value.scores
      
      // 初始化动画分数
      Object.keys(scores).forEach(key => {
        animatedScores.value[key] = 0
      })
      
      // 延迟启动分数动画
      setTimeout(() => {
        animatedOverallScore.value = scores.overall || 0
        
        Object.keys(scores).forEach(key => {
          if (key !== 'overall') {
            setTimeout(() => {
              animatedScores.value[key] = scores[key] || 0
            }, Math.random() * 1000) // 随机延迟
          }
        })
      }, 800)
    }
  })
}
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

.user-info-card {
  display: flex;
  align-items: center;
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.8s ease-out forwards;
}

.user-info-card.animate-in {
  opacity: 1;
  transform: translateY(0);
}

.user-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background-color: #f0f4ff;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 15px;
}

.user-details {
  flex: 1;
}

.user-name {
  font-size: 1.4rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.user-meta {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 4px;
}

.calculation-time {
  font-size: 0.8rem;
  color: #999;
}

.overall-section {
  text-align: center;
  color: white;
  margin-bottom: 30px;
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.8s ease-out forwards 0.2s;
}

.overall-section.animate-in {
  opacity: 1;
  transform: translateY(0);
}

.overall-circle {
  margin-bottom: 15px;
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
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.8s ease-out forwards 0.4s;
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
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 20px;
}

.score-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.6s ease-out forwards;
}

.score-item.animate-in {
  opacity: 1;
  transform: translateY(0);
}

.score-item:nth-child(1) { animation-delay: 0.1s; }
.score-item:nth-child(2) { animation-delay: 0.2s; }
.score-item:nth-child(3) { animation-delay: 0.3s; }
.score-item:nth-child(4) { animation-delay: 0.4s; }
.score-item:nth-child(5) { animation-delay: 0.5s; }
.score-item:nth-child(6) { animation-delay: 0.6s; }
.score-item:nth-child(7) { animation-delay: 0.7s; }
.score-item:nth-child(8) { animation-delay: 0.8s; }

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
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 16px;
}

.lucky-card {
  display: flex;
  align-items: center;
  background: #f8f9ff;
  border-radius: 12px;
  padding: 16px;
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.6s ease-out forwards;
}

.lucky-card.animate-in {
  opacity: 1;
  transform: translateY(0);
}

.lucky-card:nth-child(1) { animation-delay: 0.1s; }
.lucky-card:nth-child(2) { animation-delay: 0.2s; }
.lucky-card:nth-child(3) { animation-delay: 0.3s; }
.lucky-card:nth-child(4) { animation-delay: 0.4s; }
.lucky-card:nth-child(5) { animation-delay: 0.5s; }
.lucky-card:nth-child(6) { animation-delay: 0.6s; }
.lucky-card:nth-child(7) { animation-delay: 0.7s; }
.lucky-card:nth-child(8) { animation-delay: 0.8s; }

.lucky-icon {
  margin-right: 12px;
}

.lucky-content {
  flex: 1;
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

.advice-section {
  opacity: 0;
  transform: translateY(20px);
  animation: fadeInUp 0.8s ease-out forwards 0.6s;
}

.advice-section.animate-in {
  opacity: 1;
  transform: translateY(0);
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

.advice-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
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

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style> 