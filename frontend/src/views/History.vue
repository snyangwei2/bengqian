<template>
  <div class="history-page">
    <van-nav-bar 
      :title="$t('history.title')" 
      left-arrow 
      @click-left="goBack"
    >
      <template #right>
        <van-icon 
          v-if="historyList.length" 
          name="delete-o" 
          @click="showClearConfirm = true" 
        />
      </template>
    </van-nav-bar>
    
    <div class="page-content">
      <!-- 历史记录列表 -->
      <div v-if="historyList.length" class="history-list">
        <van-swipe-cell 
          v-for="fortune in historyList" 
          :key="fortune.id"
          class="history-item"
        >
          <div class="fortune-card" @click="viewResult(fortune.id)">
            <div class="fortune-header">
              <div class="fortune-score">{{ fortune.scores?.overall || fortune.overall }}</div>
              <div class="fortune-meta">
                <div class="fortune-date">{{ formatDate(fortune.createdAt || fortune.date) }}</div>
                <div class="fortune-time">{{ formatTime(fortune.createdAt || fortune.date) }}</div>
              </div>
            </div>
            
            <div class="fortune-content">
              <div class="fortune-name">{{ fortune.userInfo?.name || fortune.user?.name }}</div>
              <div class="fortune-summary">{{ fortune.summary }}</div>
            </div>
            
            <div class="fortune-dimensions">
              <div 
                class="dimension-item" 
                v-for="(score, key) in (fortune.scores || fortune.dimensions)" 
                :key="key"
              >
                <span class="dimension-label">{{ $t(`result.${key}`) }}</span>
                <div class="dimension-bar">
                  <div 
                    class="dimension-progress" 
                    :style="{ width: `${score}%` }"
                  ></div>
                </div>
                <span class="dimension-score">{{ score }}</span>
              </div>
            </div>
          </div>
          
          <template #right>
            <van-button 
              square 
              type="danger" 
              text="删除"
              @click="deleteItem(fortune.id)"
              class="delete-button"
            />
          </template>
        </van-swipe-cell>
      </div>
      
      <!-- 空状态 -->
      <div v-else class="empty-container">
        <van-empty 
          :description="$t('history.empty')"
          image="search"
        >
          <van-button type="primary" @click="goToFortune">
            {{ $t('history.calculateNow') }}
          </van-button>
        </van-empty>
      </div>
    </div>
    
    <!-- 清空确认对话框 -->
    <van-dialog
      v-model:show="showClearConfirm"
      :title="$t('history.clearConfirm.title')"
      :message="$t('history.clearConfirm.message')"
      show-cancel-button
      :confirm-button-text="$t('history.clearConfirm.confirm')"
      :cancel-button-text="$t('history.clearConfirm.cancel')"
      @confirm="clearAllHistory"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import { showToast, showConfirmDialog } from 'vant'
import dayjs from 'dayjs'

const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

const showClearConfirm = ref(false)

// 历史记录列表（按日期倒序）
const historyList = computed(() => {
  return [...fortuneStore.history].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )
})

// 返回上一页
function goBack() {
  router.back()
}

// 跳转到运势查询
function goToFortune() {
  router.push('/fortune')
}

// 查看结果详情
function viewResult(fortuneId: string) {
  router.push(`/result/${fortuneId}`)
}

// 格式化日期
function formatDate(date: string) {
  const fortuneDate = dayjs(date)
  const today = dayjs()
  
  if (fortuneDate.isSame(today, 'day')) {
    return t('history.today')
  } else if (fortuneDate.isSame(today.subtract(1, 'day'), 'day')) {
    return t('history.yesterday')
  } else if (fortuneDate.isSame(today, 'year')) {
    return fortuneDate.format('MM-DD')
  } else {
    return fortuneDate.format('YYYY-MM-DD')
  }
}

// 格式化时间
function formatTime(date: string) {
  return dayjs(date).format('HH:mm')
}

// 删除单条记录
async function deleteItem(fortuneId: string) {
  try {
    await showConfirmDialog({
      title: t('history.deleteConfirm.title'),
      message: t('history.deleteConfirm.message')
    })
    
    fortuneStore.removeFromHistory(fortuneId)
    showToast(t('history.deleteSuccess'))
  } catch {
    // 用户取消删除
  }
}

// 清空所有历史记录
function clearAllHistory() {
  fortuneStore.clearHistory()
  showToast(t('history.clearSuccess'))
  showClearConfirm.value = false
}
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.page-content {
  padding: 0 0 20px 0;
}

.empty-container {
  padding: 40px 20px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.history-item {
  background: white;
}

.fortune-card {
  padding: 20px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.fortune-card:active {
  background-color: #f5f5f5;
}

.fortune-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.fortune-score {
  font-size: 2.5rem;
  font-weight: bold;
  color: #667eea;
  margin-right: 20px;
  min-width: 80px;
}

.fortune-meta {
  flex: 1;
  text-align: right;
}

.fortune-date {
  font-size: 1rem;
  color: #333;
  font-weight: 500;
  margin-bottom: 4px;
}

.fortune-time {
  font-size: 0.9rem;
  color: #666;
}

.fortune-content {
  margin-bottom: 16px;
}

.fortune-name {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.fortune-summary {
  color: #666;
  line-height: 1.5;
}

.fortune-dimensions {
  display: grid;
  gap: 8px;
}

.dimension-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
}

.dimension-label {
  min-width: 50px;
  color: #666;
}

.dimension-bar {
  flex: 1;
  height: 4px;
  background: #f0f0f0;
  border-radius: 2px;
  overflow: hidden;
}

.dimension-progress {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 2px;
}

.dimension-score {
  min-width: 30px;
  color: #333;
  font-weight: 500;
  text-align: right;
}

.delete-button {
  height: 100%;
}

:deep(.van-swipe-cell__right) {
  display: flex;
  align-items: center;
}

@media (max-width: 375px) {
  .fortune-card {
    padding: 16px;
  }
  
  .fortune-score {
    font-size: 2rem;
    min-width: 60px;
    margin-right: 16px;
  }
  
  .dimension-item {
    font-size: 0.8rem;
  }
  
  .dimension-label {
    min-width: 45px;
  }
}
</style> 