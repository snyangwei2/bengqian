<template>
  <div class="fortune-page">
    <van-nav-bar 
      :title="$t('fortune.title')" 
      left-arrow 
      @click-left="goBack"
    />
    
    <div class="page-content">
              <!-- 表单提示 -->
        <div class="form-tip">
          <van-icon name="info" />
          {{ $t('fortune.form.tip') }}
        </div>

      <!-- 表单区域 -->
      <van-form @submit="onSubmit" class="fortune-form" ref="formRef">
        <!-- 加载状态遮罩 -->
        <van-overlay :show="loading" class="loading-overlay">
          <div class="loading-content">
            <van-loading size="24px" vertical color="#667eea">
              {{ currentLoadingStep }}
            </van-loading>
            <div class="loading-progress">
              <van-progress 
                :percentage="loadingProgress" 
                color="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                stroke-width="4"
              />
            </div>
          </div>
        </van-overlay>

        <div class="form-section">
          <h2 class="section-title">{{ $t('fortune.form.personalInfo') }}</h2>
          
          <!-- 姓名 -->
          <van-field
            v-model="formData.name"
            :label="$t('fortune.form.name')"
            :placeholder="$t('fortune.form.namePlaceholder')"
            required
            :rules="nameRules"
            clearable
            maxlength="20"
            show-word-limit
            :error="nameError"
            :error-message="nameErrorMessage"
            @blur="validateName"
            @input="onNameInput"
          />
          
          <!-- 性别 -->
          <van-field
            :model-value="genderText"
            :label="$t('fortune.form.gender')"
            is-link
            readonly
            @click="showGenderPicker = true"
            :placeholder="$t('fortune.form.genderPlaceholder')"
            required
            :error="genderError"
            :error-message="genderErrorMessage"
          />
          
          <!-- 出生日期 -->
          <van-field
            :model-value="birthdayText"
            :label="$t('fortune.form.birthday')"
            is-link
            readonly
            @click="showBirthdayPicker = true"
            :placeholder="$t('fortune.form.birthdayPlaceholder')"
            required
            :error="birthdayError"
            :error-message="birthdayErrorMessage"
          />
          
          <!-- 出生时间（可选） -->
          <van-field
            :model-value="birthtimeText"
            :label="$t('fortune.form.birthtime')"
            is-link
            readonly
            @click="showBirthtimePicker = true"
            :placeholder="$t('fortune.form.birthtimePlaceholder')"
          >
            <template #right-icon>
              <van-icon name="info-o" @click="showBirthtimeInfo" />
            </template>
          </van-field>
          
          <!-- 表单提示增强 -->
          <div class="form-tips">
            <van-notice-bar
              left-icon="info-o"
              :text="$t('fortune.form.tip')"
              color="#667eea"
              background="#f0f4ff"
            />
            
            <!-- 实时验证提示 -->
            <div v-if="showValidationHints" class="validation-hints">
              <div class="hint-item" :class="{ completed: formData.name && nameValid }">
                <van-icon :name="formData.name && nameValid ? 'success' : 'info-o'" />
                {{ $t('fortune.form.nameRequired') }}
              </div>
              <div class="hint-item" :class="{ completed: formData.gender }">
                <van-icon :name="formData.gender ? 'success' : 'info-o'" />
                {{ $t('fortune.form.genderRequired') }}
              </div>
              <div class="hint-item" :class="{ completed: formData.birthday }">
                <van-icon :name="formData.birthday ? 'success' : 'info-o'" />
                {{ $t('fortune.form.birthdayRequired') }}
              </div>
            </div>
          </div>
        </div>

        <!-- 提交按钮区域 -->
        <div class="submit-section">
          <van-button 
            type="primary" 
            size="large" 
            block 
            native-type="submit"
            :loading="loading"
            :disabled="!isFormValid || loading"
            class="submit-button"
            @click="onSubmit"
          >
            <template v-if="loading">
              {{ currentLoadingStep }}
            </template>
            <template v-else>
              {{ $t('fortune.form.submit') }}
            </template>
          </van-button>
          
          <!-- 表单完成度指示器 -->
          <div class="form-progress">
            <div class="progress-text">
              {{ $t('fortune.form.completeness') }}: {{ formCompleteness }}%
            </div>
            <van-progress 
              :percentage="formCompleteness" 
              color="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
              stroke-width="3"
            />
          </div>
        </div>
      </van-form>
    </div>

    <!-- 性别选择器 -->
    <van-popup v-model:show="showGenderPicker" position="bottom">
      <van-picker
        :columns="genderOptions"
        @confirm="onGenderConfirm"
        @cancel="showGenderPicker = false"
        :title="$t('fortune.form.selectGender')"
      />
    </van-popup>

    <!-- 日期选择器 -->
    <van-popup v-model:show="showBirthdayPicker" position="bottom">
      <van-date-picker
        v-model="selectedBirthday"
        @confirm="onBirthdayConfirm"
        @cancel="showBirthdayPicker = false"
        :title="$t('fortune.form.selectBirthday')"
        :min-date="minDate"
        :max-date="maxDate"
      />
    </van-popup>

    <!-- 时间选择器 -->
    <van-popup v-model:show="showBirthtimePicker" position="bottom">
      <van-time-picker
        v-model="selectedBirthtime"
        @confirm="onBirthtimeConfirm"
        @cancel="showBirthtimePicker = false"
        :title="$t('fortune.form.selectBirthtime')"
      />
    </van-popup>

    <!-- 加载遮罩 -->
    <van-overlay :show="loading" class="loading-overlay">
      <div class="loading-content">
        <van-loading type="spinner" size="24px" color="#1989fa" />
        <p class="loading-text">{{ $t('fortune.calculatingDetail') }}</p>
        <div class="loading-steps">
          <div class="step" :class="{ active: loadingStep >= 1 }">{{ $t('fortune.loadingSteps.analyzing') }}</div>
          <div class="step" :class="{ active: loadingStep >= 2 }">{{ $t('fortune.loadingSteps.calculating') }}</div>
          <div class="step" :class="{ active: loadingStep >= 3 }">{{ $t('fortune.loadingSteps.generating') }}</div>
        </div>
      </div>
    </van-overlay>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFortuneStore } from '@/stores/fortune'
