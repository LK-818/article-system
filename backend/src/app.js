require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./middleware/logger');
const { success, error } = require('./utils/response');

// 导入路由
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const articleRoutes = require('./routes/articleRoutes');

// 初始化Express应用
const app = express();

// 连接数据库
connectDB();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志中间件
app.use(logger);

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/articles', articleRoutes);

// 根路由
app.get('/', (req, res) => {
  res.json(success({
    message: '文章发布管理系统API服务',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      categories: '/api/categories',
      articles: '/api/articles'
    }
  }, '服务运行正常'));
});

// 健康检查
app.get('/health', (req, res) => {
  res.json(success({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  }, '服务健康'));
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json(error(`请求的资源不存在: ${req.method} ${req.originalUrl}`, 404));
});

// 全局错误处理中间件
app.use(errorHandler);

// 启动服务器
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`  文章发布管理系统 API 服务`);
  console.log(`========================================`);
  console.log(`  环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  端口: ${PORT}`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  健康检查: http://localhost:${PORT}/health`);
  console.log(`========================================`);
  console.log(`  启动时间: ${new Date().toLocaleString('zh-CN')}`);
  console.log(`========================================`);
});

module.exports = app;
