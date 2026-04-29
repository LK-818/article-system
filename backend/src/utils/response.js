const { BUSINESS_CODE, getMessage, HTTP_STATUS } = require('../constants/statusCodes');

const success = (data = null, message = '操作成功', options = {}) => {
  const { 
    code = BUSINESS_CODE.SUCCESS, 
    httpStatus = HTTP_STATUS.OK,
    timestamp = Date.now()
  } = options;
  
  return {
    code,
    message,
    data,
    httpStatus,
    timestamp
  };
};

const error = (message, code = BUSINESS_CODE.INTERNAL_ERROR, data = null, options = {}) => {
  const { 
    httpStatus,
    timestamp = Date.now()
  } = options;
  
  const actualMessage = message || getMessage(code);
  
  return {
    code,
    message: actualMessage,
    data,
    httpStatus,
    timestamp
  };
};

// 常用的成功响应快捷方法
const ok = (data = null, message = '操作成功') => {
  return success(data, message, { httpStatus: HTTP_STATUS.OK });
};

const created = (data = null, message = '创建成功') => {
  return success(data, message, { httpStatus: HTTP_STATUS.CREATED });
};

const noContent = (message = '操作成功') => {
  return success(null, message, { httpStatus: HTTP_STATUS.NO_CONTENT });
};

// 常用的错误响应快捷方法
const badRequest = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.BAD_REQUEST), BUSINESS_CODE.BAD_REQUEST, data, {
    httpStatus: HTTP_STATUS.BAD_REQUEST
  });
};

const unauthorized = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.UNAUTHORIZED), BUSINESS_CODE.UNAUTHORIZED, data, {
    httpStatus: HTTP_STATUS.UNAUTHORIZED
  });
};

const forbidden = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.FORBIDDEN), BUSINESS_CODE.FORBIDDEN, data, {
    httpStatus: HTTP_STATUS.FORBIDDEN
  });
};

const notFound = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.NOT_FOUND), BUSINESS_CODE.NOT_FOUND, data, {
    httpStatus: HTTP_STATUS.NOT_FOUND
  });
};

const conflict = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.CONFLICT), BUSINESS_CODE.CONFLICT, data, {
    httpStatus: HTTP_STATUS.CONFLICT
  });
};

const tooManyRequests = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.TOO_MANY_REQUESTS), BUSINESS_CODE.TOO_MANY_REQUESTS, data, {
    httpStatus: HTTP_STATUS.TOO_MANY_REQUESTS
  });
};

const validationError = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.VALIDATION_ERROR), BUSINESS_CODE.VALIDATION_ERROR, data, {
    httpStatus: HTTP_STATUS.UNPROCESSABLE_ENTITY
  });
};

const internalError = (message, data = null) => {
  return error(message || getMessage(BUSINESS_CODE.INTERNAL_ERROR), BUSINESS_CODE.INTERNAL_ERROR, data, {
    httpStatus: HTTP_STATUS.INTERNAL_SERVER_ERROR
  });
};

// 分页响应
const paginated = (list, pagination, message = '获取列表成功') => {
  return success(
    {
      list,
      pagination: {
        page: pagination.page || 1,
        pageSize: pagination.pageSize || 10,
        total: pagination.total || 0,
        totalPages: pagination.totalPages || 0
      }
    },
    message
  );
};

// 列表响应（不分页）
const list = (items, message = '获取列表成功') => {
  return success(
    {
      list: items,
      total: items.length
    },
    message
  );
};

module.exports = {
  success,
  error,
  ok,
  created,
  noContent,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  tooManyRequests,
  validationError,
  internalError,
  paginated,
  list
};
