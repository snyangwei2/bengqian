import { Router, Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { ValidationError, NotFoundError } from '@/middleware/errorHandler';
import { TranslationResponse, Language } from '@/types/api';
import I18nContent from '@/models/I18nContent';
import Joi from 'joi';

const router = Router();

// 翻译数据缓存
const translationCache: Map<Language, any> = new Map();

// 支持的语言
const SUPPORTED_LANGUAGES: Language[] = ['zh-CN', 'zh-TW', 'en-US'];

// 加载翻译文件
function loadTranslations(language: Language): any {
  try {
    // 从Mock数据中获取翻译（实际项目中可能从数据库或文件系统加载）
    const mockTranslations = {
      'zh-CN': {
        common: {
          loading: '加载中...',
          error: '错误',
          success: '成功',
          confirm: '确认',
          cancel: '取消',
          save: '保存',
          delete: '删除',
          edit: '编辑',
          back: '返回',
          next: '下一步',
          previous: '上一步',
          submit: '提交'
        },
        navigation: {
          home: '首页',
          fortune: '运势查询',
          products: '推荐商品',
          history: '历史记录',
          profile: '个人中心',
          settings: '设置',
          about: '关于我们'
        },
        home: {
          title: 'bengqian.com',
          subtitle: '每日运势，精准预测',
          startFortune: '开始测运势',
          todayFortune: '今日运势',
          features: {
            accurate: '精准预测',
            daily: '每日更新',
            personalized: '个性化推荐'
          }
        },
        fortune: {
          title: '运势查询',
          form: {
            name: '姓名',
            birthday: '生日',
            gender: '性别',
            male: '男',
            female: '女',
            calculate: '开始计算',
            namePlaceholder: '请输入您的姓名',
            birthdayPlaceholder: '请选择您的生日',
            genderPlaceholder: '请选择性别',
            nameRequired: '请输入姓名',
            birthdayRequired: '请选择生日',
            genderRequired: '请选择性别'
          },
          result: {
            title: '您的运势结果',
            overall: '综合运势',
            love: '爱情运势',
            career: '事业运势',
            wealth: '财运',
            health: '健康运势',
            luckyElements: '幸运元素',
            color: '幸运颜色',
            numbers: '幸运数字',
            direction: '幸运方位',
            time: '幸运时段',
            suggestions: '运势建议',
            avoid: '今日忌',
            recommend: '今日宜'
          }
        },
        products: {
          title: '推荐商品',
          loading: '加载中...',
          recommended: '推荐商品',
          noRecommendations: '暂无推荐商品',
          calculateFirst: '先去测运势',
          price: '价格',
          originalPrice: '原价',
          sales: '销量',
          stock: '库存',
          buyNow: '立即购买',
          addToCart: '加入购物车',
          viewDetails: '查看详情',
          matchScore: '匹配度',
          recommendReason: '推荐理由'
        },
        errors: {
          networkError: '网络错误，请稍后重试',
          serverError: '服务器错误',
          notFound: '未找到相关内容',
          validationError: '输入信息有误',
          unknownError: '未知错误'
        }
      },
      'zh-TW': {
        common: {
          loading: '載入中...',
          error: '錯誤',
          success: '成功',
          confirm: '確認',
          cancel: '取消',
          save: '儲存',
          delete: '刪除',
          edit: '編輯',
          back: '返回',
          next: '下一步',
          previous: '上一步',
          submit: '提交'
        },
        navigation: {
          home: '首頁',
          fortune: '運勢查詢',
          products: '推薦商品',
          history: '歷史記錄',
          profile: '個人中心',
          settings: '設定',
          about: '關於我們'
        },
        // ... 其他繁体中文翻译
      },
      'en-US': {
        common: {
          loading: 'Loading...',
          error: 'Error',
          success: 'Success',
          confirm: 'Confirm',
          cancel: 'Cancel',
          save: 'Save',
          delete: 'Delete',
          edit: 'Edit',
          back: 'Back',
          next: 'Next',
          previous: 'Previous',
          submit: 'Submit'
        },
        navigation: {
          home: 'Home',
          fortune: 'Fortune',
          products: 'Products',
          history: 'History',
          profile: 'Profile',
          settings: 'Settings',
          about: 'About'
        },
        // ... 其他英文翻译
      }
    };

    return mockTranslations[language] || mockTranslations['zh-CN'];
  } catch (error) {
    console.error(`❌ 加载${language}翻译失败:`, error);
    return {};
  }
}

// GET /api/i18n/translations/:language - 获取翻译
router.get('/translations/:language', asyncHandler(async (req: Request, res: Response) => {
  const language = req.params.language as Language;

  // 验证语言参数
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new ValidationError(`不支持的语言: ${language}，支持的语言: ${SUPPORTED_LANGUAGES.join(', ')}`);
  }

  // 检查缓存
  let translations = translationCache.get(language);
  
  if (!translations) {
    // 加载翻译数据
    translations = loadTranslations(language);
    
    // 缓存翻译数据（生产环境中可能需要设置过期时间）
    translationCache.set(language, translations);
  }

  // 构建响应
  const response: TranslationResponse = {
    code: 200,
    message: '获取翻译成功',
    data: {
      language,
      translations,
      version: '1.0.0',
      lastUpdated: new Date().toISOString(),
    },
  };

  res.json(response);
}));

// POST /api/i18n/reload - 重新加载翻译缓存
router.post('/reload', asyncHandler(async (req: Request, res: Response) => {
  try {
    // 清空缓存
    translationCache.clear();
    
    // 预加载所有支持的语言
    SUPPORTED_LANGUAGES.forEach(language => {
      const translations = loadTranslations(language);
      translationCache.set(language, translations);
    });

    const response = {
      code: 200,
      message: '翻译缓存重载成功',
      data: {
        reloadedAt: new Date().toISOString(),
        affectedResources: SUPPORTED_LANGUAGES.map(lang => `translations_${lang}`),
        status: 'success' as const,
      },
    };

    res.json(response);
  } catch (error) {
    const response = {
      code: 500,
      message: '翻译缓存重载失败',
      data: {
        reloadedAt: new Date().toISOString(),
        affectedResources: SUPPORTED_LANGUAGES.map(lang => `translations_${lang}`),
        status: 'failed' as const,
      },
    };

    res.status(500).json(response);
  }
}));

export default router; 