import { showToast, showLoadingToast, showDialog } from 'vant'
import dayjs from 'dayjs'

const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

// 响应式数据
const formData = ref({
  name: '',
  gender: '',
  birthday: '',
  birthtime: ''
})

const loading = ref(false)
const loadingStep = ref(0)
const hasSubmitted = ref(false)

// 新增：加载状态管理
const currentLoadingStep = ref('')
const loadingProgress = ref(0)
const showValidationHints = ref(false)

// 新增：表单验证状态
const nameError = ref(false)
const nameErrorMessage = ref('')
const nameValid = ref(false)
const genderError = ref(false)
const genderErrorMessage = ref('')
const birthdayError = ref(false)
const birthdayErrorMessage = ref('')

// Picker状态
const showGenderPicker = ref(false)
const showBirthdayPicker = ref(false)
const showBirthtimePicker = ref(false)

// 日期和时间选择器的值
const selectedBirthday = ref([
  new Date().getFullYear().toString(),
  (new Date().getMonth() + 1).toString().padStart(2, '0'),
  new Date().getDate().toString().padStart(2, '0')
])

const birthdayDate = ref([
  new Date().getFullYear().toString(),
  (new Date().getMonth() + 1).toString().padStart(2, '0'),
  new Date().getDate().toString().padStart(2, '0')
])

const birthtimeDate = ref(['12', '00'])

// 加载步骤配置
const loadingSteps = computed(() => [
  { text: t('fortune.loadingSteps.analyzing'), progress: 33 },
  { text: t('fortune.loadingSteps.calculating'), progress: 66 },
  { text: t('fortune.loadingSteps.generating'), progress: 100 }
])

// 日期范围限制
const minDate = new Date(1900, 0, 1)
const maxDate = new Date()

// 性别选项
const genderColumns = computed(() => [
  { text: t('fortune.form.male'), value: 'male' },
  { text: t('fortune.form.female'), value: 'female' }
])

const genderOptions = computed(() => genderColumns.value)

// 表单验证规则
const nameRules = [
  { required: true, message: t('fortune.form.nameRequired') },
  { min: 2, max: 20, message: t('fortune.form.nameLength') },
  { pattern: /^[\u4e00-\u9fa5a-zA-Z\s]+$/, message: t('fortune.form.namePattern') }
]

// 表单验证状态
const isFormValid = computed(() => {
  return formData.value.name && 
         formData.value.gender && 
         formData.value.birthday && 
         nameValid.value &&
         formData.value.name.length >= 2
})

// 新增：表单完成度
const formCompleteness = computed(() => {
  let completed = 0
  let total = 3 // 必填字段数量
  
  if (formData.value.name && nameValid.value) completed++
  if (formData.value.gender) completed++
  if (formData.value.birthday) completed++
  
  return Math.round((completed / total) * 100)
})

// 显示文本
const genderText = computed(() => {
  if (!formData.value.gender) return ''
  
  const option = genderColumns.value.find(item => item.value === formData.value.gender)
  return option ? option.text : formData.value.gender
})

const birthdayText = computed(() => {
  return formData.value.birthday ? dayjs(formData.value.birthday).format('YYYY-MM-DD') : ''
})

const birthtimeText = computed(() => {
  return formData.value.birthtime || ''
})

