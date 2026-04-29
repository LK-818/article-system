const response = require('../utils/response');
const { BUSINESS_CODE, HTTP_STATUS } = require('../constants/statusCodes');

const errorHandler = (err, req, res, next) => {
  // 记录错误日志
  console.error(`[ERROR] ${new Date().toISOString()}`);
  console.error('  Method:', req.method);
  console.error('  URL:', req.url);
  console.error('  Message:', err.message);
  if (err.stack) {
    console.error('  Stack:', err.stack);
  }

  // 处理MongoDB验证错误
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => ({
      field: val.path,
      message: val.message
    }));
    return res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json(
      response.validationError('数据验证失败', { errors })
    );
  }

  // 处理MongoDB重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    return res.status(HTTP_STATUS.CONFLICT).json(
      response.conflict(`${field} "${value}" 已存在`)
    );
  }

  // 处理MongoDB类型转换错误（无效的ObjectId）
  if (err.name === 'CastError') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      response.badRequest(`无效的 ${err.kind}: ${err.value}`)
    );
  }

  // 处理JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json(
      response.unauthorized('无效的Token，请重新登录')
    );
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json(
      response.unauthorized('Token已过期，请重新登录')
    );
  }

  if (err.name === 'NotBeforeError') {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json(
      response.unauthorized('Token尚未生效')
    );
  }

  // 处理参数验证错误（express-validator）
  if (err.type === 'validation') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      response.badRequest(err.message, err.errors)
    );
  }

  // 处理语法错误（如JSON解析错误）
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      response.badRequest('请求体格式错误，请检查JSON格式')
    );
  }

  // 处理自定义错误（带statusCode）
  if (err.statusCode) {
    const businessCode = err.businessCode || err.statusCode;
    return res.status(err.statusCode).json(
      response.error(err.message, businessCode, err.data, { httpStatus: err.statusCode })
    );
  }

  // 默认错误处理
  const statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = process.env.NODE_ENV === 'production' 
    ? '服务器内部错误，请稍后重试' 
    : err.message || '服务器内部错误';
  
  return res.status(statusCode).json(
    response.internalError(message)
  );
};

module.exports = errorHandler;
