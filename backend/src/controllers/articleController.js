const Article = require('../models/Article');
const Category = require('../models/Category');
const mongoose = require('mongoose');
const { success, error } = require('../utils/response');

// 获取文章列表（支持分类筛选、分页、搜索）
const getArticles = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      category, 
      status, 
      keyword,
      sortBy = 'createdAt',
      sortOrder = '-1'
    } = req.query;

    // 解析参数，确保是正确的类型
    const pageNum = Math.max(1, parseInt(page) || 1);
    const sizeNum = Math.min(100, Math.max(1, parseInt(pageSize) || 10));
    const orderNum = sortOrder === '1' ? 1 : -1;

    // 构建查询条件
    const query = {};

    // 分类筛选 - 验证是否是有效的ObjectId
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      query.category = new mongoose.Types.ObjectId(category);
    } else if (category) {
      // 如果提供了无效的分类ID，返回空结果而不是报错
      return res.json(
        success({
          list: [],
          pagination: {
            page: pageNum,
            pageSize: sizeNum,
            total: 0,
            totalPages: 0
          }
        }, '获取文章列表成功')
      );
    }

    // 状态筛选
    if (status && ['draft', 'published'].includes(status)) {
      query.status = status;
    }

    // 关键词搜索
    if (keyword && keyword.trim()) {
      const searchKeyword = keyword.trim();
      query.$or = [
        { title: { $regex: searchKeyword, $options: 'i' } },
        { content: { $regex: searchKeyword, $options: 'i' } },
        { tags: { $regex: searchKeyword, $options: 'i' } }
      ];
    }

    // 排序 - 验证排序字段
    const allowedSortFields = ['createdAt', 'updatedAt', 'views', 'title'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sort = {};
    sort[actualSortBy] = orderNum;

    // 分页
    const skip = (pageNum - 1) * sizeNum;
    const limit = sizeNum;

    // 执行查询
    const articles = await Article.find(query)
      .populate('category', 'name')
      .populate('author', 'username')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // 获取总数
    const total = await Article.countDocuments(query);
    const totalPages = Math.ceil(total / sizeNum);

    res.json(
      success({
        list: articles,
        pagination: {
          page: pageNum,
          pageSize: sizeNum,
          total,
          totalPages
        }
      }, '获取文章列表成功')
    );
  } catch (err) {
    next(err);
  }
};

// 获取文章详情
const getArticleById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的文章ID', 400));
    }

    const article = await Article.findById(id)
      .populate('category', 'name')
      .populate('author', 'username');

    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 增加浏览量 - 使用原子操作避免竞态条件
    await Article.findByIdAndUpdate(id, { $inc: { views: 1 } });

    // 返回更新后的浏览量
    article.views += 1;

    res.json(success(article, '获取文章详情成功'));
  } catch (err) {
    next(err);
  }
};

// 检查用户是否有权限操作文章
const hasPermission = (article, user) => {
  if (!user) return false;
  
  // 管理员有权限
  if (user.role === 'admin') return true;
  
  // 文章作者有权限
  const authorId = article.author?._id || article.author;
  if (!authorId) return false;
  
  const authorIdStr = authorId.toString();
  const userIdStr = user.id.toString();
  
  return authorIdStr === userIdStr;
};

// 创建文章
const createArticle = async (req, res, next) => {
  try {
    const { 
      title, 
      content, 
      summary, 
      category, 
      tags, 
      coverImage, 
      status 
    } = req.body;

    // 检查分类是否存在
    if (!mongoose.Types.ObjectId.isValid(category)) {
      return res.status(400).json(error('无效的分类ID', 400));
    }

    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(400).json(error('分类不存在', 400));
    }

    // 处理标签
    let processedTags = [];
    if (tags) {
      if (Array.isArray(tags)) {
        processedTags = tags.map(tag => tag.trim()).filter(tag => tag);
      } else if (typeof tags === 'string') {
        processedTags = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      }
    }

    // 创建文章
    const articleData = {
      title,
      content,
      summary: summary || (content ? content.substring(0, Math.min(200, content.length)) : ''),
      category: new mongoose.Types.ObjectId(category),
      author: new mongoose.Types.ObjectId(req.user.id),
      tags: processedTags,
      coverImage,
      status: status || 'draft'
    };

    const article = await Article.create(articleData);

    // 重新查询并 populate
    const populatedArticle = await Article.findById(article._id)
      .populate('category', 'name')
      .populate('author', 'username');

    res.status(201).json(success(populatedArticle, '文章创建成功'));
  } catch (err) {
    next(err);
  }
};

