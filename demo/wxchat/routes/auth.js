const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// 微信登录接口
router.post('/login', authController.wechatLogin);

// 获取用户信息接口
router.get('/user/:id', authController.getUserInfo);

module.exports = router;