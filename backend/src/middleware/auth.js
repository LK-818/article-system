const jwt = require('jsonwebtoken');
const { error } = require('../utils/response');

const auth = (req, res, next) => {
  try {
    // 检查JWT_SECRET是否配置
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured!');
      return res.status(500).json(error('服务器配置错误', 500));
    }

    // 从请求头获取token
    const authHeader = req.headers.authorization;
    
    // 检查Authorization头是否存在
    if (!authHeader) {
      return res.status(401).json(error('未授权访问：缺少Authorization头', 401));
    }

    // 检查是否以Bearer开头
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json(error('未授权访问：Token格式错误，应为 Bearer <token>', 401));
    }

    // 提取token
    const token = authHeader.split(' ')[1];
    
    // 检查token是否为空
    if (!token || token.trim() === '') {
      return res.status(401).json(error('未授权访问：Token不能为空', 401));
    }
    
    // 验证token
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // 验证必要的字段
      if (!decoded || !decoded.id) {
        return res.status(401).json(error('未授权访问：无效的Token格式', 401));
      }
      
      // 将用户信息附加到请求对象
      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role || 'user'
      };
      
      next();
    } catch (jwtError) {
      // JWT相关错误会被全局错误处理器处理
      throw jwtError;
    }
  } catch (err) {
    next(err);
  }
};

// 可选中间件：不强制登录，但如果有Token则解析
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      req.user = null;
      return next();
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role || 'user'
      };
    } catch (jwtError) {
      // Token无效，但不强制登录，所以继续
      req.user = null;
    }
    
    next();
  } catch (err) {
    // 任何错误都不阻止请求继续
    req.user = null;
    next();
  }
};

module.exports = {
  auth,
  optionalAuth
};