// 新增：表单验证方法
function validateName() {
  const name = formData.value.name.trim()
  
  if (!name) {
    nameError.value = true
    nameErrorMessage.value = t('fortune.form.nameRequired')
    nameValid.value = false
    return false
  }
  
  if (name.length < 2) {
    nameError.value = true
    nameErrorMessage.value = t('fortune.form.nameLength')
    nameValid.value = false
    return false
  }
  
  // 检查字符类型
  const namePattern = /^[\u4e00-\u9fa5a-zA-Z\s]+$/
  if (!namePattern.test(name)) {
    nameError.value = true
    nameErrorMessage.value = t('fortune.form.namePattern')
    nameValid.value = false
    return false
  }
  
  nameError.value = false
  nameErrorMessage.value = ''
  nameValid.value = true
  return true
}

function onNameInput() {
  // 实时验证，但不显示错误（除非已经有错误）
  if (nameError.value) {
    validateName()
  }
  
  // 显示验证提示
  showValidationHints.value = true
}

function validateGender() {
  if (!formData.value.gender) {
    genderError.value = true
    genderErrorMessage.value = t('fortune.form.genderRequired')
    return false
  }
  
  genderError.value = false
  genderErrorMessage.value = ''
  return true
}

function validateBirthday() {
  if (!formData.value.birthday) {
    birthdayError.value = true
    birthdayErrorMessage.value = t('fortune.form.birthdayRequired')
    return false
  }
  
  birthdayError.value = false
  birthdayErrorMessage.value = ''
  return true
}

// 新增：出生时间信息提示
function showBirthtimeInfo() {
  showDialog({
    title: t('fortune.form.birthtimeHelp.title'),
    message: t('fortune.form.birthtimeHelp.message'),
    confirmButtonText: t('common.confirm')
  })
}

// 新增：加载状态管理
function startLoadingSequence() {
  loading.value = true
  loadingProgress.value = 0
  
  loadingSteps.value.forEach((step, index) => {
    setTimeout(() => {
      currentLoadingStep.value = step.text
      loadingProgress.value = step.progress
    }, index * 800) // 每步间隔800ms
  })
}

// 返回上一页
function goBack() {
  router.back()
}

// 性别选择确认
function onGenderConfirm(option: any, index?: any) {
  console.log('onGenderConfirm', option, index)
  // 尝试多种可能的参数格式
  let selectedValue = null

  // 格式1: { selectedValues: ['male'] }
  if (option && option.selectedValues && Array.isArray(option.selectedValues)) {
    selectedValue = option.selectedValues[0]
  }
  // 格式2: { selectedOptions: [{ value: 'male', text: '男' }] }
  else if (option && option.selectedOptions && Array.isArray(option.selectedOptions)) {
    selectedValue = option.selectedOptions[0]?.value
  }
  // 格式3: 直接是选项对象 { value: 'male', text: '男' }
  else if (option && option.value) {
    selectedValue = option.value
  }
  // 格式4: 直接是数组 [{ value: 'male', text: '男' }]
  else if (Array.isArray(option) && option[0]) {
    selectedValue = option[0].value || option[0]
  }
  // 格式5: 直接是字符串值
  else if (typeof option === 'string') {
    selectedValue = option
  }

  console.log('selectedValue', selectedValue)

  if (selectedValue) {
    formData.value.gender = selectedValue
    // 强制触发响应式更新
    nextTick(() => {
      console.log('Gender updated to:', formData.value.gender, 'Display text:', genderText.value)
    })
  }

  showGenderPicker.value = false
}

// 生日选择确认
function onBirthdayConfirm(value: any) {
  // 修复：正确处理数组格式的日期
  let dateValue = null
  
  // 使用 selectedBirthday 的当前值（数组格式）
  if (Array.isArray(selectedBirthday.value) && selectedBirthday.value.length >= 3) {
    const [year, month, day] = selectedBirthday.value
    dateValue = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  } else if (value instanceof Date) {
    // 直接是 Date 对象
    dateValue = value
  } else if (Array.isArray(value) && value.length >= 3) {
    // 数组格式 [year, month, day] - 注意月份需要减1
    dateValue = new Date(parseInt(value[0]), parseInt(value[1]) - 1, parseInt(value[2]))
  }
  
  if (dateValue) {
    formData.value.birthday = dayjs(dateValue).format('YYYY-MM-DD')
  }
  
  showBirthdayPicker.value = false
}

