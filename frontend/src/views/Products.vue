<template>
  <div class="products-page">
    <van-nav-bar 
      :title="$t('products.title')" 
      left-arrow 
      @click-left="goBack"
    />
    
    <!-- 加载状态 -->

    
    <div v-if="loading" class="loading-container">
      <van-loading size="24px" vertical>{{ $t('products.loading') }}</van-loading>
    </div>
    
    <!-- 推荐内容 -->
    <div v-else-if="recommendations && recommendations.length > 0" class="products-content">
      <!-- 推荐说明 -->
      <div class="intro-section">
        <h2 class="intro-title">{{ $t('products.intro.title') }}</h2>
        <p class="intro-text">{{ $t('products.intro.text') }}</p>
      </div>
      
      <!-- 商品列表 -->
      <div class="products-list">
        <div 
          class="product-card" 
          v-for="product in recommendations" 
          :key="product.id"
          @click="openProduct(product)"
        >
          <div class="product-image">
            <img 
              :src="product.image" 
              :alt="product.name"
              @error="handleImageError($event)"
              @load="handleImageLoad($event)"
            />
            <div v-if="product.discount" class="discount-badge">
              {{ product.discount }}% {{ $t('products.off') }}
            </div>
          </div>
          
          <div class="product-info">
            <h3 class="product-name">{{ product.name }}</h3>
            <p class="product-desc">{{ product.description }}</p>
            
            <div class="product-meta">
              <div class="product-category">{{ $t(`products.categories.${product.categoryKey}`) }}</div>
              <div class="product-reason">{{ product.reason }}</div>
            </div>
            
            <div class="product-price">
              <span v-if="product.originalPrice" class="original-price">
                ¥{{ product.originalPrice }}
              </span>
              <span class="current-price">¥{{ product.price }}</span>
            </div>
            
            <van-button 
              type="primary" 
              size="small" 
              round
              @click.stop="openProduct(product)"
              class="buy-button"
            >
              {{ $t('products.viewDetails') }}
            </van-button>
          </div>
        </div>
      </div>
      
      <!-- 更多推荐 -->
      <div class="more-section">
        <van-button 
          type="default" 
          size="large" 
          @click="loadMore"
          :loading="loadingMore"
          block
          round
        >
          {{ $t('products.loadMore') }}
        </van-button>
      </div>
    </div>
    
    <!-- 空状态 -->
    <div v-else class="empty-container">
      <van-empty 
        :description="$t('products.noRecommendations')"
        image="search"
      >
        <van-button type="primary" @click="goToFortune">
          {{ $t('products.calculateFirst') }}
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
import { productsApi } from '@/api/products'
import { showToast } from 'vant'
import type { ProductRecommendation } from '@/types/api'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const fortuneStore = useFortuneStore()

const loading = ref(false)
const loadingMore = ref(false)
const recommendations = ref<ProductRecommendation[]>([])

const fortuneId = computed(() => route.params.fortuneId as string)

// 调试计算属性
const debugInfo = computed(() => {
  const info = {
    loading: loading.value,
    recommendationsLength: recommendations.value?.length || 0,
    recommendationsExists: !!recommendations.value,
    shouldShowProducts: !loading.value && recommendations.value?.length > 0,
    shouldShowEmpty: !loading.value && (!recommendations.value || recommendations.value.length === 0)
  }
  console.log('🐛 调试信息:', info)
  return info
})

// 强制设置测试数据
const testRecommendations = () => {
  console.log('🧪 设置测试数据')
  recommendations.value = [
    {
      id: 'test_001',
      name: '测试商品1',
      category: '测试分类',
      price: 199,
      originalPrice: 299,
      currency: 'CNY',
      images: { thumbnail: '', medium: '', large: '' },
      description: '这是一个测试商品',
      tags: ['测试'],
      seller: { name: '测试商家', rating: 5, location: '测试地点' },
      stock: 100,
      sales: 50,
      fortuneAspects: ['test'],
      matchScore: 90,
      image: 'https://via.placeholder.com/150',
      discount: 33,
      reason: '测试推荐理由'
    }
  ]
  console.log('🧪 测试数据设置完成:', recommendations.value)
}

// 返回上一页
function goBack() {
  router.back()
}

// 跳转到运势查询
function goToFortune() {
  router.push('/fortune')
}

// 打开商品详情
function openProduct(product: ProductRecommendation) {
  if (product.link) {
    // 在新标签页打开外部链接
    window.open(product.link, '_blank')
  } else {
    showToast(t('products.linkUnavailable'))
  }
}

// 图片加载成功处理
function handleImageLoad(event: Event) {
  const img = event.target as HTMLImageElement
  console.log('✅ 图片加载成功:', img.src)
}

// 图片加载失败处理
function handleImageError(event: Event) {
  const img = event.target as HTMLImageElement
  console.warn('❌ 图片加载失败:', img.src)
  // 设置默认占位图
  img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRjVGNUY1Ii8+Cjx0ZXh0IHg9Ijc1IiB5PSI4NSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjQwIiBmaWxsPSIjQ0NDIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7wn4yfPC90ZXh0Pgo8L3N2Zz4K'
}

// 加载更多推荐
async function loadMore() {
  if (!fortuneId.value) return
  
  loadingMore.value = true
  try {
    // 这里可以实现分页加载逻辑
    showToast(t('products.noMoreProducts'))
  } catch (error: any) {
    console.error('加载更多推荐失败:', error)
    showToast(error.message || t('products.loadError'))
  } finally {
    loadingMore.value = false
  }
}

