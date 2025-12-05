const User = require('../models/User');
const { getAccessToken } = require('../utils/wechat');
const jwt = require('jsonwebtoken');

/**
 * 微信登录接口
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.wechatLogin = async (req, res) => {
  try {
    const { code } = req.body;
    
    if (!code) {
      return res.status(400).json({ message: '缺少登录凭证code' });
    }
    
    // 调用微信接口获取openid和session_key
    const wechatData = await getAccessToken(code);
    const { openid } = wechatData;
    
    // 查找或创建用户
    let user = null;
    if (User.findOne) {
      // 数据库模式
      user = await User.findOne({ where: { openid } });
      
      if (!user) {
        // 创建新用户
        user = await User.create({
          openid,
          nickname: `用户${Math.floor(Math.random() * 1000)}`,
          avatar: ''
        });
      }
    } else {
      // 模拟模式
      user = await User.findByPk(1); // 使用模拟用户
      user.openid = openid;
    }
    
    // 生成JWT token
    const token = jwt.sign(
      { userId: user.id, openid: user.openid },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        nickname: user.nickname || '默认昵称',
        avatar: user.avatar || ''
      }
    });
  } catch (error) {
    console.error('微信登录失败:', error);
    res.status(500).json({ message: '登录失败，请稍后重试' });
  }
};

/**
 * 获取用户信息
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.getUserInfo = async (req, res) => {
  try {
    const { id } = req.params;
    let user = null;
    
    if (User.findByPk) {
      // 数据库模式
      user = await User.findByPk(id);
    } else {
      // 模拟模式
      user = await User.findByPk(id);
    }
    
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    res.json({
      message: '获取用户信息成功',
      user: {
        id: user.id,
        nickname: user.nickname || '默认昵称',
        avatar: user.avatar || ''
      }
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({ message: '获取用户信息失败' });
  }
};