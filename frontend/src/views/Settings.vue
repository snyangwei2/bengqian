<template>
  <div class="settings-page">
    <van-nav-bar 
      :title="$t('settings.title')" 
      left-arrow 
      @click-left="goBack"
    />
    
    <div class="page-content">
      <!-- 语言设置 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.language.title') }}</div>
        <van-cell-group inset>
          <van-cell
            :title="$t('settings.language.current')"
            :value="currentLanguageText"
            is-link
            @click="showLanguagePicker = true"
          >
            <template #icon>
              <van-icon name="globe-o" class="setting-icon" />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 通知设置 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.notifications.title') }}</div>
        <van-cell-group inset>
          <van-cell :title="$t('settings.notifications.daily')">
            <template #icon>
              <van-icon name="bell-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.dailyNotification" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
          
          <van-cell :title="$t('settings.notifications.reminders')">
            <template #icon>
              <van-icon name="clock-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.reminderNotification" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 隐私设置 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.privacy.title') }}</div>
        <van-cell-group inset>
          <van-cell :title="$t('settings.privacy.saveHistory')">
            <template #icon>
              <van-icon name="shield-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.saveHistory" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
          
          <van-cell :title="$t('settings.privacy.analytics')">
            <template #icon>
              <van-icon name="bar-chart-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.allowAnalytics" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 显示设置 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.display.title') }}</div>
        <van-cell-group inset>
          <van-cell :title="$t('settings.display.theme')">
            <template #icon>
              <van-icon name="photo-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.darkMode" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
          
          <van-cell :title="$t('settings.display.animations')">
            <template #icon>
              <van-icon name="play-circle-o" class="setting-icon" />
            </template>
            <template #right-icon>
              <van-switch 
                v-model="settings.enableAnimations" 
                @change="updateSettings"
              />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 数据管理 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.data.title') }}</div>
        <van-cell-group inset>
          <van-cell
            :title="$t('settings.data.export')"
            :label="$t('settings.data.exportDesc')"
            is-link
            @click="exportData"
          >
            <template #icon>
              <van-icon name="down" class="setting-icon" />
            </template>
          </van-cell>
          
          <van-cell
            :title="$t('settings.data.clear')"
            :label="$t('settings.data.clearDesc')"
            is-link
            @click="showClearConfirm = true"
          >
            <template #icon>
              <van-icon name="delete-o" class="setting-icon danger" />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
      
      <!-- 关于 -->
      <div class="setting-group">
        <div class="group-title">{{ $t('settings.about.title') }}</div>
        <van-cell-group inset>
          <van-cell
            :title="$t('settings.about.version')"
            :value="appVersion"
          >
            <template #icon>
              <van-icon name="info-o" class="setting-icon" />
            </template>
          </van-cell>
          
          <van-cell
            :title="$t('settings.about.feedback')"
            is-link
            @click="openFeedback"
          >
            <template #icon>
              <van-icon name="chat-o" class="setting-icon" />
            </template>
          </van-cell>
        </van-cell-group>
      </div>
    </div>
    
    <!-- 语言选择器 -->
    <van-popup v-model:show="showLanguagePicker" position="bottom">
      <van-picker
        :columns="languageOptions"
        @confirm="onLanguageConfirm"
        @cancel="showLanguagePicker = false"
      />
    </van-popup>
    
    <!-- 清除数据确认对话框 -->
    <van-dialog
      v-model:show="showClearConfirm"
      :title="$t('settings.data.clearConfirm.title')"
      :message="$t('settings.data.clearConfirm.message')"
      show-cancel-button
      :confirm-button-text="$t('settings.data.clearConfirm.confirm')"
      :cancel-button-text="$t('settings.data.clearConfirm.cancel')"
      @confirm="clearAllData"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { useFortuneStore } from '@/stores/fortune'
import { showToast } from 'vant'
import dayjs from 'dayjs'

const router = useRouter()
const { t, locale } = useI18n()
const appStore = useAppStore()
const fortuneStore = useFortuneStore()

// 设置数据
const settings = ref({
  dailyNotification: false,
  reminderNotification: true,
  saveHistory: true,
  allowAnalytics: false,
  darkMode: false,
  enableAnimations: true
})

