const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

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

// 注册
router.post('/register', registerValidation, validate, authController.register);

// 登录
router.post('/login', loginValidation, validate, authController.login);

// 获取当前用户信息（需要登录）
router.get('/me', auth, authController.getCurrentUser);

module.exports = router;
