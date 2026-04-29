const express = require('express');
const { body, param, query } = require('express-validator');
const articleController = require('../controllers/articleController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

// 文章验证规则
const articleValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('文章标题不能为空')
    .isLength({ max: 200 }).withMessage('文章标题最多200个字符'),
  body('content')
    .trim()
    .notEmpty().withMessage('文章内容不能为空'),
  body('summary')
    .optional()
    .isLength({ max: 500 }).withMessage('文章摘要最多500个字符'),
  body('category')
    .notEmpty().withMessage('文章分类不能为空')
    .isMongoId().withMessage('无效的分类ID'),
  body('status')
    .optional()
    .isIn(['draft', 'published']).withMessage('状态必须是draft或published')
];

// ID验证
const idValidation = [
  param('id')
    .isMongoId().withMessage('无效的文章ID')
];

// 分页参数验证
const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须是大于0的整数'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须是1-100的整数'),
  query('sortOrder')
    .optional()
    .isIn(['1', '-1']).withMessage('排序方向必须是1或-1')
];

// 批量删除验证
const batchDeleteValidation = [
  body('ids')
    .isArray({ min: 1, max: 100 }).withMessage('ids必须是1-100个元素的数组')
    .custom((value) => {
      if (!Array.isArray(value)) return false;
      return value.every(id => typeof id === 'string');
    }).withMessage('ids数组元素必须是字符串')
];

// 获取文章列表（公开，支持分页、筛选、搜索）
router.get('/', paginationValidation, validate, articleController.getArticles);

// 获取文章详情（公开）
router.get('/:id', idValidation, validate, articleController.getArticleById);

// 创建文章（需要登录）
router.post('/', auth, articleValidation, validate, articleController.createArticle);

// 更新文章（需要登录）
router.put('/:id', auth, idValidation, articleValidation, validate, articleController.updateArticle);

// 删除文章（需要登录）
router.delete('/:id', auth, idValidation, validate, articleController.deleteArticle);

// 批量删除文章（需要登录）
router.post('/batch-delete', auth, batchDeleteValidation, validate, articleController.batchDeleteArticles);

module.exports = router;
