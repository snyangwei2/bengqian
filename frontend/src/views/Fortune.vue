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
            :error="!formData.gender && hasSubmitted"
            :error-message="!formData.gender && hasSubmitted ? $t('fortune.form.genderRequired') : ''"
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
            :error="!formData.birthday && hasSubmitted"
            :error-message="!formData.birthday && hasSubmitted ? $t('fortune.form.birthdayRequired') : ''"
          />
          
          <!-- 出生时间 -->
          <van-field
            :model-value="birthtimeText"
            :label="$t('fortune.form.birthtime')"
            is-link
            readonly
            @click="showBirthtimePicker = true"
            :placeholder="$t('fortune.form.birthtimePlaceholder')"
            :error="!formData.birthtime && hasSubmitted"
            :error-message="!formData.birthtime && hasSubmitted ? $t('fortune.form.birthtimeRequired') : ''"
          />
        </div>

        <!-- 提交按钮 -->
        <div class="submit-section">
          <van-button 
            type="primary" 
            size="large" 
            native-type="submit"
            :loading="loading"
            :disabled="!isFormValid"
            class="submit-button"
            block
          >
            <van-icon name="star" />
            {{ loading ? $t('fortune.calculating') : $t('fortune.form.submit') }}
          </van-button>
          
          <!-- 表单验证提示 -->
          <div v-if="!isFormValid && hasSubmitted" class="validation-hint">
            <van-icon name="warning" color="#ff976a" />
            {{ $t('fortune.form.validationHint') }}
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
import { showToast, showLoadingToast } from 'vant'
import dayjs from 'dayjs'

const router = useRouter()
const { t } = useI18n()
const fortuneStore = useFortuneStore()

// 表单数据
const formData = ref({
  name: '',
  gender: '',
  birthday: '',
  birthtime: ''
})

// 加载状态
const loading = ref(false)
const loadingStep = ref(0)

// 表单状态
const hasSubmitted = ref(false)
const currentStep = ref(0)

// 选择器显示状态
const showGenderPicker = ref(false)
const showBirthdayPicker = ref(false)
const showBirthtimePicker = ref(false)

// 日期时间数据
const birthdayDate = ref<string[]>([])
const birthtimeDate = ref<string[]>(['12', '00'])
// 修复: van-date-picker 需要数组格式 [year, month, day]
const selectedBirthday = ref([new Date().getFullYear().toString(), (new Date().getMonth() + 1).toString().padStart(2, '0'), new Date().getDate().toString().padStart(2, '0')])
const selectedBirthtime = ref(['12', '00'])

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
         formData.value.birthtime &&
         formData.value.name.length >= 2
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
  if (!formData.value.name || !formData.value.gender || !formData.value.birthday) {
    showToast(t('fortune.form.fillRequired'))
    return
  }
  
  loading.value = true
  
  try {
    // 调用运势计算API
    const result = await fortuneStore.calculateFortune({
      name: formData.value.name,
      gender: formData.value.gender,
      birthday: formData.value.birthday,
      birthtime: formData.value.birthtime
    })
    
    if (result) {
      // 跳转到结果页面
      router.push(`/result/${result.id}`)
    }
  } catch (error: any) {
    console.error('运势计算失败:', error)
    showToast(error.message || t('fortune.form.calculateError'))
  } finally {
    loading.value = false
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