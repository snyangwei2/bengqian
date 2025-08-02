<template>
  <div class="about-page">
    <van-nav-bar :title="$t('about.title')" left-arrow @click-left="goBack" />
    
    <div class="page-content">
      <div class="about-card">
        <div class="app-logo">🔮</div>
        <h1 class="app-name">{{ $t('about.appName') }}</h1>
        <p class="app-version">{{ $t('about.version') }} {{ appVersion }}</p>
        <p class="app-desc">{{ $t('about.description') }}</p>
      </div>
      
      <van-cell-group inset>
        <van-cell :title="$t('about.website')" :value="$t('about.websiteUrl')" />
        <van-cell :title="$t('about.email')" value="contact@bengqian.com" />
        <van-cell :title="$t('about.copyright')" value="© 2024 bengqian.com" />
      </van-cell-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const { t } = useI18n()
const appVersion = '1.0.0'

function goBack() {
  router.back()
}
</script>

<style scoped>
.about-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.page-content {
  padding: 20px;
}

.about-card {
  background: white;
  border-radius: 16px;
  padding: 32px;
  text-align: center;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.app-logo {
  font-size: 4rem;
  margin-bottom: 16px;
}

.app-name {
  font-size: 1.5rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.app-version {
  color: #666;
  margin-bottom: 16px;
}

.app-desc {
  color: #666;
  line-height: 1.6;
}
</style> 