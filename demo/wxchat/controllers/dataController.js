const Item = require('../models/Item');
const User = require('../models/User');
const axios = require('axios');
const nodemailer = require('nodemailer');

/**const User = sequelize.define('User', {
  // 字段定义...
}, {
  tableName: 'users',  // 这里设置了表名
  timestamps: true
});
 * 获取所有项目
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.getItems = async (req, res) => {
  console.log(User);

  try {
    // 获取所有用户数据
    const users = await User.findAll();

    res.json({
      message: '获取用户列表成功',
      data: users || []
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({ message: '获取用户列表失败' });
  }
};

/**
 * 根据ID获取单个项目
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    let item = null;

    if (Item.findByPk) {
      // 数据库模式
      item = await Item.findByPk(id);
    } else {
      // 模拟模式
      item = await Item.findByPk(id);
    }

    if (!item) {
      return res.status(404).json({ message: '项目不存在' });
    }

    res.json({
      message: '获取项目成功',
      data: item
    });
  } catch (error) {
    console.error('获取项目失败:', error);
    res.status(500).json({ message: '获取项目失败' });
  }
};

/**
 * 创建新项目
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.createItem = async (req, res) => {
  try {
    const { title, content } = req.body;
    console.log(title, content);

    if (!title || !content) {
      return res.status(400).json({ message: '标题和内容不能为空' });
    }
    let item = await User.create({
      openid: '323',
      nickname: title,
      avatar: content,
      image: null,
    });
    // if (Item.create) {
    //   // 数据库模式
    //   item = await Item.create({
    //     title,
    //     content
    //   });
    // } else {
    //   // 模拟模式
    //   item = await Item.create({
    //     title,
    //     content
    //   });
    // }

    res.status(201).json({
      message: '创建项目成功',
      data: item
    });
  } catch (error) {
    console.error('创建项目失败:', error);
    res.status(500).json({ message: '创建项目失败' });
  }
};

/**
 * 更新项目
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    let item = null;
    if (Item.findByPk) {
      // 数据库模式
      item = await Item.findByPk(id);
    } else {
      // 模拟模式
      item = await Item.findByPk(id);
    }

    if (!item) {
      return res.status(404).json({ message: '项目不存在' });
    }

    // 更新字段
    if (title !== undefined) item.title = title;
    if (content !== undefined) item.content = content;

    if (item.save) {
      // 数据库模式
      await item.save();
    } else {
      // 模拟模式
      await item.save();
    }

    res.json({
      message: '更新项目成功',
      data: item
    });
  } catch (error) {
    console.error('更新项目失败:', error);
    res.status(500).json({ message: '更新项目失败' });
  }
};

/**
 * 删除项目
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    let item = null;

    if (Item.findByPk) {
      // 数据库模式
      item = await Item.findByPk(id);
    } else {
      // 模拟模式
      item = await Item.findByPk(id);
    }

    if (!item) {
      return res.status(404).json({ message: '项目不存在' });
    }

    if (item.destroy) {
      // 数据库模式
      await item.destroy();
    } else {
      // 模拟模式
      await item.destroy();
    }

    res.json({
      message: '删除项目成功',
      data: item
    });
  } catch (error) {
    console.error('删除项目失败:', error);
    res.status(500).json({ message: '删除项目失败' });
  }
};

/**
 * 请求第三方服务数据
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.getThirdPartyData = async (req, res) => {
  try {
    // 示例：请求一个公共API获取数据
    // 您可以根据需要修改URL和参数
    const thirdPartyUrl = 'https://jsonplaceholder.typicode.com/posts/2';
    
    // 发送GET请求到第三方服务
    const response = await axios.get(thirdPartyUrl);
    
     const items = await User.create({
      openid: '323',
      nickname: response.data.title,
      avatar: response.data.body,
      image: null,
    });
    // 返回第三方服务的数据给前端
    res.json({
      message: '获取第三方数据成功',
      data: response.data
    });
  } catch (error) {
    console.error('获取第三方数据失败:', error.message);
    // 根据错误类型返回不同的响应
    if (error.response) {
      // 第三方服务返回了错误响应
      res.status(error.response.status).json({
        message: '第三方服务错误',
        error: error.response.data
      });
    } else if (error.request) {
      // 请求发送但没有收到响应
      res.status(500).json({
        message: '无法连接到第三方服务',
        error: '请求超时或网络错误'
      });
    } else {
      // 其他错误
      res.status(500).json({
        message: '请求第三方服务时发生未知错误',
        error: error.message
      });
    }
  }
};

/**
 * 发送邮件
 * @param {Object} req - 请求对象
 * @param {Object} res - 响应对象
 */
exports.sendEmail = async (req, res) => {
  try {
    // 创建邮件传输器
    const transporter = nodemailer.createTransport({
      service: 'QQ', // 使用QQ邮箱服务
      auth: {
        user: process.env.EMAIL_USER || '996196542@qq.com', // 邮箱账号
        pass: process.env.EMAIL_PASS || 'wuwei.199262'     // 邮箱密码或授权码
      }
    });

    // 邮件内容
    const mailOptions = {
      from: process.env.EMAIL_USER || '996196542@qq.com',
      to: 'recipient@example.com', // 收件人邮箱，可以从请求中获取
      subject: '测试邮件',
      text: '测试测试中'
    };

    // 发送邮件
    const info = await transporter.sendMail(mailOptions);
    
    res.json({
      message: '邮件发送成功',
      data: info
    });
  } catch (error) {
    console.error('邮件发送失败:', error);
    res.status(500).json({ 
      message: '邮件发送失败',
      error: error.message 
    });
  }
};