// UI状态
const showLanguagePicker = ref(false)
const showClearConfirm = ref(false)

// 语言选项
const languageOptions = [
  { text: '简体中文', value: 'zh-CN' },
  { text: '繁體中文', value: 'zh-TW' },
  { text: 'English', value: 'en-US' }
]

// 当前语言显示文本
const currentLanguageText = computed(() => {
  const option = languageOptions.find(item => item.value === locale.value)
  return option ? option.text : '简体中文'
})

// 应用版本
const appVersion = computed(() => appStore.version || '1.0.0')

// 返回上一页
function goBack() {
  router.back()
}

// 语言选择确认
function onLanguageConfirm({ selectedValues }: any) {
  const newLanguage = selectedValues[0]
  appStore.switchLanguage(newLanguage)
  showLanguagePicker.value = false
  showToast(t('settings.language.changed'))
}

// 更新设置
function updateSettings() {
  // 保存设置到本地存储
  localStorage.setItem('bengqian-settings', JSON.stringify(settings.value))
  showToast(t('settings.saved'))
  
  // 如果禁用了历史记录保存，清除现有历史记录
  if (!settings.value.saveHistory) {
    fortuneStore.clearHistory()
  }
}

// 导出数据
function exportData() {
  try {
    const data = {
      exportTime: new Date().toISOString(),
      settings: settings.value,
      history: fortuneStore.history,
      appInfo: {
        version: appVersion.value,
        language: locale.value
      }
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { 
      type: 'application/json' 
    })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `bengqian-backup-${dayjs().format('YYYY-MM-DD-HHmm')}.json`
    a.click()
    
    URL.revokeObjectURL(url)
    showToast(t('settings.data.exportSuccess'))
  } catch (error) {
    console.error('导出数据失败:', error)
    showToast(t('settings.data.exportFailed'))
  }
}

// 清除所有数据
function clearAllData() {
  try {
    // 清除历史记录
    fortuneStore.clearHistory()
    
    // 重置设置为默认值
    settings.value = {
      dailyNotification: false,
      reminderNotification: true,
      saveHistory: true,
      allowAnalytics: false,
      darkMode: false,
      enableAnimations: true
    }
    
    // 清除本地存储
    localStorage.removeItem('bengqian-settings')
    localStorage.removeItem('bengqian-fortune-history')
    
    showToast(t('settings.data.clearSuccess'))
    showClearConfirm.value = false
  } catch (error) {
    console.error('清除数据失败:', error)
    showToast(t('settings.data.clearFailed'))
  }
}

// 打开反馈
function openFeedback() {
  // 这里可以集成反馈系统，比如打开邮件客户端或反馈表单
  const email = 'feedback@bengqian.com'
  const subject = `${t('settings.about.feedback')} - ${appVersion.value}`
  const body = `${t('settings.about.feedbackTemplate')}`
  
  const mailtoUrl = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  window.open(mailtoUrl)
}

// 组件挂载时加载设置
onMounted(() => {
  try {
    const savedSettings = localStorage.getItem('bengqian-settings')
    if (savedSettings) {
      settings.value = { ...settings.value, ...JSON.parse(savedSettings) }
    }
  } catch (error) {
    console.error('加载设置失败:', error)
  }
})
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.page-content {
  padding: 20px 0;
  padding-bottom: 40px;
}

.setting-group {
  margin-bottom: 20px;
}

.group-title {
  font-size: 0.9rem;
  color: #666;
  padding: 0 20px 8px 20px;
  font-weight: 500;
}

.setting-icon {
  color: #667eea;
  margin-right: 12px;
}

.setting-icon.danger {
  color: #ff4757;
}

:deep(.van-cell__title) {
  font-weight: 500;
}

:deep(.van-cell__label) {
  margin-top: 4px;
  line-height: 1.4;
}

:deep(.van-switch--on) {
  background-color: #667eea;
}

:deep(.van-popup) {
  border-radius: 12px 12px 0 0;
}

:deep(.van-picker__toolbar) {
  padding: 16px;
}

:deep(.van-picker__confirm) {
  color: #667eea;
  font-weight: 600;
}

@media (max-width: 375px) {
  .group-title {
    padding: 0 16px 8px 16px;
  }
}
</style> 