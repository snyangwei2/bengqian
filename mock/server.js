const jsonServer = require('json-server');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const middlewares = require('./middlewares');

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, 'db.json'));
const defaultMiddlewares = jsonServer.defaults();

// 配置
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

// 使用默认中间件 (logger, static, cors and no-cache)
server.use(defaultMiddlewares);

// 启用CORS
server.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Accept-Language']
}));

// 解析JSON
server.use(jsonServer.bodyParser);

// 添加自定义中间件
server.use(middlewares);

// 自定义路由重写
server.use(jsonServer.rewriter({
  '/api/fortune/calculate': '/fortunes',
  '/api/products/recommend/*': '/products', 
  '/api/i18n/translations/*': '/translations',
  '/api/fortune/history/*': '/history',
  '/api/admin/products/reload': '/adminConfig'
}));

// 使用默认路由器
server.use(router);

// 启动服务器
server.listen(PORT, HOST, () => {
  console.log('🚀 Mock服务器启动成功!');
  console.log(`📍 地址: http://${HOST}:${PORT}`);
  console.log('🔗 API端点:');
  console.log(`   POST http://${HOST}:${PORT}/api/fortune/calculate`);
  console.log(`   GET  http://${HOST}:${PORT}/api/products/recommend/:fortuneId`);
  console.log(`   GET  http://${HOST}:${PORT}/api/i18n/translations/:language`);
  console.log(`   GET  http://${HOST}:${PORT}/api/fortune/history/:userId`);
  console.log(`   POST http://${HOST}:${PORT}/api/admin/products/reload`);
  console.log('');
  console.log('📊 Mock数据统计:');
  
  const db = JSON.parse(fs.readFileSync(path.join(__dirname, 'db.json'), 'utf8'));
  console.log(`   运势记录: ${db.fortunes.length} 条`);
  console.log(`   商品数据: ${db.products.length} 条`);
  console.log(`   翻译语言: ${Object.keys(db.translations).length} 种`);
  console.log(`   历史记录: ${db.history.length} 条`);
  console.log('');
  console.log('✅ 前端现在可以开始API调用开发了!');
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('📴 Mock服务器正在关闭...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('📴 Mock服务器正在关闭...');
  process.exit(0);
}); 