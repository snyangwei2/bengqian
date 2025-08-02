<template>
  <div class="not-found-page">
    <div class="content">
      <van-empty 
        :description="$t('notFound.message')"
        image="error"
      >
        <van-button type="primary" @click="goHome">
          {{ $t('notFound.backHome') }}
        </van-button>
      </van-empty>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const { t } = useI18n()

function goHome() {
  router.push('/')
}
</script>

<style scoped>
.not-found-page {
  min-height: 100vh;
  background: #f7f8fc;
  display: flex;
  align-items: center;
  justify-content: center;
}

.content {
  padding: 40px 20px;
}
</style> 