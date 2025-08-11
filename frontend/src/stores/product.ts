import { defineStore } from 'pinia'
import { ref, computed, readonly, watch } from 'vue'
import type { 
  ProductState,
  ProductCategory,
  CartItem,
  ProductFilters,
  PaginationState,
  Product,
  Language
} from './types'
import { productsApi } from '@/api'
import { useUserStore } from './user'

export const useProductStore = defineStore('product', () => {
  // 状态
  const products = ref<Product[]>([])
  const categories = ref<ProductCategory[]>([])
  const currentProduct = ref<Product | null>(null)
  const favorites = ref<string[]>([])
  const cart = ref<CartItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  
  // 筛选和分页状态
  const filters = ref<ProductFilters>({
    category: undefined,
    priceRange: undefined,
    fortuneAspects: undefined,
    minRating: undefined,
    inStock: true
  })
  
  const pagination = ref<PaginationState>({
    page: 1,
    limit: 20,
    total: 0,
    hasMore: false
  })

  // 计算属性
  const filteredProducts = computed(() => {
    let result = products.value

    // 按分类筛选
    if (filters.value.category) {
      result = result.filter(p => p.category === filters.value.category)
    }

    // 按价格范围筛选
    if (filters.value.priceRange) {
      const [min, max] = filters.value.priceRange
      result = result.filter(p => p.price >= min && p.price <= max)
    }

    // 按运势维度筛选
    if (filters.value.fortuneAspects && filters.value.fortuneAspects.length > 0) {
      result = result.filter(p => 
        p.fortuneAspects.some(aspect => filters.value.fortuneAspects!.includes(aspect))
      )
    }

    // 按评分筛选
    if (filters.value.minRating) {
      result = result.filter(p => p.seller.rating >= filters.value.minRating!)
    }

    // 按库存筛选
    if (filters.value.inStock) {
      result = result.filter(p => p.stock > 0)
    }

    return result
  })

  const favoriteProducts = computed(() => {
    return products.value.filter(p => favorites.value.includes(p.id))
  })

  const cartTotal = computed(() => {
    return cart.value.reduce((total, item) => {
      const product = products.value.find(p => p.id === item.productId)
      return total + (product ? product.price * item.quantity : 0)
    }, 0)
  })

  const cartItemCount = computed(() => {
    return cart.value.reduce((count, item) => count + item.quantity, 0)
  })

  const isLoading = computed(() => loading.value)
  const hasError = computed(() => !!error.value)

  // 方法
  async function fetchProducts(options?: {
    category?: string
    page?: number
    limit?: number
    language?: Language
  }) {
    try {
      loading.value = true
      error.value = null

      console.log('🛍️ 获取商品列表...', options)

      const result = await productsApi.getProducts({
        category: options?.category,
        page: options?.page || pagination.value.page,
        limit: options?.limit || pagination.value.limit,
        language: options?.language
      })

      // 更新商品列表
      if (options?.page === 1 || !options?.page) {
        products.value = result.products
      } else {
        products.value = [...products.value, ...result.products]
      }

      // 更新分页信息
      pagination.value = {
        page: result.pagination.page,
        limit: result.pagination.limit,
        total: result.pagination.total,
        hasMore: result.pagination.hasMore
      }

      console.log(`✅ 获取到 ${result.products.length} 个商品`)
      return result

    } catch (err) {
      const message = err instanceof Error ? err.message : '获取商品失败'
      error.value = message
      console.error('❌ 获取商品失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchCategories(language?: Language) {
    try {
      loading.value = true
      error.value = null

      console.log('📂 获取商品分类...', language)

      const result = await productsApi.getCategories(language)
      categories.value = result.categories

      console.log(`✅ 获取到 ${result.categories.length} 个分类`)
      return result

    } catch (err) {
      const message = err instanceof Error ? err.message : '获取分类失败'
      error.value = message
      console.error('❌ 获取分类失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchProductById(productId: string, language?: Language) {
    try {
      loading.value = true
      error.value = null

      console.log('🔍 获取商品详情...', productId)

      const product = await productsApi.getProductById(productId, language)
      currentProduct.value = product

      // 如果商品不在列表中，添加到列表
      const existingIndex = products.value.findIndex(p => p.id === productId)
      if (existingIndex === -1) {
        products.value.unshift(product)
      } else {
        products.value[existingIndex] = product
      }

      console.log('✅ 商品详情获取完成:', product.name)
      return product

    } catch (err) {
      const message = err instanceof Error ? err.message : '获取商品详情失败'
      error.value = message
      console.error('❌ 获取商品详情失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function searchProducts(query: string, options?: {
    category?: string
    language?: Language
  }) {
    try {
      loading.value = true
      error.value = null

      console.log('🔍 搜索商品...', query, options)

      const result = await productsApi.searchProducts(query, options)
      products.value = result.products

      // 重置分页
      pagination.value = {
        page: 1,
        limit: 20,
        total: result.total,
        hasMore: result.total > 20
      }

      console.log(`✅ 搜索到 ${result.products.length} 个商品`)
      return result

    } catch (err) {
      const message = err instanceof Error ? err.message : '搜索商品失败'
      error.value = message
      console.error('❌ 搜索商品失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  // 收藏管理
  function addToFavorites(productId: string) {
    if (!favorites.value.includes(productId)) {
      favorites.value.push(productId)
      saveFavoritesToStorage()
      
      // 同步到用户Store
      const userStore = useUserStore()
      userStore.addFavoriteProduct(productId)
      
      console.log('💖 添加到收藏:', productId)
    }
  }

  function removeFromFavorites(productId: string) {
    const index = favorites.value.indexOf(productId)
    if (index > -1) {
      favorites.value.splice(index, 1)
      saveFavoritesToStorage()
      
      // 同步到用户Store
      const userStore = useUserStore()
      userStore.removeFavoriteProduct(productId)
      
      console.log('💔 从收藏移除:', productId)
    }
  }

  function toggleFavorite(productId: string) {
    if (favorites.value.includes(productId)) {
      removeFromFavorites(productId)
    } else {
      addToFavorites(productId)
    }
  }

  function isFavorite(productId: string): boolean {
    return favorites.value.includes(productId)
  }

  // 购物车管理
  function addToCart(productId: string, quantity: number = 1) {
    const existingItem = cart.value.find(item => item.productId === productId)
    
    if (existingItem) {
      existingItem.quantity += quantity
    } else {
      cart.value.push({
        productId,
        quantity,
        addedAt: new Date().toISOString()
      })
    }
    
    saveCartToStorage()
    console.log('🛒 添加到购物车:', productId, 'x', quantity)
  }

  function removeFromCart(productId: string) {
    const index = cart.value.findIndex(item => item.productId === productId)
    if (index > -1) {
      cart.value.splice(index, 1)
      saveCartToStorage()
      console.log('🗑️ 从购物车移除:', productId)
    }
  }

  function updateCartQuantity(productId: string, quantity: number) {
    const item = cart.value.find(item => item.productId === productId)
    if (item) {
      if (quantity <= 0) {
        removeFromCart(productId)
      } else {
        item.quantity = quantity
        saveCartToStorage()
      }
    }
  }

  function clearCart() {
    cart.value = []
    localStorage.removeItem('bengqian-cart')
    console.log('🧹 清空购物车')
  }

  function getCartItem(productId: string): CartItem | null {
    return cart.value.find(item => item.productId === productId) || null
  }

  // 筛选管理
  function updateFilters(newFilters: Partial<ProductFilters>) {
    filters.value = { ...filters.value, ...newFilters }
    console.log('🔍 更新筛选条件:', newFilters)
  }

  function resetFilters() {
    filters.value = {
      category: undefined,
      priceRange: undefined,
      fortuneAspects: undefined,
      minRating: undefined,
      inStock: true
    }
    console.log('🔄 重置筛选条件')
  }

  // 分页管理
  async function loadMore() {
    if (!pagination.value.hasMore || loading.value) return

    await fetchProducts({
      page: pagination.value.page + 1,
      limit: pagination.value.limit
    })
  }

  function resetPagination() {
    pagination.value = {
      page: 1,
      limit: 20,
      total: 0,
      hasMore: false
    }
  }

  // 数据持久化
  function saveFavoritesToStorage() {
    try {
      localStorage.setItem('bengqian-favorites', JSON.stringify(favorites.value))
    } catch (err) {
      console.warn('保存收藏到本地存储失败:', err)
    }
  }

  function loadFavoritesFromStorage() {
    try {
      const saved = localStorage.getItem('bengqian-favorites')
      if (saved) {
        favorites.value = JSON.parse(saved)
      }
    } catch (err) {
      console.warn('从本地存储加载收藏失败:', err)
    }
  }

  function saveCartToStorage() {
    try {
      localStorage.setItem('bengqian-cart', JSON.stringify(cart.value))
    } catch (err) {
      console.warn('保存购物车到本地存储失败:', err)
    }
  }

  function loadCartFromStorage() {
    try {
      const saved = localStorage.getItem('bengqian-cart')
      if (saved) {
        cart.value = JSON.parse(saved)
      }
    } catch (err) {
      console.warn('从本地存储加载购物车失败:', err)
    }
  }

  // 工具方法
  function setCurrentProduct(product: Product | null) {
    currentProduct.value = product
  }

  function setError(errorMessage: string | null) {
    error.value = errorMessage
  }

  function clearError() {
    error.value = null
  }

  function reset() {
    products.value = []
    categories.value = []
    currentProduct.value = null
    favorites.value = []
    cart.value = []
    loading.value = false
    error.value = null
    resetFilters()
    resetPagination()
  }

  // 初始化时加载本地数据
  loadFavoritesFromStorage()
  loadCartFromStorage()

  // 监听用户Store的收藏变化
  const userStore = useUserStore()
  watch(
    () => userStore.profile?.favoriteProducts,
    (newFavorites) => {
      if (newFavorites && Array.isArray(newFavorites)) {
        favorites.value = [...newFavorites]
        saveFavoritesToStorage()
      }
    },
    { deep: true }
  )

  return {
    // 状态
    products: readonly(products),
    categories: readonly(categories),
    currentProduct: readonly(currentProduct),
    favorites: readonly(favorites),
    cart: readonly(cart),
    loading: readonly(loading),
    error: readonly(error),
    filters: readonly(filters),
    pagination: readonly(pagination),
    
    // 计算属性
    filteredProducts,
    favoriteProducts,
    cartTotal,
    cartItemCount,
    isLoading,
    hasError,
    
    // 方法
    fetchProducts,
    fetchCategories,
    fetchProductById,
    searchProducts,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorite,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    getCartItem,
    updateFilters,
    resetFilters,
    loadMore,
    resetPagination,
    setCurrentProduct,
    setError,
    clearError,
    reset
  }
}) 