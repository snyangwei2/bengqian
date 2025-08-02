<template>
  <div class="home-page">
    <!-- 主视觉区域 -->
    <section class="hero-section">
      <div class="hero-background">
        <div class="cosmic-elements">
          <div class="star star-1">✨</div>
          <div class="star star-2">🌟</div>
          <div class="star star-3">⭐</div>
          <div class="constellation constellation-1"></div>
          <div class="constellation constellation-2"></div>
        </div>
      </div>
      
      <div class="hero-content">
        <div class="brand-logo">
          <div class="logo-symbol">🔮</div>
          <h1 class="brand-name">{{ $t('home.title') || 'bengqian.com' }}</h1>
        </div>
        
        <p class="hero-subtitle">{{ $t('home.subtitle') || '探索你的每日运势，发现生活的无限可能' }}</p>
        
        <div class="hero-actions">
          <van-button 
            type="primary" 
            size="large" 
            round
            @click="goToFortune"
            class="primary-cta"
          >
            <van-icon name="star" />
            {{ $t('home.startButton') || '开始测算运势' }}
          </van-button>
          
          <van-button 
            type="default" 
            size="large" 
            round
            @click="scrollToFeatures"
            class="secondary-cta"
          >
            {{ $t('home.learnMore') || '了解更多' }}
          </van-button>
        </div>
        
        <!-- 今日运势快览 -->
        <div class="today-preview" v-if="todayHighlight">
          <div class="preview-card">
            <div class="preview-icon">🌅</div>
            <div class="preview-content">
              <div class="preview-title">今日运势指数</div>
              <div class="preview-score">{{ todayHighlight.score }}/100</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 核心功能介绍 -->
    <section class="features-section" ref="featuresSection">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">{{ $t('home.features.title') || '专业运势分析' }}</h2>
          <p class="section-subtitle">融合传统命理学与现代算法，为您提供精准的运势指导</p>
        </div>
        
        <div class="features-grid">
          <div 
            class="feature-card" 
            v-for="(feature, index) in features" 
            :key="feature.key"
            :style="{ animationDelay: `${index * 0.1}s` }"
          >
            <div class="feature-icon">
              <div class="icon-bg">{{ feature.icon }}</div>
            </div>
            <h3 class="feature-title">{{ $t(`home.features.${feature.key}.title`) || feature.title }}</h3>
            <p class="feature-desc">{{ $t(`home.features.${feature.key}.desc`) || feature.desc }}</p>
            <div class="feature-highlight">{{ feature.highlight }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 运势维度说明 -->
    <section class="dimensions-section">
      <div class="container">
        <h2 class="section-title">五大运势维度</h2>
        <div class="dimensions-grid">
          <div 
            class="dimension-item" 
            v-for="dimension in dimensions" 
            :key="dimension.key"
            :style="{ '--theme-color': dimension.color }"
          >
            <div class="dimension-icon">{{ dimension.icon }}</div>
            <h3 class="dimension-name">{{ dimension.name }}</h3>
            <p class="dimension-desc">{{ dimension.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 最近记录 -->
    <section class="recent-section" v-if="recentFortunes.length">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">{{ $t('home.recent.title') || '最近的运势' }}</h2>
          <van-button type="primary" plain @click="goToHistory">
            {{ $t('home.recent.viewAll') || '查看全部' }}
          </van-button>
        </div>
        
        <div class="recent-cards">
          <div 
            class="recent-card" 
            v-for="fortune in recentFortunes.slice(0, 3)" 
            :key="fortune.id"
            @click="goToResult(fortune.id)"
          >
            <div class="card-header">
              <div class="fortune-date">{{ formatDate(fortune.date) }}</div>
              <div class="fortune-score" :class="getScoreClass(fortune.overall)">
                {{ fortune.overall }}
              </div>
            </div>
            <div class="card-content">
              <div class="fortune-summary">{{ fortune.summary }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA区域 -->
    <section class="cta-section">
      <div class="container">
        <div class="cta-content">
          <h2 class="cta-title">准备开始你的运势之旅？</h2>
          <p class="cta-subtitle">只需几分钟，获得专业的运势分析和生活指导</p>
          <van-button 
            type="primary" 
            size="large" 
            round
            @click="goToFortune"
            class="cta-button"
          >
            <van-icon name="star" />
            立即开始测算
          </van-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import dayjs from 'dayjs'

const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()
const featuresSection = ref<HTMLElement>()

// 功能特性
const features = ref([
  { 
    key: 'accurate', 
    icon: '🎯',
    title: '精准测算',
    desc: '融合生辰八字、星座学、数字命理学三大体系',
    highlight: '多算法融合'
  },
  { 
    key: 'comprehensive', 
    icon: '📊',
    title: '全面分析',
    desc: '涵盖爱情、事业、财运、健康五大人生维度',
    highlight: '五维运势'
  },
  { 
    key: 'personalized', 
    icon: '👤',
    title: '个性化定制',
    desc: '基于个人信息生成专属运势报告和建议',
    highlight: '专属定制'
  },
  { 
    key: 'intelligent', 
    icon: '🧠',
    title: '智能算法',
    desc: '采用先进算法确保结果一致性和准确性',
    highlight: 'AI驱动'
  }
])

// 运势维度
const dimensions = ref([
  { key: 'overall', name: '综合运势', icon: '🌟', color: '#FFD700', desc: '整体运势走向' },
  { key: 'love', name: '爱情运势', icon: '💕', color: '#FF69B4', desc: '感情桃花运' },
  { key: 'career', name: '事业运势', icon: '💼', color: '#4169E1', desc: '工作发展运' },
  { key: 'wealth', name: '财富运势', icon: '💰', color: '#32CD32', desc: '财运投资运' },
  { key: 'health', name: '健康运势', icon: '🍃', color: '#20B2AA', desc: '身心健康运' }
])

// 今日运势预览
const todayHighlight = ref({
  score: 85,
  trend: 'up'
})

// 最近的运势记录
const recentFortunes = computed(() => fortuneStore.history)

// 格式化日期
function formatDate(date: string) {
  return dayjs(date).format('MM月DD日')
}

// 获取分数样式类
function getScoreClass(score: number) {
  if (score >= 80) return 'score-excellent'
  if (score >= 60) return 'score-good'
  return 'score-normal'
}

// 滚动到功能介绍
function scrollToFeatures() {
  featuresSection.value?.scrollIntoView({ behavior: 'smooth' })
}

// 跳转到运势查询
function goToFortune() {
  router.push('/fortune')
}

// 跳转到历史记录
function goToHistory() {
  router.push('/history')
}

// 跳转到结果页面
function goToResult(fortuneId: string) {
  router.push(`/result/${fortuneId}`)
}

// 组件挂载时加载历史记录
onMounted(() => {
  fortuneStore.loadHistoryFromStorage()
})
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: #0f0f23;
  color: white;
  overflow-x: hidden;
}

/* 主视觉区域 */
.hero-section {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
}

.hero-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
}

.cosmic-elements {
  position: relative;
  width: 100%;
  height: 100%;
}

.star {
  position: absolute;
  font-size: 1.5rem;
  animation: twinkle 3s infinite;
}

.star-1 { top: 20%; left: 20%; animation-delay: 0s; }
.star-2 { top: 30%; right: 25%; animation-delay: 1s; }
.star-3 { bottom: 40%; left: 15%; animation-delay: 2s; }

.constellation {
  position: absolute;
  width: 100px;
  height: 100px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  animation: rotate 20s linear infinite;
}

.constellation-1 { top: 15%; right: 20%; }
.constellation-2 { bottom: 20%; left: 25%; animation-direction: reverse; }

@keyframes twinkle {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.2); }
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.hero-content {
  position: relative;
  z-index: 2;
  text-align: center;
  padding: 0 20px;
  max-width: 800px;
}

.brand-logo {
  margin-bottom: 2rem;
}

.logo-symbol {
  font-size: 4rem;
  margin-bottom: 1rem;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.brand-name {
  font-size: 3rem;
  font-weight: bold;
  margin: 0;
  background: linear-gradient(45deg, #FFD700, #FFA500, #FF69B4);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.hero-subtitle {
  font-size: 1.2rem;
  margin: 2rem 0;
  opacity: 0.9;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin: 3rem 0;
  flex-wrap: wrap;
}

.primary-cta {
  background: linear-gradient(45deg, #FF6B6B, #4ECDC4);
  border: none;
  box-shadow: 0 8px 24px rgba(255, 107, 107, 0.3);
  transform: translateY(0);
  transition: all 0.3s ease;
}

.primary-cta:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(255, 107, 107, 0.4);
}

.secondary-cta {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: white;
  backdrop-filter: blur(10px);
}

.today-preview {
  margin-top: 3rem;
}

.preview-card {
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 1rem 1.5rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.preview-icon {
  font-size: 2rem;
  margin-right: 1rem;
}

.preview-title {
  font-size: 0.9rem;
  opacity: 0.8;
  margin-bottom: 0.25rem;
}

.preview-score {
  font-size: 1.5rem;
  font-weight: bold;
  color: #FFD700;
}

/* 功能介绍区域 */
.features-section {
  background: white;
  color: #333;
  padding: 5rem 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.section-header {
  text-align: center;
  margin-bottom: 4rem;
}

.section-title {
  font-size: 2.5rem;
  font-weight: bold;
  margin-bottom: 1rem;
  background: linear-gradient(45deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.section-subtitle {
  font-size: 1.1rem;
  color: #666;
  max-width: 600px;
  margin: 0 auto;
  line-height: 1.6;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
}

.feature-card {
  text-align: center;
  padding: 2.5rem 1.5rem;
  border-radius: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  opacity: 0;
  animation: fadeInUp 0.6s ease forwards;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.feature-card:hover {
  transform: translateY(-10px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
}

.feature-icon {
  margin-bottom: 1.5rem;
}

.icon-bg {
  font-size: 3.5rem;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(45deg, #667eea, #764ba2);
  border-radius: 50%;
  margin: 0 auto;
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
}

.feature-title {
  font-size: 1.3rem;
  font-weight: bold;
  margin-bottom: 1rem;
  color: #333;
}

.feature-desc {
  color: #666;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.feature-highlight {
  display: inline-block;
  background: linear-gradient(45deg, #FF6B6B, #4ECDC4);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 500;
}

/* 运势维度区域 */
.dimensions-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 5rem 0;
  color: white;
}

.dimensions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 2rem;
}

.dimension-item {
  text-align: center;
  padding: 2rem 1rem;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
}

.dimension-item:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.15);
}

.dimension-icon {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.dimension-name {
  font-size: 1.2rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
  color: var(--theme-color, #FFD700);
}

.dimension-desc {
  font-size: 0.9rem;
  opacity: 0.8;
}

/* 最近记录区域 */
.recent-section {
  background: #f8f9fa;
  color: #333;
  padding: 5rem 0;
}

.recent-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.recent-card {
  background: white;
  border-radius: 15px;
  padding: 1.5rem;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
}

.recent-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.fortune-date {
  color: #666;
  font-size: 0.9rem;
}

.fortune-score {
  font-size: 1.5rem;
  font-weight: bold;
  padding: 0.5rem;
  border-radius: 10px;
  min-width: 60px;
  text-align: center;
}

.score-excellent {
  background: linear-gradient(45deg, #4CAF50, #8BC34A);
  color: white;
}

.score-good {
  background: linear-gradient(45deg, #FF9800, #FFC107);
  color: white;
}

.score-normal {
  background: linear-gradient(45deg, #9E9E9E, #607D8B);
  color: white;
}

.fortune-summary {
  color: #333;
  line-height: 1.5;
}

/* CTA区域 */
.cta-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 5rem 0;
  text-align: center;
  color: white;
}

.cta-content {
  max-width: 600px;
  margin: 0 auto;
}

.cta-title {
  font-size: 2.2rem;
  font-weight: bold;
  margin-bottom: 1rem;
}

.cta-subtitle {
  font-size: 1.1rem;
  margin-bottom: 2.5rem;
  opacity: 0.9;
  line-height: 1.6;
}

.cta-button {
  background: linear-gradient(45deg, #FF6B6B, #4ECDC4);
  border: none;
  box-shadow: 0 8px 24px rgba(255, 107, 107, 0.3);
  font-size: 1.1rem;
  padding: 1rem 2rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .brand-name {
    font-size: 2.2rem;
  }
  
  .hero-subtitle {
    font-size: 1rem;
  }
  
  .hero-actions {
    flex-direction: column;
    align-items: center;
  }
  
  .section-title {
    font-size: 2rem;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
  
  .dimensions-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .recent-cards {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .brand-name {
    font-size: 1.8rem;
  }
  
  .cta-title {
    font-size: 1.8rem;
  }
  
  .dimensions-grid {
    grid-template-columns: 1fr;
  }
}
</style> 