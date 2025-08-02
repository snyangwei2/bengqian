const http = require('http');

const BASE_URL = 'http://localhost:3000';

// 测试用例
const testCases = [
  {
    name: '运势计算接口',
    method: 'POST',
    path: '/api/fortune/calculate',
    body: {
      name: '测试用户',
      birthday: '1990-01-01',
      gender: 'male',
      language: 'zh-CN'
    }
  },
  {
    name: '国际化翻译接口 - 中文简体',
    method: 'GET',
    path: '/api/i18n/translations/zh-CN'
  },
  {
    name: '国际化翻译接口 - 英文',
    method: 'GET',
    path: '/api/i18n/translations/en'
  },
  {
    name: '历史记录接口',
    method: 'GET',
    path: '/api/fortune/history/user_001?page=1&limit=5'
  },
  {
    name: '管理员配置重载',
    method: 'POST',
    path: '/api/admin/products/reload',
    body: {
      configPath: '/config/products.json'
    }
  }
];

function makeRequest(testCase) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: testCase.path,
      method: testCase.method,
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': 'zh-CN'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve({
            testCase: testCase.name,
            status: res.statusCode,
            success: response.success,
            data: response.data ? 'OK' : 'No data',
            error: response.error || null
          });
        } catch (error) {
          reject({
            testCase: testCase.name,
            error: `JSON解析失败: ${error.message}`
          });
        }
      });
    });

    req.on('error', (error) => {
      reject({
        testCase: testCase.name,
        error: `请求失败: ${error.message}`
      });
    });

    if (testCase.body) {
      req.write(JSON.stringify(testCase.body));
    }
    
    req.end();
  });
}

async function runTests() {
  console.log('🧪 开始API测试...\n');
  
  for (const testCase of testCases) {
    try {
      const result = await makeRequest(testCase);
      console.log(`✅ ${result.testCase}`);
      console.log(`   状态码: ${result.status}`);
      console.log(`   成功: ${result.success}`);
      console.log(`   数据: ${result.data}`);
      if (result.error) {
        console.log(`   错误: ${JSON.stringify(result.error)}`);
      }
      console.log('');
    } catch (error) {
      console.log(`❌ ${error.testCase || 'Unknown'}`);
      console.log(`   错误: ${error.error}`);
      console.log('');
    }
    
    // 等待一小段时间避免请求过快
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  // 测试商品推荐需要先获取一个fortuneId
  try {
    console.log('🔍 测试商品推荐接口...');
    const fortuneResult = await makeRequest(testCases[0]); // 运势计算
    
    // 这里需要解析实际的响应来获取fortuneId
    // 由于我们在mock中生成了fortuneId，我们使用一个示例ID
    const recommendTest = {
      name: '商品推荐接口',
      method: 'GET',
      path: '/api/products/recommend/fortune_20240115_001'
    };
    
    const recommendResult = await makeRequest(recommendTest);
    console.log(`✅ ${recommendResult.testCase}`);
    console.log(`   状态码: ${recommendResult.status}`);
    console.log(`   成功: ${recommendResult.success}`);
    console.log(`   数据: ${recommendResult.data}`);
    console.log('');
  } catch (error) {
    console.log(`❌ 商品推荐测试失败: ${error.error}`);
  }
  
  console.log('🎉 API测试完成!');
  console.log('');
  console.log('📝 如果所有测试都通过，Mock服务已准备就绪。');
  console.log('前端可以开始使用这些接口进行开发。');
}

// 检查服务是否启动
function checkServer() {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/',
      method: 'GET'
    }, (res) => {
      resolve(true);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.end();
  });
}

async function main() {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Mock服务器未启动!');
    console.log('请先运行: npm start');
    process.exit(1);
  }
  
  await runTests();
}

main().catch(console.error); 