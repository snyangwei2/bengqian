<template>
  <div class="brand-logo" :class="{ 'brand-logo--small': size === 'small' }">
    <div class="logo-symbol">🔮</div>
    <div class="logo-text">
      <h1 class="brand-name">bengqian.com</h1>
      <p class="brand-tagline" v-if="showTagline">{{ tagline }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  size?: 'normal' | 'small'
  showTagline?: boolean
  tagline?: string
}

withDefaults(defineProps<Props>(), {
  size: 'normal',
  showTagline: true,
  tagline: '专业运势分析平台'
})
</script>

<style scoped>
.brand-logo {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.brand-logo--small {
  gap: 0.5rem;
}

.logo-symbol {
  font-size: 3rem;
  animation: float 3s ease-in-out infinite;
  filter: drop-shadow(0 2px 8px rgba(255, 215, 0, 0.3));
}

.brand-logo--small .logo-symbol {
  font-size: 2rem;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.logo-text {
  text-align: left;
}

.brand-name {
  font-size: 2rem;
  font-weight: bold;
  margin: 0;
  background: linear-gradient(45deg, #FFD700, #FFA500, #FF69B4);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  line-height: 1.2;
}

.brand-logo--small .brand-name {
  font-size: 1.5rem;
}

.brand-tagline {
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
  margin: 0.25rem 0 0 0;
  font-weight: 300;
}

.brand-logo--small .brand-tagline {
  font-size: 0.8rem;
}

/* 适应不同背景 */
.brand-logo.on-dark {
  color: white;
}

.brand-logo.on-light {
  color: #333;
}

.brand-logo.on-light .brand-tagline {
  color: #666;
}
</style> 