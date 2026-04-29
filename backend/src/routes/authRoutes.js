const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { preventDuplicateSubmit } = require('../middleware/duplicateSubmit');
const { loginRateLimit, registerRateLimit, apiRateLimit } = require('../middleware/rateLimit');

const router = express.Router();

// 注册验证规则
const registerValidation = [
  body('username')
    .trim()
    .notEmpty().withMessage('用户名不能为空')
    .isLength({ min: 3, max: 20 }).withMessage('用户名长度为3-20个字符'),
  body('password')
    .trim()
    .notEmpty().withMessage('密码不能为空')
    .isLength({ min: 6 }).withMessage('密码至少6个字符'),
  body('email')
    .trim()
    .notEmpty().withMessage('邮箱不能为空')
    .isEmail().withMessage('请输入有效的邮箱地址')
];

// 登录验证规则
const loginValidation = [
  body('username')
    .trim()
    .notEmpty().withMessage('用户名不能为空'),
  body('password')
    .trim()
    .notEmpty().withMessage('密码不能为空')
];

// 注册 - 应用限流和防重复提交
router.post('/register', 
  registerRateLimit,
  preventDuplicateSubmit({ ttl: 5000 }),
  registerValidation, 
  validate, 
  authController.register
);

// 登录 - 应用限流和防重复提交
router.post('/login', 
  loginRateLimit,
  preventDuplicateSubmit({ ttl: 3000 }),
  loginValidation, 
  validate, 
  authController.login
);

// 获取当前用户信息（需要登录）
router.get('/me', 
  auth, 
  apiRateLimit,
  authController.getCurrentUser
);

module.exports = router;
