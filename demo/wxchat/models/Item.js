const { DataTypes } = require('sequelize');
const { sequelize, useDatabase } = require('../config/db');

let Item = null;

// 模拟数据存储
let items = [
  { id: 1, openid: 'openid_1', nickname: '用户1', avatar: 'avatar_url_1' },
  { id: 2, openid: 'openid_2', nickname: '用户2', avatar: 'avatar_url_2' }
];
let nextId = 3;
console.log(useDatabase && sequelize);

if (useDatabase && sequelize) {
  // 定义数据项模型
  Item = sequelize.define('Item', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    openid: {
      type: DataTypes.STRING,
      allowNull: false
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
    timestamps: false  // 如果数据库表中没有时间戳字段，则设为false
  });
  console.dir(Item);
} else {
  // 数据库未启用时提供模拟实现
  Item = {
    findAll: async (options) => {
    console.log(options);
    
      // 模拟查找所有项目
      return options;
    },
    findByPk: async (id) => {
      // 模拟根据ID查找项目
      return items.find(item => item.id == id) || null;
    },
    create: async (data) => {
      // 模拟创建项目
      const newItem = {
        id: nextId++,
        ...data,
      };
      items.push(newItem);
      return newItem;
    },
    save: async function () {
      // 模拟保存方法
      return this;
    },
    destroy: async function () {
      // 模拟删除方法
      const index = items.findIndex(item => item.id == this.id);
      if (index !== -1) {
        items.splice(index, 1);
      }
      return this;
    }
  };
}

module.exports = Item;