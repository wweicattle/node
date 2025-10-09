const express = require('express');
const router = express.Router();
const dataController = require('../controllers/dataController');
const { authenticateToken } = require('../middleware/auth');

// CRUD接口示例 (受保护的路由)
router.get('/items', authenticateToken, dataController.getItems);
router.get('/items/:id', authenticateToken, dataController.getItemById);
router.post('/items', authenticateToken, dataController.createItem);
router.put('/items/:id', authenticateToken, dataController.updateItem);
router.delete('/items/:id', authenticateToken, dataController.deleteItem);

// 第三方服务接口
router.get('/third-party', authenticateToken, dataController.getThirdPartyData);

// 邮件发送接口
router.get('/send-email', authenticateToken, dataController.sendEmail);

module.exports = router;