const Article = require('../models/Article');
const Category = require('../models/Category');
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

    // 构建查询条件
    const query = {};

    // 分类筛选
    if (category) {
      query.category = category;
    }

    // 状态筛选
    if (status) {
      query.status = status;
    }

    // 关键词搜索
    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { content: { $regex: keyword, $options: 'i' } },
        { tags: { $regex: keyword, $options: 'i' } }
      ];
    }

    // 排序
    const sort = {};
    sort[sortBy] = parseInt(sortOrder);

    // 分页
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    // 执行查询
    const articles = await Article.find(query)
      .populate('category', 'name')
      .populate('author', 'username')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // 获取总数
    const total = await Article.countDocuments(query);

    res.json(
      success({
        list: articles,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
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
    const article = await Article.findById(req.params.id)
      .populate('category', 'name')
      .populate('author', 'username');

    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 增加浏览量
    article.views += 1;
    await article.save();

    res.json(success(article, '获取文章详情成功'));
  } catch (err) {
    next(err);
  }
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

    const article = await Article.create({
      title,
      content,
      summary: summary || content.substring(0, 200),
      category,
      author: req.user.id,
      tags: processedTags,
      coverImage,
      status: status || 'draft'
    });

    await article.populate('category', 'name');
    await article.populate('author', 'username');

    res.status(201).json(success(article, '文章创建成功'));
  } catch (err) {
    next(err);
  }
};

// 更新文章
const updateArticle = async (req, res, next) => {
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

    // 检查文章是否存在
    let article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 检查是否是文章作者或管理员
    if (article.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json(error('没有权限修改此文章', 403));
    }

    // 检查分类是否存在（如果要修改分类）
    if (category && category !== article.category.toString()) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(400).json(error('分类不存在', 400));
      }
    }

    // 处理标签
    let processedTags = article.tags;
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        processedTags = tags.map(tag => tag.trim()).filter(tag => tag);
      } else if (typeof tags === 'string') {
        processedTags = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      }
    }

    // 更新文章
    const updateData = {
      updatedAt: Date.now()
    };

    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (summary !== undefined) updateData.summary = summary;
    if (category !== undefined) updateData.category = category;
    if (tags !== undefined) updateData.tags = processedTags;
    if (coverImage !== undefined) updateData.coverImage = coverImage;
    if (status !== undefined) updateData.status = status;

    article = await Article.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    await article.populate('category', 'name');
    await article.populate('author', 'username');

    res.json(success(article, '文章更新成功'));
  } catch (err) {
    next(err);
  }
};

// 删除文章
const deleteArticle = async (req, res, next) => {
  try {
    const article = await Article.findById(req.params.id);

    if (!article) {
      return res.status(404).json(error('文章不存在', 404));
    }

    // 检查是否是文章作者或管理员
    if (article.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json(error('没有权限删除此文章', 403));
    }

    await Article.findByIdAndDelete(req.params.id);

    res.json(success(null, '文章删除成功'));
  } catch (err) {
    next(err);
  }
};

// 批量删除文章
const batchDeleteArticles = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json(error('请选择要删除的文章', 400));
    }

    // 获取所有文章
    const articles = await Article.find({ _id: { $in: ids } });

    // 检查权限
    const unauthorizedArticles = articles.filter(
      article => article.author.toString() !== req.user.id && req.user.role !== 'admin'
    );

    if (unauthorizedArticles.length > 0) {
      return res.status(403).json(
        error('部分文章没有删除权限', 403, {
          unauthorizedCount: unauthorizedArticles.length
        })
      );
    }

    // 批量删除
    const result = await Article.deleteMany({ _id: { $in: ids } });

    res.json(
      success(
        { deletedCount: result.deletedCount },
        `成功删除 ${result.deletedCount} 篇文章`
      )
    );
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
