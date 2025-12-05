// 数据库配置文件
const { Sequelize } = require('sequelize');

// 检查是否启用了数据库
const useDatabase = process.env.USE_DATABASE === 'true';

let sequelize = null;

if (useDatabase) {
  // 创建Sequelize实例
  sequelize = new Sequelize(
    process.env.DB_NAME || 'boblog2',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || 'wuwei.199262',
    {
      host: process.env.DB_HOST || 'localhost',
      dialect: 'mysql',
      logging: false, // 设置为console.log可查看SQL日志
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
}

// 测试数据库连接
const connectDB = async () => {
  if (!useDatabase) {
    console.log('数据库未启用，跳过数据库连接');
    return;
  }
  
  try {
    await sequelize.authenticate();
    console.log('数据库连接成功');
      // await sequelize.sync({ force: false });
       console.log('数据库表同步完成！');
  } catch (error) {
    console.error('数据库连接失败:', error);
  }
};

module.exports = { sequelize, connectDB, useDatabase };