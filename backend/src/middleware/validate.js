const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path,
      message: err.msg
    }));
    
    const error = new Error('参数验证失败');
    error.type = 'validation';
    error.errors = errorMessages;
    error.statusCode = 400;
    return next(error);
  }
  next();
};

module.exports = validate;
