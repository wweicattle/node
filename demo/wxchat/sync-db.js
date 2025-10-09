require('dotenv').config(); // 加载.env文件中的环境变量

const { sequelize, connectDB, useDatabase } = require('./config/db');
const User = require('./models/User');
const Item = require('./models/Item');

async function syncDatabase() {
  try {
    // 检查是否启用了数据库
    console.log('USE_DATABASE 环境变量:', process.env.USE_DATABASE);
    console.log('useDatabase 变量值:', useDatabase);
    
    if (!useDatabase) {
      console.log('数据库未启用，跳过同步');
      process.exit(0);
    }
    
    // 初始化数据库连接
    await connectDB();
    
    console.log('sequelize 对象:', sequelize);
    
    if (sequelize) {
      // 同步模型到数据库（使用force: true会删除现有表并重新创建）
      await sequelize.sync({ force: true });
      console.log('数据库表同步完成');
    } else {
      console.log('数据库连接未初始化');
      process.exit(1);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('数据库同步失败:', error);
    process.exit(1);
  }
}

syncDatabase();