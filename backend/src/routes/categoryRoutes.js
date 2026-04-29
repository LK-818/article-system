const express = require('express');
const { body, param } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

// 创建/更新分类验证规则
const categoryValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('分类名称不能为空')
    .isLength({ max: 50 }).withMessage('分类名称最多50个字符'),
  body('description')
    .optional()
    .isLength({ max: 200 }).withMessage('分类描述最多200个字符'),
  body('sort')
    .optional()
    .isNumeric().withMessage('排序必须是数字')
];

// ID验证
const idValidation = [
  param('id')
    .isMongoId().withMessage('无效的分类ID')
];

// 获取所有分类（公开）
router.get('/', categoryController.getAllCategories);

// 获取单个分类（公开）
router.get('/:id', idValidation, validate, categoryController.getCategoryById);

// 创建分类（需要登录）
router.post('/', auth, categoryValidation, validate, categoryController.createCategory);

// 更新分类（需要登录）
router.put('/:id', auth, idValidation, categoryValidation, validate, categoryController.updateCategory);

// 删除分类（需要登录）
router.delete('/:id', auth, idValidation, validate, categoryController.deleteCategory);

module.exports = router;
