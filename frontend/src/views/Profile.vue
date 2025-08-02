<template>
  <div class="profile-page">
    <van-nav-bar 
      :title="$t('profile.title')" 
      left-arrow 
      @click-left="goBack"
    />
    
    <div class="page-content">
      <!-- 用户信息卡片 -->
      <div class="user-card">
        <div class="user-avatar">
          <van-icon name="user-o" size="40" />
        </div>
        <div class="user-info">
          <div class="user-name">{{ $t('profile.guest') }}</div>
          <div class="user-stats">
            {{ $t('profile.totalCalculations', { count: totalCalculations }) }}
          </div>
        </div>
        <div class="user-actions">
          <van-button size="small" type="primary" round>
            {{ $t('profile.login') }}
          </van-button>
        </div>
      </div>
      
      <!-- 功能菜单 -->
      <div class="menu-section">
        <van-cell-group inset>
          <van-cell
            :title="$t('profile.menu.history')"
            :label="$t('profile.menu.historyDesc')"
            is-link
            @click="goToHistory"
          >
            <template #icon>
              <van-icon name="clock-o" class="menu-icon" />
            </template>
            <template #right-icon>
              <van-badge :content="historyCount" v-if="historyCount > 0" />
            </template>
          </van-cell>
          
          <van-cell
            :title="$t('profile.menu.settings')"
            :label="$t('profile.menu.settingsDesc')"
            is-link
            @click="goToSettings"
          >
            <template #icon>
              <van-icon name="setting-o" class="menu-icon" />
            </template>
          </van-cell>
          
          <van-cell
            :title="$t('profile.menu.about')"
            :label="$t('profile.menu.aboutDesc')"
            is-link
            @click="goToAbout"
          >
            <template #icon>
              <van-icon name="info-o" class="menu-icon" />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 数据统计 -->
      <div class="stats-section">
        <div class="stats-title">{{ $t('profile.stats.title') }}</div>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ totalCalculations }}</div>
            <div class="stat-label">{{ $t('profile.stats.calculations') }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ averageScore }}</div>
            <div class="stat-label">{{ $t('profile.stats.averageScore') }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ bestScore }}</div>
            <div class="stat-label">{{ $t('profile.stats.bestScore') }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ consecutiveDays }}</div>
            <div class="stat-label">{{ $t('profile.stats.consecutive') }}</div>
          </div>
        </div>
      </div>
      
      <!-- 最近运势趋势 -->
      <div v-if="recentTrend.length" class="trend-section">
        <div class="trend-title">{{ $t('profile.trend.title') }}</div>
        <div class="trend-chart">
          <div 
            class="trend-bar" 
            v-for="(item, index) in recentTrend" 
            :key="index"
            :style="{ height: `${item.score}%` }"
          >
            <div class="trend-value">{{ item.score }}</div>
            <div class="trend-date">{{ item.date }}</div>
          </div>
        </div>
      </div>
      
      <!-- 快捷操作 -->
      <div class="actions-section">
        <van-button 
          type="primary" 
          size="large" 
          @click="goToFortune"
          block
          round
          class="primary-action"
        >
          {{ $t('profile.calculateNow') }}
        </van-button>
        
        <van-button 
          type="default" 
          size="large" 
          @click="exportData"
          block
          round
          class="secondary-action"
        >
          {{ $t('profile.exportData') }}
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import { showToast } from 'vant'
import dayjs from 'dayjs'

const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

// 历史记录数量
const historyCount = computed(() => fortuneStore.history.length)

// 总计算次数
const totalCalculations = computed(() => fortuneStore.history.length)

// 平均分数
const averageScore = computed(() => {
  const history = fortuneStore.history
  if (history.length === 0) return 0
  
  const sum = history.reduce((acc, fortune) => {
    const score = fortune.scores?.overall || fortune.overall || 0
    return acc + score
  }, 0)
  return Math.round(sum / history.length)
})

// 最高分数
const bestScore = computed(() => {
  const history = fortuneStore.history
  if (history.length === 0) return 0
  
  const scores = history.map(fortune => fortune.scores?.overall || fortune.overall || 0)
  return Math.max(...scores)
})

