const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  // 记录错误日志
  console.error(`[ERROR] ${new Date().toISOString()}`);
  console.error('  Message:', err.message);
  console.error('  Stack:', err.stack);
  console.error('  Request:', `${req.method} ${req.url}`);

  // 处理MongoDB验证错误
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => ({
      field: val.path,
      message: val.message
    }));
    return res.status(400).json(error('数据验证失败', 400, { errors }));
  }

  // 处理MongoDB重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    return res.status(400).json(error(`${field} "${value}" 已存在`, 400));
  }

  // 处理MongoDB类型转换错误（无效的ObjectId）
  if (err.name === 'CastError') {
    return res.status(400).json(error(`无效的 ${err.kind}: ${err.value}`, 400));
  }

  // 处理JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(error('无效的Token，请重新登录', 401));
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(error('Token已过期，请重新登录', 401));
  }

  if (err.name === 'NotBeforeError') {
    return res.status(401).json(error('Token尚未生效', 401));
  }

  // 处理参数验证错误（express-validator）
  if (err.type === 'validation') {
    return res.status(400).json(error(err.message, 400, err.errors));
  }

  // 处理语法错误（如JSON解析错误）
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json(error('请求体格式错误，请检查JSON格式', 400));
  }

  // 处理自定义错误
  if (err.statusCode) {
    return res.status(err.statusCode).json(error(err.message, err.statusCode, err.data));
  }

  // 默认错误处理
  const statusCode = 500;
  const message = process.env.NODE_ENV === 'production' 
    ? '服务器内部错误，请稍后重试' 
    : err.message || '服务器内部错误';
  
  res.status(statusCode).json(error(message, statusCode));
};

module.exports = errorHandler;