// 加载商品推荐
async function loadRecommendations() {
  if (!fortuneId.value) return
  
  loading.value = true
  try {
    const response = await productsApi.getRecommendations(fortuneId.value)
    console.log('🔍 API响应:', response)
    
    console.log('🔍 完整API响应:', response)
    console.log('🔍 response.success:', response.success)
    console.log('🔍 response.data:', response.data)
    
    // 尝试多种可能的响应格式
    let rawRecommendations = []
    
    if (response && response.data && response.data.recommendations) {
      rawRecommendations = response.data.recommendations
    } else if (response && response.recommendations) {
      rawRecommendations = response.recommendations
    } else if (Array.isArray(response)) {
      rawRecommendations = response
    } else {
      console.warn('⚠️ 无法解析API响应格式:', response)
    }
    
    console.log('📦 解析后的原始推荐数据:', rawRecommendations)
    console.log('📊 原始数据长度:', rawRecommendations.length)
    console.log('🔍 第一个商品详情:', rawRecommendations[0])
    
    if (rawRecommendations && rawRecommendations.length > 0) {
      // 分类映射表
      const categoryMap: Record<string, string> = {
        '风水摆件': 'feng_shui',
        '水晶饰品': 'crystal',
        '珠宝首饰': 'jewelry',
        '家居用品': 'home',
        '健康养生': 'health',
        '书籍文化': 'books',
        '配饰用品': 'accessories',
        '香薰用品': 'incense'
      }
      
      recommendations.value = rawRecommendations.map((item: any) => ({
        ...item,
        // 转换图片字段
        image: item.images?.thumbnail || item.images?.medium || '',
        // 计算折扣百分比
        discount: item.originalPrice && item.price 
          ? Math.round((1 - item.price / item.originalPrice) * 100)
          : 0,
        // 转换推荐理由字段
        reason: item.recommendReason || `匹配度 ${item.matchScore}%`,
        // 转换分类字段为翻译键
        categoryKey: categoryMap[item.category] || 'accessories'
      }))
      
      console.log('✅ 转换后的推荐数据:', recommendations.value)
      console.log('📊 转换后数据长度:', recommendations.value.length)
      console.log('🎯 recommendations.value?.length:', recommendations.value?.length)
    } else {
      console.warn('⚠️ 没有找到有效的推荐数据')
      recommendations.value = []
    }
  } catch (error: any) {
    console.error('❌ 加载商品推荐失败:', error)
    showToast(error.message || t('products.loadError'))
  } finally {
    loading.value = false
  }
}

// 组件挂载时加载数据
onMounted(async () => {
  console.log('🚀 Products页面开始挂载')
  console.log('📋 当前路由参数:', route.params)
  console.log('🆔 fortuneId:', fortuneId.value)
  
  // 强制重新加载翻译数据
  try {
    const { i18nUtils } = await import('@/i18n')
    console.log('🔄 强制重新加载翻译数据...')
    await i18nUtils.switchLanguage(locale.value)
    console.log('✅ 翻译数据重新加载完成')
  } catch (error) {
    console.warn('⚠️ 翻译数据加载失败:', error)
  }
  
  if (fortuneId.value) {
    console.log('✅ 有fortuneId，开始加载推荐数据')
    // 恢复真实API调用
    loadRecommendations()
  } else {
    console.log('❌ 没有fortuneId，尝试使用当前运势')
    // 如果没有fortuneId，尝试使用当前运势
    const currentFortune = fortuneStore.currentFortune
    console.log('🔮 当前运势:', currentFortune)
    if (currentFortune) {
      router.replace(`/products/${currentFortune.id}`)
    } else {
      console.log('❌ 也没有当前运势数据')
    }
  }
})
</script>

<style scoped>
.products-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 50vh;
}

.empty-container {
  padding: 40px 20px;
}

.products-content {
  padding: 20px;
  padding-bottom: 40px;
}

.intro-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 24px;
  border-radius: 16px;
  margin-bottom: 24px;
  text-align: center;
}

.intro-title {
  font-size: 1.3rem;
  font-weight: bold;
  margin-bottom: 12px;
}

.intro-text {
  opacity: 0.9;
  line-height: 1.6;
}

.products-list {
  display: grid;
  gap: 20px;
}

.product-card {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.product-image {
  position: relative;
  height: 200px;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.discount-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: #ff4757;
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: bold;
}

.product-info {
  padding: 20px;
}

.product-name {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.product-desc {
  color: #666;
  line-height: 1.5;
  margin-bottom: 12px;
}

.product-meta {
  margin-bottom: 16px;
}

.product-category {
  display: inline-block;
  background: #f0f0f0;
  color: #666;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  margin-bottom: 8px;
}

.product-reason {
  font-size: 0.9rem;
  color: #667eea;
  font-weight: 500;
}

.product-price {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.original-price {
  color: #999;
  text-decoration: line-through;
  font-size: 0.9rem;
}

.current-price {
  color: #ff4757;
  font-size: 1.2rem;
  font-weight: bold;
}

.buy-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.more-section {
  margin-top: 24px;
}

@media (max-width: 768px) {
  .products-content {
    padding: 16px;
  }
  
  .intro-section {
    padding: 20px;
  }
  
  .product-info {
    padding: 16px;
  }
  
  .product-image {
    height: 160px;
  }
}

@media (min-width: 768px) {
  .products-list {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style> 