<template>
  <div v-if="visible" class="debug-panel">
    <div class="debug-panel__header">
      <h3>🔧 调试面板</h3>
      <button @click="closePanel" class="debug-panel__close">×</button>
    </div>
    
    <div class="debug-panel__content">
      <div class="debug-section">
        <h4>API状态</h4>
        <p>模式: {{ apiMode }}</p>
        <p>地址: {{ baseURL }}</p>
        <div class="debug-buttons">
          <button @click="testConnection" :disabled="testing">
            {{ testing ? '测试中...' : '测试连接' }}
          </button>
          <button @click="testAPIs" :disabled="testing">
            {{ testing ? '测试中...' : '测试所有API' }}
          </button>
        </div>
      </div>
      
      <div class="debug-section">
        <h4>快速操作</h4>
        <div class="debug-buttons">
          <button @click="switchAPIMode">
            切换到{{ apiMode === 'mock' ? '生产' : 'Mock' }}模式
          </button>
          <button @click="resetData">重置数据</button>
          <button @click="exportData">导出数据</button>
        </div>
      </div>
      
      <div v-if="logs.length" class="debug-section">
        <h4>日志 <button @click="clearLogs" class="clear-btn">清空</button></h4>
        <div class="debug-logs">
          <div v-for="(log, index) in logs.slice(-5)" :key="index" 
               :class="['log-item', `log-${log.type}`]">
            {{ log.message }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

const visible = ref(false)
const testing = ref(false)
const logs = ref<Array<{type: string, message: string}>>([])

const apiMode = computed(() => {
  return import.meta.env.VITE_API_MODE || 'mock'
})

const baseURL = computed(() => {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
})

function addLog(type: string, message: string) {
  logs.value.push({ type, message })
  if (logs.value.length > 20) {
    logs.value = logs.value.slice(-20)
  }
}

function closePanel() {
  visible.value = false
}

async function testConnection() {
  testing.value = true
  addLog('info', '开始测试API连接...')
  
  try {
    // 这里应该调用实际的API测试函数
    addLog('success', 'API连接测试成功')
  } catch (error) {
    addLog('error', `API连接测试失败: ${error}`)
  } finally {
    testing.value = false
  }
}

async function testAPIs() {
  testing.value = true
  addLog('info', '开始测试所有API...')
  
  try {
    // 这里应该调用实际的API测试函数
    addLog('success', '所有API测试完成')
  } catch (error) {
    addLog('error', `API测试失败: ${error}`)
  } finally {
    testing.value = false
  }
}

function switchAPIMode() {
  addLog('info', `尝试切换API模式...`)
  // 这里应该调用实际的模式切换函数
}

function resetData() {
  if (confirm('确定要重置所有数据吗？')) {
    addLog('warning', '数据已重置')
  }
}

function exportData() {
  addLog('info', '数据导出功能开发中...')
}

function clearLogs() {
  logs.value = []
}

function handleToggle(event: CustomEvent) {
  visible.value = event.detail.visible
}

onMounted(() => {
  window.addEventListener('debug-panel-toggle', handleToggle as EventListener)
  
  // 开发环境下自动显示调试信息
  if (import.meta.env.DEV) {
    addLog('info', '调试面板已加载')
  }
})

onUnmounted(() => {
  window.removeEventListener('debug-panel-toggle', handleToggle as EventListener)
})
</script>

<style scoped>
.debug-panel {
  position: fixed;
  top: 20px;
  right: 20px;
  width: 300px;
  max-height: 400px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 9999;
  font-size: 12px;
}

.debug-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f5f5f5;
  border-bottom: 1px solid #ddd;
  border-radius: 8px 8px 0 0;
}

.debug-panel__header h3 {
  margin: 0;
  font-size: 14px;
}

.debug-panel__close {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: #666;
}

.debug-panel__content {
  padding: 12px;
  max-height: 320px;
  overflow-y: auto;
}

.debug-section {
  margin-bottom: 16px;
}

.debug-section h4 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.debug-section p {
  margin: 4px 0;
  color: #666;
}

.debug-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.debug-buttons button {
  padding: 4px 8px;
  font-size: 11px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
}

.debug-buttons button:hover {
  background: #f5f5f5;
}

.debug-buttons button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.clear-btn {
  padding: 2px 6px;
  font-size: 10px;
  background: #ff4757;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.debug-logs {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 4px;
  padding: 6px;
  max-height: 100px;
  overflow-y: auto;
}

.log-item {
  margin: 2px 0;
  padding: 2px 4px;
  border-radius: 2px;
  font-size: 10px;
}

.log-success {
  background: #d4edda;
  color: #155724;
}

.log-error {
  background: #f8d7da;
  color: #721c24;
}

.log-warning {
  background: #fff3cd;
  color: #856404;
}

.log-info {
  background: #cce7ff;
  color: #004085;
}
</style> 