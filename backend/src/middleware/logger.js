const logger = (req, res, next) => {
  const startTime = Date.now();
  const { method, url, ip, headers } = req;
  const userAgent = headers['user-agent'] || 'unknown';

  // 记录请求开始
  console.log(`[${new Date().toISOString()}] ${method} ${url} - IP: ${ip}`);

  // 监听响应结束
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    
    // 根据状态码设置颜色
    let statusColor = '\x1b[32m'; // 绿色 - 成功
    if (statusCode >= 400 && statusCode < 500) {
      statusColor = '\x1b[33m'; // 黄色 - 客户端错误
    } else if (statusCode >= 500) {
      statusColor = '\x1b[31m'; // 红色 - 服务器错误
    }
    const resetColor = '\x1b[0m';

    // 记录响应完成
    console.log(
      `[${new Date().toISOString()}] ${method} ${url} - ${statusColor}${statusCode}${resetColor} - ${duration}ms`
    );
  });

  // 监听响应错误
  res.on('close', () => {
    const duration = Date.now() - startTime;
    console.log(
      `[${new Date().toISOString()}] ${method} ${url} - Connection closed - ${duration}ms`
    );
  });

  next();
};

module.exports = logger;
