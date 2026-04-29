const success = (data = null, message = '操作成功') => {
  return {
    code: 200,
    message,
    data,
    timestamp: Date.now()
  };
};

const error = (message = '操作失败', code = 500, data = null) => {
  return {
    code,
    message,
    data,
    timestamp: Date.now()
  };
};

module.exports = {
  success,
  error
};
