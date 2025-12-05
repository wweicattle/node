const { DataTypes } = require('sequelize');
const { sequelize, useDatabase } = require('../config/db');

let User = null;

if (useDatabase && sequelize) {
  // 定义用户模型
  User = sequelize.define('users', {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      openid: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
      },
      nickname: {
        type: DataTypes.STRING,
        allowNull: true
      },
      avatar: {
        type: DataTypes.STRING,
        allowNull: true
      },
      image: {
        type: DataTypes.BLOB,
        allowNull: true
      }
    }, {
      tableName: 'users',
      timestamps: false , // 如果数据库表中没有时间戳字段，则设为false
    });
} else {
  // 数据库未启用时提供模拟实现
  User = {
    findOne: async (options) => {
      // 模拟查找用户
      if (options.where && options.where.openid) {
        // 返回模拟用户数据
        return {
          id: 1,
          openid: options.where.openid,
          nickname: '测试用户',
          avatar: '',
          save: async () => {},
          destroy: async () => {}
        };
      }
      return null;
    },
    create: async (data) => {
      // 模拟创建用户
      return {
        id: Math.floor(Math.random() * 1000),
        ...data,
        save: async () => {},
        destroy: async () => {}
      };
    },
    findByPk: async (id) => {
      // 模拟根据ID查找用户
      return {
        id,
        openid: `openid_${id}`,
        nickname: `用户${id}`,
        avatar: '',
        save: async () => {},
        destroy: async () => {}
      };
    }
  };
}

module.exports = User;