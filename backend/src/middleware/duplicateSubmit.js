const crypto = require('crypto');
const { error } = require('../utils/response');

const requestCache = new Map();
const CACHE_CLEANUP_INTERVAL = 60000; // 每分钟清理一次过期缓存

// 定时清理过期缓存
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of requestCache.entries()) {
    if (value.expiry < now) {
      requestCache.delete(key);
    }
  }
}, CACHE_CLEANUP_INTERVAL);

// 生成请求唯一标识
const generateRequestKey = (req) => {
  const userId = req.user?.id || 'anonymous';
  const path = req.path;
  const method = req.method;
  
  let bodyHash = '';
  if (req.body && Object.keys(req.body).length > 0) {
    try {
      const bodyStr = JSON.stringify(req.body);
      bodyHash = crypto.createHash('md5').update(bodyStr).digest('hex');
    } catch (err) {
      bodyHash = 'error';
    }
  }
  
  return `${method}:${path}:${userId}:${bodyHash}`;
};

// 防重复提交中间件
const preventDuplicateSubmit = (options = {}) => {
  const {
    ttl = 3000,           // 缓存时间，默认3秒
    methods = ['POST', 'PUT', 'DELETE', 'PATCH'],  // 需要检查的HTTP方法
    keyGenerator = generateRequestKey,  // 自定义key生成器
    errorMessage = '请求过于频繁，请稍后再试',
    errorCode = 429
  } = options;

  return (req, res, next) => {
    // 只检查指定的HTTP方法
    if (!methods.includes(req.method)) {
      return next();
    }

    // 生成请求key
    const key = keyGenerator(req);
    const now = Date.now();

    // 检查是否存在未过期的缓存
    const cached = requestCache.get(key);
    if (cached && cached.expiry > now) {
      return res.status(errorCode).json(error(errorMessage, errorCode, {
        retryAfter: Math.ceil((cached.expiry - now) / 1000)
      }));
    }

    // 设置缓存
    requestCache.set(key, {
      expiry: now + ttl,
      method: req.method,
      path: req.path,
      timestamp: now
    });

    // 继续处理请求
    next();
  };
};

// 幂等性Token中间件（更严格的防重复提交）
const idempotencyToken = (options = {}) => {
  const {
    headerName = 'X-Idempotency-Key',
    ttl = 86400000,  // 24小时
    errorMessage = '重复的幂等性请求',
    errorCode = 409
  } = options;

  const tokenCache = new Map();

  // 定时清理
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of tokenCache.entries()) {
      if (value.expiry < now) {
        tokenCache.delete(key);
      }
    }
  }, 3600000); // 每小时清理一次

  return (req, res, next) => {
    const token = req.headers[headerName.toLowerCase()];
    
    if (!token) {
      // 没有提供Token，继续处理（不强制）
      return next();
    }

    const now = Date.now();
    const cached = tokenCache.get(token);

    if (cached) {
      if (cached.expiry > now) {
        // 已处理过的请求，返回缓存的响应
        if (cached.response) {
          return res.status(cached.response.status).json(cached.response.body);
        }
        return res.status(errorCode).json(error(errorMessage, errorCode, {
          token,
          processedAt: new Date(cached.timestamp).toISOString()
        }));
      } else {
        // Token已过期，删除并继续
        tokenCache.delete(token);
      }
    }

    // 记录Token
    tokenCache.set(token, {
      expiry: now + ttl,
      timestamp: now,
      response: null
    });

    // 包装res.json以缓存响应
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      const cached = tokenCache.get(token);
      if (cached) {
        cached.response = {
          status: res.statusCode,
          body
        };
      }
      return originalJson(body);
    };

    next();
  };
};

// 获取缓存统计信息（用于调试）
const getCacheStats = () => {
  return {
    duplicateSubmitCache: {
      size: requestCache.size,
      keys: Array.from(requestCache.keys())
    }
  };
};

// 手动清理缓存
const clearCache = () => {
  requestCache.clear();
};

module.exports = {
  preventDuplicateSubmit,
  idempotencyToken,
  getCacheStats,
  clearCache,
  generateRequestKey
};
