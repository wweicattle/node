require('dotenv').config();
const { Sequelize } = require('sequelize');

// 创建Sequelize实例
const sequelize = new Sequelize(
  process.env.DB_NAME || 'boblog2',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || 'wuwei.199262',
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: 'mysql',
    logging: console.log
  }
);

async function checkTables() {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 查询所有表
    const tables = await sequelize.getQueryInterface().showAllSchemas();
    console.log('数据库中的所有表:', tables);
    
    // 查询users表结构
    const tableInfo = await sequelize.getQueryInterface().describeTable('users');
    console.log('users表结构:', tableInfo);
    
    // 查询boblog2表结构（如果存在）
    try {
      const boblog2TableInfo = await sequelize.getQueryInterface().describeTable('boblog2');
      console.log('boblog2表结构:', boblog2TableInfo);
    } catch (error) {
      console.log('boblog2表不存在或无法访问');
    }
    
  } catch (error) {
    console.error('检查表结构时出错:', error);
  } finally {
    await sequelize.close();
  }
}

checkTables();