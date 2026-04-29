const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // 处理MongoDB验证错误
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => val.message);
    return res.status(400).json(error('数据验证失败', 400, { errors }));
  }

  // 处理MongoDB重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json(error(`${field}已存在`, 400));
  }

  // 处理JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(error('无效的Token', 401));
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(error('Token已过期', 401));
  }

  // 处理参数验证错误
  if (err.type === 'validation') {
    return res.status(400).json(error(err.message, 400, err.errors));
  }

  // 默认错误处理
  const statusCode = err.statusCode || 500;
  const message = err.message || '服务器内部错误';
  
  res.status(statusCode).json(error(message, statusCode));
};

module.exports = errorHandler;
