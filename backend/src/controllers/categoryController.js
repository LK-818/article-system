const Category = require('../models/Category');
const Article = require('../models/Article');
const { success, error } = require('../utils/response');

// 获取所有分类
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await Category.find()
      .sort({ sort: 1, createdAt: -1 });

    res.json(success(categories, '获取分类列表成功'));
  } catch (err) {
    next(err);
  }
};

// 获取单个分类
const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json(error('分类不存在', 404));
    }

    res.json(success(category, '获取分类详情成功'));
  } catch (err) {
    next(err);
  }
};

// 创建分类
const createCategory = async (req, res, next) => {
  try {
    const { name, description, sort } = req.body;

    // 检查分类名是否已存在
    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      return res.status(400).json(error('分类名称已存在', 400));
    }

    const category = await Category.create({
      name,
      description,
      sort: sort || 0
    });

    res.status(201).json(success(category, '分类创建成功'));
  } catch (err) {
    next(err);
  }
};

// 更新分类
const updateCategory = async (req, res, next) => {
  try {
    const { name, description, sort } = req.body;

    // 检查分类是否存在
    let category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json(error('分类不存在', 404));
    }

    // 检查新名称是否与其他分类重复
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({ name });
      if (existingCategory) {
        return res.status(400).json(error('分类名称已存在', 400));
      }
    }

    // 更新分类
    category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, description, sort, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.json(success(category, '分类更新成功'));
  } catch (err) {
    next(err);
  }
};

// 删除分类
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json(error('分类不存在', 404));
    }

    // 检查是否有文章使用该分类
    const articlesCount = await Article.countDocuments({ category: req.params.id });
    if (articlesCount > 0) {
      return res.status(400).json(
        error(`该分类下还有 ${articlesCount} 篇文章，无法删除`, 400)
      );
    }

    await Category.findByIdAndDelete(req.params.id);

    res.json(success(null, '分类删除成功'));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
