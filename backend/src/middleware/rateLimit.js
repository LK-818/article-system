const { error } = require('../utils/response');

// 存储每个IP的请求记录
const rateLimitStore = new Map();

// 配置常量
const DEFAULT_WINDOW_MS = 60000;  // 1分钟
const DEFAULT_MAX_REQUESTS = 100;  // 每分钟最多100次请求
const DEFAULT_LOGIN_MAX_REQUESTS = 10;  // 登录接口更严格
const CLEANUP_INTERVAL = 60000;  // 每分钟清理一次

// 定时清理过期记录
setInterval(() => {
  const now = Date.now();
  for (const [key, store] of rateLimitStore.entries()) {
    if (store.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}, CLEANUP_INTERVAL);

// 获取客户端IP
const getClientIp = (req) => {
  // 尝试从代理头获取真实IP
  const forwardedFor = req.headers['x-forwarded-for'];
  if (forwardedFor) {
    const ips = forwardedFor.split(',');
    return ips[0].trim();
  }
  
  const realIp = req.headers['x-real-ip'];
  if (realIp) {
    return realIp.trim();
  }
  
  // 从连接获取IP
  return req.ip || req.connection?.remoteAddress || 
         req.socket?.remoteAddress || 
         req.connection?.socket?.remoteAddress || 
         'unknown';
};

// 生成限流key
const generateRateLimitKey = (req, options) => {
  const ip = getClientIp(req);
  const path = options.perPath ? req.path : 'global';
  const userId = req.user?.id || 'anonymous';
  
  if (options.useUserId && req.user) {
    return `user:${userId}:${path}`;
  }
  
  return `ip:${ip}:${path}`;
};

// 核心限流逻辑
const rateLimit = (options = {}) => {
  const {
    windowMs = DEFAULT_WINDOW_MS,
    maxRequests = DEFAULT_MAX_REQUESTS,
    message = '请求过于频繁，请稍后再试',
    statusCode = 429,
    headers = true,
    keyGenerator = generateRateLimitKey,
    skipFailedRequests = false,
    skipSuccessfulRequests = false,
    perPath = false,
    useUserId = false
  } = options;

  return (req, res, next) => {
    const key = keyGenerator(req, { perPath, useUserId });
    const now = Date.now();

    // 获取或创建存储记录
    let store = rateLimitStore.get(key);
    if (!store || store.resetTime < now) {
      store = {
        count: 0,
        resetTime: now + windowMs
      };
      rateLimitStore.set(key, store);
    }

    // 增加请求计数
    store.count++;

    // 检查是否超过限制
    if (store.count > maxRequests) {
      const retryAfter = Math.ceil((store.resetTime - now) / 1000);
      
      if (headers) {
        res.setHeader('X-RateLimit-Limit', maxRequests);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', Math.ceil(store.resetTime / 1000));
        res.setHeader('Retry-After', retryAfter);
      }
      
      return res.status(statusCode).json(error(message, statusCode, {
        retryAfter,
        limit: maxRequests,
        windowMs
      }));
    }

    // 设置响应头
    if (headers) {
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', maxRequests - store.count);
      res.setHeader('X-RateLimit-Reset', Math.ceil(store.resetTime / 1000));
    }

    // 包装响应以处理成功/失败的请求计数
    const originalEnd = res.end.bind(res);
    const originalJson = res.json.bind(res);
    let responseSent = false;

    const updateStore = (success) => {
      if (responseSent) return;
      responseSent = true;
      
      if ((skipFailedRequests && !success) || 
          (skipSuccessfulRequests && success)) {
        store.count--;
        if (store.count <= 0) {
          rateLimitStore.delete(key);
        }
      }
    };

    res.json = (body) => {
      const success = res.statusCode >= 200 && res.statusCode < 400;
      updateStore(success);
      return originalJson(body);
    };

    res.end = (...args) => {
      if (!responseSent) {
        const success = res.statusCode >= 200 && res.statusCode < 400;
        updateStore(success);
      }
      return originalEnd(...args);
    };

    next();
  };
};

// 预定义的限流配置

// 全局默认限流
const globalRateLimit = rateLimit({
  windowMs: 60000,      // 1分钟
  maxRequests: 100,      // 100次
  message: '请求过于频繁，请稍后再试',
  perPath: false
});

// 登录接口严格限流
const loginRateLimit = rateLimit({
  windowMs: 60000,      // 1分钟
  maxRequests: 10,       // 10次
  message: '登录尝试次数过多，请1分钟后再试',
  perPath: true
});

// 注册接口限流
const registerRateLimit = rateLimit({
  windowMs: 300000,     // 5分钟
  maxRequests: 5,        // 5次
  message: '注册请求过于频繁，请5分钟后再试',
  perPath: true
});

// API接口限流（基于用户）
const apiRateLimit = rateLimit({
  windowMs: 60000,      // 1分钟
  maxRequests: 60,       // 60次
  message: 'API调用过于频繁，请稍后再试',
  perPath: true,
  useUserId: true
});

// 严格限流（用于敏感操作）
const strictRateLimit = rateLimit({
  windowMs: 10000,      // 10秒
  maxRequests: 3,        // 3次
  message: '操作过于频繁，请稍后再试',
  perPath: true
});

// 获取限流统计
const getRateLimitStats = () => {
  const stats = {};
  for (const [key, store] of rateLimitStore.entries()) {
    stats[key] = {
      count: store.count,
      resetTime: new Date(store.resetTime).toISOString(),
      remainingMs: store.resetTime - Date.now()
    };
  }
  return stats;
};

// 手动清理限流记录
const clearRateLimit = (key) => {
  if (key) {
    rateLimitStore.delete(key);
  } else {
    rateLimitStore.clear();
  }
};

module.exports = {
  rateLimit,
  globalRateLimit,
  loginRateLimit,
  registerRateLimit,
  apiRateLimit,
  strictRateLimit,
  getRateLimitStats,
  clearRateLimit,
  getClientIp
};
