/**
 * 运势算法单元测试
 * 测试幂等性、准确性和性能
 */

const { generateFortune } = require('../server.js')

describe('运势算法测试', () => {
  // 测试数据
  const testCases = [
    {
      name: '张三',
      birthday: '1990-01-01',
      gender: 'male',
      language: 'zh-CN'
    },
    {
      name: '李四',
      birthday: '1985-06-15',
      gender: 'female',
      language: 'zh-CN'
    },
    {
      name: 'John',
      birthday: '1992-12-25',
      gender: 'male',
      language: 'en'
    }
  ]

  describe('幂等性测试', () => {
    test('相同输入应产生相同结果', () => {
      const input = testCases[0]
      
      const result1 = generateFortune(input.name, input.birthday, input.gender, input.language)
      const result2 = generateFortune(input.name, input.birthday, input.gender, input.language)
      
      // 验证关键字段相同
      expect(result1.scores).toEqual(result2.scores)
      expect(result1.luckyElements.color).toBe(result2.luckyElements.color)
      expect(result1.luckyElements.numbers).toEqual(result2.luckyElements.numbers)
      expect(result1.luckyElements.direction).toBe(result2.luckyElements.direction)
      expect(result1.advice).toEqual(result2.advice)
    })

    test('不同输入应产生不同结果', () => {
      const result1 = generateFortune(testCases[0].name, testCases[0].birthday, testCases[0].gender, testCases[0].language)
      const result2 = generateFortune(testCases[1].name, testCases[1].birthday, testCases[1].gender, testCases[1].language)
      
      // 验证结果不同（至少有一个维度不同）
      const isDifferent = 
        result1.scores.overall !== result2.scores.overall ||
        result1.scores.love !== result2.scores.love ||
        result1.scores.career !== result2.scores.career ||
        result1.scores.wealth !== result2.scores.wealth ||
        result1.scores.health !== result2.scores.health
      
      expect(isDifferent).toBe(true)
    })
  })

  describe('数据有效性测试', () => {
    test('运势分数应在合理范围内', () => {
      testCases.forEach(testCase => {
        const result = generateFortune(testCase.name, testCase.birthday, testCase.gender, testCase.language)
        
        // 验证分数范围 20-100
        expect(result.scores.overall).toBeGreaterThanOrEqual(20)
        expect(result.scores.overall).toBeLessThanOrEqual(100)
        expect(result.scores.love).toBeGreaterThanOrEqual(20)
        expect(result.scores.love).toBeLessThanOrEqual(100)
        expect(result.scores.career).toBeGreaterThanOrEqual(20)
        expect(result.scores.career).toBeLessThanOrEqual(100)
        expect(result.scores.wealth).toBeGreaterThanOrEqual(20)
        expect(result.scores.wealth).toBeLessThanOrEqual(100)
        expect(result.scores.health).toBeGreaterThanOrEqual(20)
        expect(result.scores.health).toBeLessThanOrEqual(100)
      })
    })

    test('幸运数字应在合理范围内', () => {
      testCases.forEach(testCase => {
        const result = generateFortune(testCase.name, testCase.birthday, testCase.gender, testCase.language)
        
        expect(result.luckyElements.numbers).toHaveLength(3)
        expect(result.luckyElements.numbers[0]).toBeGreaterThanOrEqual(1)
        expect(result.luckyElements.numbers[0]).toBeLessThanOrEqual(9)
        expect(result.luckyElements.numbers[1]).toBeGreaterThanOrEqual(10)
        expect(result.luckyElements.numbers[1]).toBeLessThanOrEqual(99)
        expect(result.luckyElements.numbers[2]).toBeGreaterThanOrEqual(100)
        expect(result.luckyElements.numbers[2]).toBeLessThanOrEqual(999)
      })
    })

    test('幸运颜色应为有效的十六进制颜色', () => {
      testCases.forEach(testCase => {
        const result = generateFortune(testCase.name, testCase.birthday, testCase.gender, testCase.language)
        
        // 验证十六进制颜色格式
        expect(result.luckyElements.color).toMatch(/^#[0-9A-F]{6}$/i)
      })
    })

    test('建议内容应非空', () => {
      testCases.forEach(testCase => {
        const result = generateFortune(testCase.name, testCase.birthday, testCase.gender, testCase.language)
        
        expect(result.advice.overall).toBeTruthy()
        expect(result.advice.love).toBeTruthy()
        expect(result.advice.career).toBeTruthy()
        expect(result.advice.wealth).toBeTruthy()
        expect(result.advice.health).toBeTruthy()
        
        // 验证建议长度合理
        expect(result.advice.overall.length).toBeGreaterThan(10)
        expect(result.advice.love.length).toBeGreaterThan(10)
        expect(result.advice.career.length).toBeGreaterThan(10)
        expect(result.advice.wealth.length).toBeGreaterThan(10)
        expect(result.advice.health.length).toBeGreaterThan(10)
      })
    })
  })

  describe('性能测试', () => {
    test('单次计算应在合理时间内完成', () => {
      const startTime = Date.now()
      
      generateFortune(testCases[0].name, testCases[0].birthday, testCases[0].gender, testCases[0].language)
      
      const endTime = Date.now()
      const executionTime = endTime - startTime
      
      // 单次计算应在50ms内完成
      expect(executionTime).toBeLessThan(50)
    })

    test('批量计算性能测试', () => {
      const startTime = Date.now()
      
      // 执行100次计算
      for (let i = 0; i < 100; i++) {
        const testCase = testCases[i % testCases.length]
        generateFortune(`${testCase.name}${i}`, testCase.birthday, testCase.gender, testCase.language)
      }
      
      const endTime = Date.now()
      const totalTime = endTime - startTime
      const avgTime = totalTime / 100
      
      console.log(`批量计算性能: 总时间${totalTime}ms, 平均每次${avgTime.toFixed(2)}ms`)
      
      // 平均每次计算应在20ms内完成
      expect(avgTime).toBeLessThan(20)
    })
  })

  describe('边界条件测试', () => {
    test('处理特殊日期', () => {
      const specialDates = [
        '1900-01-01', // 很早的日期
        '2000-02-29', // 闰年
        '2024-12-31'  // 年末
      ]
      
      specialDates.forEach(date => {
        const result = generateFortune('测试', date, 'male', 'zh-CN')
        expect(result).toBeDefined()
        expect(result.scores.overall).toBeGreaterThanOrEqual(20)
        expect(result.scores.overall).toBeLessThanOrEqual(100)
      })
    })

    test('处理特殊姓名', () => {
      const specialNames = [
        '一', // 单字名
        '欧阳复姓名字', // 复姓长名
        'A', // 单字母
        'VeryLongEnglishName' // 长英文名
      ]
      
      specialNames.forEach(name => {
        const result = generateFortune(name, '1990-01-01', 'male', 'zh-CN')
        expect(result).toBeDefined()
        expect(result.advice.overall).toBeTruthy()
      })
    })
  })

  describe('多语言支持测试', () => {
    test('支持中文简体', () => {
      const result = generateFortune('张三', '1990-01-01', 'male', 'zh-CN')
      expect(result.advice.overall).toMatch(/今日|运势|建议/)
    })

    test('支持不同性别', () => {
      const maleResult = generateFortune('张三', '1990-01-01', 'male', 'zh-CN')
      const femaleResult = generateFortune('张三', '1990-01-01', 'female', 'zh-CN')
      
      // 不同性别应产生不同结果
      expect(maleResult.scores.overall).not.toBe(femaleResult.scores.overall)
    })
  })

  describe('算法一致性测试', () => {
    test('种子生成的一致性', () => {
      const input = testCases[0]
      
      // 多次调用应产生相同的种子
      const result1 = generateFortune(input.name, input.birthday, input.gender, input.language)
      const result2 = generateFortune(input.name, input.birthday, input.gender, input.language)
      
      expect(result1.calculationMeta.seed).toBe(result2.calculationMeta.seed)
    })

    test('跨天计算的差异性', () => {
      // 注意：这个测试在实际环境中可能需要模拟不同日期
      const input = testCases[0]
      const result = generateFortune(input.name, input.birthday, input.gender, input.language)
      
      // 验证包含日期信息
      expect(result.calculationMeta.date).toBeTruthy()
      expect(result.id).toContain('fortune_')
    })
  })
})

// 辅助函数：生成测试用的运势数据
function generateTestFortune(name, birthday, gender, language) {
  try {
    return generateFortune(name, birthday, gender, language)
  } catch (error) {
    console.error('生成测试运势失败:', error)
    throw error
  }
}

// 导出测试工具函数
module.exports = {
  generateTestFortune
} 