const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { success, error } = require('../utils/response');

// 生成Token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

// 用户注册
const register = async (req, res, next) => {
  try {
    const { username, password, email } = req.body;

    // 检查用户是否已存在
    const existingUser = await User.findOne({ 
      $or: [{ username }, { email }] 
    });

    if (existingUser) {
      return res.status(400).json(
        error(existingUser.username === username ? '用户名已存在' : '邮箱已被注册', 400)
      );
    }

    // 创建新用户
    const user = await User.create({
      username,
      password,
      email
    });

    // 生成Token
    const token = generateToken(user);

    res.status(201).json(
      success({
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        },
        token
      }, '注册成功')
    );
  } catch (err) {
    next(err);
  }
};

// 用户登录
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // 检查用户是否存在并获取密码
    const user = await User.findOne({ username }).select('+password');

    if (!user) {
      return res.status(401).json(error('用户名或密码错误', 401));
    }

    // 验证密码
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json(error('用户名或密码错误', 401));
    }

    // 生成Token
    const token = generateToken(user);

    res.json(
      success({
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role
        },
        token
      }, '登录成功')
    );
  } catch (err) {
    next(err);
  }
};

// 获取当前用户信息
const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json(error('用户不存在', 404));
    }

    res.json(
      success({
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }, '获取用户信息成功')
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getCurrentUser
};