// 连续天数（简化计算）
const consecutiveDays = computed(() => {
  const history = fortuneStore.history
  if (history.length === 0) return 0
  
  // 简化：返回最近7天内的计算天数
  const recentDays = new Set()
  const sevenDaysAgo = dayjs().subtract(7, 'day')
  
  history.forEach(fortune => {
    const fortuneDate = dayjs(fortune.createdAt || fortune.date)
    if (fortuneDate.isAfter(sevenDaysAgo)) {
      recentDays.add(fortuneDate.format('YYYY-MM-DD'))
    }
  })
  
  return recentDays.size
})

// 最近趋势数据
const recentTrend = computed(() => {
  const history = [...fortuneStore.history]
    .sort((a, b) => new Date(a.createdAt || a.date).getTime() - new Date(b.createdAt || b.date).getTime())
    .slice(-7) // 最近7次
  
  return history.map(fortune => ({
    score: fortune.scores?.overall || fortune.overall || 0,
    date: dayjs(fortune.createdAt || fortune.date).format('MM/DD')
  }))
})

// 返回上一页
function goBack() {
  router.back()
}

// 跳转到历史记录
function goToHistory() {
  router.push('/history')
}

// 跳转到设置
function goToSettings() {
  router.push('/settings')
}

// 跳转到关于
function goToAbout() {
  router.push('/about')
}

// 跳转到运势查询
function goToFortune() {
  router.push('/fortune')
}

// 导出数据
function exportData() {
  try {
    const data = {
      exportTime: new Date().toISOString(),
      totalCalculations: totalCalculations.value,
      averageScore: averageScore.value,
      bestScore: bestScore.value,
      history: fortuneStore.history
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { 
      type: 'application/json' 
    })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `bengqian-data-${dayjs().format('YYYY-MM-DD')}.json`
    a.click()
    
    URL.revokeObjectURL(url)
    showToast(t('profile.exportSuccess'))
  } catch (error) {
    console.error('导出数据失败:', error)
    showToast(t('profile.exportFailed'))
  }
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.page-content {
  padding: 20px;
  padding-bottom: 40px;
}

.user-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 24px;
  border-radius: 16px;
  margin-bottom: 20px;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.user-avatar {
  width: 60px;
  height: 60px;
  border-radius: 30px;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.user-info {
  flex: 1;
}

.user-name {
  font-size: 1.2rem;
  font-weight: bold;
  margin-bottom: 4px;
}

.user-stats {
  font-size: 0.9rem;
  opacity: 0.9;
}

.menu-section {
  margin-bottom: 20px;
}

.menu-icon {
  color: #667eea;
  margin-right: 12px;
}

.stats-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.stats-title {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
  text-align: center;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.stat-item {
  text-align: center;
  padding: 16px;
  background: #f8f9ff;
  border-radius: 12px;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 0.9rem;
  color: #666;
}

.trend-section {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.trend-title {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
  text-align: center;
}

.trend-chart {
  display: flex;
  align-items: end;
  justify-content: space-between;
  height: 120px;
  padding: 0 8px;
}

.trend-bar {
  flex: 1;
  margin: 0 2px;
  background: linear-gradient(to top, #667eea, #764ba2);
  border-radius: 4px 4px 0 0;
  position: relative;
  min-height: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
}

.trend-value {
  position: absolute;
  top: -20px;
  font-size: 0.8rem;
  font-weight: bold;
  color: #333;
}

.trend-date {
  position: absolute;
  bottom: -25px;
  font-size: 0.7rem;
  color: #666;
}

.actions-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.primary-action {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
  font-weight: 600;
}

.secondary-action {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
}

@media (max-width: 375px) {
  .page-content {
    padding: 16px;
  }
  
  .user-card {
    padding: 20px;
  }
  
  .user-avatar {
    width: 50px;
    height: 50px;
    border-radius: 25px;
  }
  
  .stats-section,
  .trend-section {
    padding: 20px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
</style> 