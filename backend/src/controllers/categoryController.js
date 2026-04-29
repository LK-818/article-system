const Category = require('../models/Category');
const Article = require('../models/Article');
const mongoose = require('mongoose');
const { success, error } = require('../utils/response');

// 检查是否是管理员
const isAdmin = (user) => {
  return user && user.role === 'admin';
};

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
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的分类ID', 400));
    }

    const category = await Category.findById(id);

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
    // 检查是否是管理员
    if (!isAdmin(req.user)) {
      return res.status(403).json(error('只有管理员可以创建分类', 403));
    }

    const { name, description, sort } = req.body;

    // 验证必填字段
    if (!name || !name.trim()) {
      return res.status(400).json(error('分类名称不能为空', 400));
    }

    const trimmedName = name.trim();

    // 检查分类名是否已存在
    const existingCategory = await Category.findOne({ name: trimmedName });
    if (existingCategory) {
      return res.status(400).json(error(`分类名称 "${trimmedName}" 已存在`, 400));
    }

    // 验证排序值
    let sortValue = 0;
    if (sort !== undefined && sort !== null) {
      sortValue = parseInt(sort) || 0;
    }

    const category = await Category.create({
      name: trimmedName,
      description: description?.trim() || '',
      sort: sortValue
    });

    res.status(201).json(success(category, '分类创建成功'));
  } catch (err) {
    next(err);
  }
};

// 更新分类
const updateCategory = async (req, res, next) => {
  try {
    // 检查是否是管理员
    if (!isAdmin(req.user)) {
      return res.status(403).json(error('只有管理员可以更新分类', 403));
    }

    const { id } = req.params;
    const { name, description, sort } = req.body;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的分类ID', 400));
    }

    // 检查分类是否存在
    let category = await Category.findById(id);
    if (!category) {
      return res.status(404).json(error('分类不存在', 404));
    }

    // 构建更新数据
    const updateData = {
      updatedAt: Date.now()
    };

    // 处理名称
    if (name !== undefined && name !== null) {
      const trimmedName = name.trim();
      
      if (!trimmedName) {
        return res.status(400).json(error('分类名称不能为空', 400));
      }

      // 检查新名称是否与其他分类重复
      if (trimmedName !== category.name) {
        const existingCategory = await Category.findOne({ name: trimmedName });
        if (existingCategory) {
          return res.status(400).json(error(`分类名称 "${trimmedName}" 已存在`, 400));
        }
      }
      
      updateData.name = trimmedName;
    }

    // 处理描述
    if (description !== undefined) {
      updateData.description = description?.trim() || '';
    }

    // 处理排序
    if (sort !== undefined && sort !== null) {
      updateData.sort = parseInt(sort) || 0;
    }

    // 更新分类
    category = await Category.findByIdAndUpdate(
      id,
      updateData,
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
    // 检查是否是管理员
    if (!isAdmin(req.user)) {
      return res.status(403).json(error('只有管理员可以删除分类', 403));
    }

    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的分类ID', 400));
    }

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json(error('分类不存在', 404));
    }

    // 检查是否有文章使用该分类
    const articlesCount = await Article.countDocuments({ category: id });
    if (articlesCount > 0) {
      return res.status(400).json(
        error(`该分类「${category.name}」下还有 ${articlesCount} 篇文章，无法删除`, 400)
      );
    }

    await Category.findByIdAndDelete(id);

    res.json(success({ deletedName: category.name }, '分类删除成功'));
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