// 出生时间确认
function onBirthtimeConfirm(value: any) {
  // 尝试不同的时间格式处理
  let timeValue = null
  
  if (Array.isArray(value) && value.length >= 2) {
    // 直接是数组 [hour, minute]
    timeValue = `${value[0]}:${value[1]}`
  } else if (Array.isArray(birthtimeDate.value) && birthtimeDate.value.length >= 2) {
    // 从 v-model 获取
    timeValue = `${birthtimeDate.value[0]}:${birthtimeDate.value[1]}`
  } else if (typeof value === 'string') {
    // 直接是字符串
    timeValue = value
  }
  
  if (timeValue) {
    formData.value.birthtime = timeValue
  }
  
  showBirthtimePicker.value = false
}

// 表单提交
async function onSubmit() {
  hasSubmitted.value = true
  
  // 执行所有验证
  const nameValid = validateName()
  const genderValid = validateGender()
  const birthdayValid = validateBirthday()
  
  if (!nameValid || !genderValid || !birthdayValid) {
    showToast(t('fortune.form.fillRequired'))
    return
  }
  
  // 开始加载序列
  startLoadingSequence()
  
  try {
    // 调用运势计算API
    const result = await fortuneStore.calculateFortune({
      name: formData.value.name,
      gender: formData.value.gender,
      birthday: formData.value.birthday,
      birthtime: formData.value.birthtime
    })
    
    console.log('🎯 运势计算结果:', result)
    
    if (result && result.id) {
      console.log('✅ 准备跳转到结果页面:', `/result/${result.id}`)
      
      // 确保加载动画完成
      setTimeout(() => {
        // 重置加载状态
        loading.value = false
        loadingProgress.value = 0
        currentLoadingStep.value = ''
        
        // 跳转到结果页面
        console.log('🚀 开始跳转到结果页面:', `/result/${result.id}`)
        router.push(`/result/${result.id}`)
      }, 3000) // 等待加载动画完成
    } else {
      console.error('❌ API响应格式错误:', result)
      showToast('运势计算失败，请重试')
      // 立即重置加载状态
      loading.value = false
      loadingProgress.value = 0
      currentLoadingStep.value = ''
    }
  } catch (error: any) {
    console.error('运势计算失败:', error)
    showToast(error.message || t('fortune.form.calculateError'))
    // 立即重置加载状态
    loading.value = false
    loadingProgress.value = 0
    currentLoadingStep.value = ''
  }
}

// 组件挂载时恢复表单数据
onMounted(() => {
  // 从store恢复表单数据
  const savedData = fortuneStore.formData
  if (savedData.name) {
    formData.value = { ...savedData }
  }
  
  // 初始化默认日期（今天）
  if (!birthdayDate.value.length) {
    const now = new Date()
    now.setFullYear(now.getFullYear() - 25) // 默认25岁
    birthdayDate.value = [
      now.getFullYear().toString(),
      (now.getMonth() + 1).toString().padStart(2, '0'),
      now.getDate().toString().padStart(2, '0')
    ]
  }
})
</script>

<style scoped>
.fortune-page {
  min-height: 100vh;
  background: #f7f8fc;
}

.page-content {
  padding: 20px;
}

.fortune-form {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.form-section {
  padding: 24px 16px;
}

.section-title {
  font-size: 1.2rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 24px;
  text-align: center;
}

:deep(.van-field__label) {
  color: #333;
  font-weight: 500;
}

:deep(.van-field__control) {
  color: #333;
}

:deep(.van-field__control::placeholder) {
  color: #999;
}

.submit-section {
  padding: 24px 16px;
  background: #f9f9f9;
}

.submit-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
  font-weight: 600;
}

.submit-button:active {
  transform: translateY(1px);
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

/* 新增：加载遮罩样式 */
.loading-overlay {
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.loading-content {
  text-align: center;
  padding: 32px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
}

.loading-progress {
  margin-top: 16px;
  width: 200px;
}

/* 新增：表单提示样式 */
.form-tips {
  margin-top: 20px;
}

.validation-hints {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9ff;
  border-radius: 8px;
  border-left: 4px solid #667eea;
}

.hint-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: #666;
  transition: all 0.3s ease;
}

.hint-item:last-child {
  margin-bottom: 0;
}

.hint-item.completed {
  color: #52c41a;
}

.hint-item .van-icon {
  margin-right: 8px;
  font-size: 16px;
}

/* 新增：表单进度样式 */
.form-progress {
  margin-top: 16px;
  text-align: center;
}

.progress-text {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

/* 增强：提交按钮样式 */
.submit-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
  font-weight: 600;
  transition: all 0.3s ease;
}

.submit-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(102, 126, 234, 0.4);
}

.submit-button:active {
  transform: translateY(1px);
}

.submit-button:disabled {
  opacity: 0.6;
  transform: none;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.2);
}

@media (max-width: 375px) {
  .page-content {
    padding: 12px;
  }
  
  .form-section {
    padding: 20px 12px;
  }
  
  .submit-section {
    padding: 20px 12px;
  }
}
</style> 