// 更新文章
const updateArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      title, 
      content, 
      summary, 
      category, 
      tags, 
      coverImage, 
      status 
    } = req.body;

    // 验证文章ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的文章ID', 400));
    }

    // 检查文章是否存在
    const article = await Article.findById(id);
    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 检查权限
    if (!hasPermission(article, req.user)) {
      return res.status(403).json(error('没有权限修改此文章', 403));
    }

    // 构建更新数据
    const updateData = {
      updatedAt: Date.now()
    };

    // 标题
    if (title !== undefined && title !== null) {
      updateData.title = title;
    }

    // 内容
    if (content !== undefined && content !== null) {
      updateData.content = content;
    }

    // 摘要
    if (summary !== undefined) {
      updateData.summary = summary;
    }

    // 分类 - 验证新分类
    if (category !== undefined && category !== null) {
      if (!mongoose.Types.ObjectId.isValid(category)) {
        return res.status(400).json(error('无效的分类ID', 400));
      }
      
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(400).json(error('分类不存在', 400));
      }
      
      updateData.category = new mongoose.Types.ObjectId(category);
    }

    // 标签
    if (tags !== undefined) {
      let processedTags = [];
      if (Array.isArray(tags)) {
        processedTags = tags.map(tag => tag.trim()).filter(tag => tag);
      } else if (typeof tags === 'string') {
        processedTags = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      }
      updateData.tags = processedTags;
    }

    // 封面
    if (coverImage !== undefined) {
      updateData.coverImage = coverImage;
    }

    // 状态
    if (status !== undefined && status !== null) {
      if (!['draft', 'published'].includes(status)) {
        return res.status(400).json(error('无效的状态值', 400));
      }
      updateData.status = status;
    }

    // 执行更新
    await Article.findByIdAndUpdate(id, updateData, { runValidators: true });

    // 重新查询获取最新数据
    const updatedArticle = await Article.findById(id)
      .populate('category', 'name')
      .populate('author', 'username');

    res.json(success(updatedArticle, '文章更新成功'));
  } catch (err) {
    next(err);
  }
};

// 删除文章
const deleteArticle = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 验证ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json(error('无效的文章ID', 400));
    }

    // 查找文章
    const article = await Article.findById(id);
    
    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 检查权限
    if (!hasPermission(article, req.user)) {
      return res.status(403).json(error('没有权限删除此文章', 403));
    }

    // 执行删除
    await Article.findByIdAndDelete(id);

    res.json(success(null, '文章删除成功'));
  } catch (err) {
    next(err);
  }
};

// 批量删除文章
const batchDeleteArticles = async (req, res, next) => {
  try {
    const { ids } = req.body;

    // 验证参数
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json(error('请选择要删除的文章', 400));
    }

    // 限制批量删除数量
    if (ids.length > 100) {
      return res.status(400).json(error('一次最多删除100篇文章', 400));
    }

    // 过滤有效的ObjectId
    const validIds = ids.filter(id => mongoose.Types.ObjectId.isValid(id));
    
    if (validIds.length === 0) {
      return res.status(400).json(error('没有有效的文章ID', 400));
    }

    // 转换为ObjectId
    const objectIds = validIds.map(id => new mongoose.Types.ObjectId(id));

    // 获取所有文章
    const articles = await Article.find({ _id: { $in: objectIds } });

    if (articles.length === 0) {
      return res.status(404).json(error('没有找到要删除的文章', 404));
    }

    // 检查权限 - 区分管理员和普通用户
    let unauthorizedCount = 0;
    let allowedIds = [];

    if (req.user.role === 'admin') {
      // 管理员可以删除所有
      allowedIds = objectIds;
    } else {
      // 普通用户只能删除自己的
      const userId = new mongoose.Types.ObjectId(req.user.id);
      
      for (const article of articles) {
        const authorId = article.author;
        if (authorId && authorId.toString() === userId.toString()) {
          allowedIds.push(article._id);
        } else {
          unauthorizedCount++;
        }
      }
    }

    if (allowedIds.length === 0) {
      return res.status(403).json(
        error('没有权限删除这些文章', 403, { unauthorizedCount })
      );
    }

    // 执行删除
    const result = await Article.deleteMany({ _id: { $in: allowedIds } });

    const responseData = {
      deletedCount: result.deletedCount,
      totalRequested: ids.length,
      validIds: validIds.length
    };

    if (unauthorizedCount > 0) {
      responseData.unauthorizedCount = unauthorizedCount;
      res.json(
        success(
          responseData,
          `成功删除 ${result.deletedCount} 篇文章，${unauthorizedCount} 篇没有权限`
        )
      );
    } else {
      res.json(
        success(
          responseData,
          `成功删除 ${result.deletedCount} 篇文章`
        )
      );
    }
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getArticles,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  batchDeleteArticles
};
