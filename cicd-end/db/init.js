const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || './data/accounting.db';

// 如果设置 USE_MOCK=true，则使用内存模拟数据，避免依赖 native 模块
if (process.env.USE_MOCK === 'true') {
  const mock = {
    tables: {
      users: [],
      accounts: [],
      categories: [],
      tags: [],
      transactions: [],
      transaction_tags: [],
      budgets: [],
      goals: [],
      splits: [],
      split_members: [],
    },
    nextId: {},
  };

  // 初始化 id 计数器
  for (const t of Object.keys(mock.tables)) mock.nextId[t] = 1;

  // 简单的 SQL 模拟器，支持项目当前使用的常见查询/插入/更新/删除模式
  function prepare(sql) {
    const s = sql.trim();
    const isSelect = s.toUpperCase().startsWith('SELECT');
    const isInsert = s.toUpperCase().startsWith('INSERT');
    const isUpdate = s.toUpperCase().startsWith('UPDATE');
    const isDelete = s.toUpperCase().startsWith('DELETE');

    return {
      all: (params) => {
        try {
          if (/FROM accounts/i.test(s)) {
            const userId = Array.isArray(params) ? params[0] : params;
            return mock.tables.accounts.filter(a => a.user_id == userId).sort((a,b)=> (b.is_default||0)-(a.is_default||0));
          }
          if (/FROM categories/i.test(s)) {
            return mock.tables.categories;
          }
        } catch (e) { return []; }
        return [];
      },
      get: (params) => {
        if (/FROM users WHERE username = \?/i.test(s)) {
          const username = params;
          return mock.tables.users.find(u => u.username === username) || null;
        }
        if (/SELECT COUNT\(\*\) as c FROM categories/i.test(s)) {
          return { c: mock.tables.categories.length };
        }
        if (/FROM transactions WHERE account_id = \? LIMIT 1/i.test(s)) {
          const id = Array.isArray(params) ? params[0] : params;
          return mock.tables.transactions.find(t => t.account_id == id) || null;
        }
        if (/FROM users WHERE id = \?/i.test(s)) {
          const id = Array.isArray(params) ? params[0] : params;
          const u = mock.tables.users.find(x => x.id == id);
          if (!u) return null;
          const { password, ...rest } = u;
          return rest;
        }
        if (/FROM users WHERE username = \?/i.test(s) || /FROM users WHERE id = \?/i.test(s)) {
          const key = Array.isArray(params) ? params[0] : params;
          return mock.tables.users.find(u => u.username === key || u.id == key) || null;
        }
        return null;
      },
      run: (params) => {
        // 支持多参数或单参数
        const args = Array.isArray(params) ? params : Array.from(arguments);
        if (/INSERT INTO users/i.test(s)) {
          const username = args[0];
          const password = args[1];
          const nickname = args[2] || username;
          const id = mock.nextId.users++;
          mock.tables.users.push({ id, username, password, nickname, avatar: '', currency: 'CNY', theme: 'light', created_at: new Date().toISOString() });
          return { lastInsertRowid: id };
        }
        if (/INSERT INTO accounts/i.test(s)) {
          const id = mock.nextId.accounts++;
          // 找到参数序列中 user_id 和 name、type 等（大多数插入会传入 user_id 为第一项）
          const user_id = args[0];
          const name = args[1] || '账户';
          const type = args[2] || 'cash';
          const icon = args[3] || '💰';
          const is_default = s.includes('is_default') ? 1 : 0;
          mock.tables.accounts.push({ id, user_id, name, type, balance: 0, icon, color: '#4CAF50', is_default, include_in_total:1, note:'', created_at: new Date().toISOString() });
          return { lastInsertRowid: id };
        }
        if (/UPDATE accounts SET/i.test(s)) {
          const id = args[args.length-2];
          const user_id = args[args.length-1];
          const acc = mock.tables.accounts.find(a => a.id == id && a.user_id == user_id);
          if (acc) {
            // 简单地把请求体里可能的字段合并（调用方会用完整字段）
            // 这里不解析 SQL 字段顺序，假设调用时顺序固定在路由中
            const [name, type, balance, icon, color, note, include_in_total] = args.slice(0,7);
            if (name !== undefined) acc.name = name;
            if (type !== undefined) acc.type = type;
            if (balance !== undefined) acc.balance = balance;
            if (icon !== undefined) acc.icon = icon;
            if (color !== undefined) acc.color = color;
            if (note !== undefined) acc.note = note;
            if (include_in_total !== undefined) acc.include_in_total = include_in_total;
          }
          return { changes: acc ? 1 : 0 };
        }
        if (/DELETE FROM accounts/i.test(s)) {
          const id = args[0];
          const user_id = args[1];
          const idx = mock.tables.accounts.findIndex(a => a.id == id && a.user_id == user_id);
          if (idx >= 0) { mock.tables.accounts.splice(idx,1); return { changes:1 }; }
          return { changes:0 };
        }
        return { changes: 0 };
      }
    };
  }

  async function initDB() {
    // 创建一个默认 demo 用户（密码：demo）以及一些示例账户和分类
    const pw = await bcrypt.hash('demo', 10);
    const uid = mock.nextId.users++;
    mock.tables.users.push({ id: uid, username: 'demo', password: pw, nickname: '演示用户', avatar:'', currency:'CNY', theme:'light', created_at: new Date().toISOString() });

    // 三个默认账户
    mock.tables.accounts.push({ id: mock.nextId.accounts++, user_id: uid, name: '现金', type: 'cash', balance: 1000, icon: '💵', color:'#4CAF50', is_default:1, include_in_total:1, note:'', created_at: new Date().toISOString() });
    mock.tables.accounts.push({ id: mock.nextId.accounts++, user_id: uid, name: '银行卡', type: 'bank', balance: 5000, icon: '🏦', color:'#2196F3', is_default:0, include_in_total:1, note:'', created_at: new Date().toISOString() });
    mock.tables.accounts.push({ id: mock.nextId.accounts++, user_id: uid, name: '微信钱包', type: 'wechat', balance: 300, icon: '💚', color:'#00C853', is_default:0, include_in_total:1, note:'', created_at: new Date().toISOString() });

    // 默认分类（简化版）
    const defaultCats = [
      { name: '餐饮', type: 'expense' }, { name: '购物', type: 'expense' }, { name: '交通', type: 'expense' },
      { name: '工资', type: 'income' }
    ];
    for (const c of defaultCats) mock.tables.categories.push({ id: mock.nextId.categories++, user_id: null, name: c.name, type: c.type, icon:'', color:'#9E9E9E', parent_id:null, sort_order:0, created_at:new Date().toISOString() });

    console.log('✅ 模拟数据库初始化完成（USE_MOCK=true）');
  }

  function getDB() { return { prepare }; }

  module.exports = { getDB, initDB };
}

// } else {
//   // 默认使用真实 sqlite 实现（已注释，改用 USE_MOCK=true 模式）
//   const Database = require('better-sqlite3');
//   let db;
//   function getDB() {
//     if (!db) {
//       db = new Database(path.resolve(DB_PATH));
//       db.pragma('journal_mode = WAL');
//       db.pragma('foreign_keys = ON');
//     }
//     return db;
//   }
//
//   function initDB() {
//     const db = getDB();
//
//     db.exec(`
//       -- 用户表
//       CREATE TABLE IF NOT EXISTS users (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         username TEXT UNIQUE NOT NULL,
//         password TEXT NOT NULL,
//         nickname TEXT DEFAULT '',
//         avatar TEXT DEFAULT '',
//         currency TEXT DEFAULT 'CNY',
//         theme TEXT DEFAULT 'light',
//         created_at DATETIME DEFAULT CURRENT_TIMESTAMP
//       );
//
//       -- 账户表（钱包/银行卡/信用卡等）
//       CREATE TABLE IF NOT EXISTS accounts (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         user_id INTEGER NOT NULL,
//         name TEXT NOT NULL,
//         type TEXT NOT NULL DEFAULT 'cash',
//         balance REAL NOT NULL DEFAULT 0,
//         icon TEXT DEFAULT '💰',
//         color TEXT DEFAULT '#4CAF50',
//         is_default INTEGER DEFAULT 0,
//         include_in_total INTEGER DEFAULT 1,
//         note TEXT DEFAULT '',
//         created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
//         FOREIGN KEY (user_id) REFERENCES users(id)
//       );
//
//       -- 分类表
//       CREATE TABLE IF NOT EXISTS categories (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         user_id INTEGER,
//         name TEXT NOT NULL,
//         type TEXT NOT NULL,
//         icon TEXT DEFAULT '📝',
//         color TEXT DEFAULT '#9E9E9E',
//         parent_id INTEGER DEFAULT NULL,
//         sort_order INTEGER DEFAULT 0,
//         created_at DATETIME DEFAULT CURRENT_TIMESTAMP
//       );
//
//       -- 标签表
//       CREATE TABLE IF NOT EXISTS tags (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         user_id INTEGER NOT NULL,
//         name TEXT NOT NULL,
//         color TEXT DEFAULT '#2196F3',
//         FOREIGN KEY (user_id) REFERENCES users(id)
//       );
//     `);
//
//     const count = db.prepare('SELECT COUNT(*) as c FROM categories WHERE user_id IS NULL').get();
//     if (count.c === 0) {
//       const insertCat = db.prepare(`
//         INSERT INTO categories (user_id, name, type, icon, color, sort_order)
//         VALUES (NULL, ?, ?, ?, ?, ?)
//       `);
//       const expenses = [
//         ['餐饮', 'expense', '🍜', '#FF7043', 1],
//         ['购物', 'expense', '🛍️', '#EC407A', 2],
//         ['交通', 'expense', '🚌', '#42A5F5', 3],
//         ['娱乐', 'expense', '🎮', '#AB47BC', 4],
//         ['居家', 'expense', '🏠', '#66BB6A', 5],
//         ['医疗', 'expense', '💊', '#EF5350', 6],
//         ['教育', 'expense', '📚', '#26C6DA', 7],
//         ['美容', 'expense', '💄', '#FF80AB', 8],
//         ['旅行', 'expense', '✈️', '#FFA726', 9],
//         ['宠物', 'expense', '🐾', '#8D6E63', 10],
//         ['运动', 'expense', '🏃', '#29B6F6', 11],
//         ['数码', 'expense', '📱', '#5C6BC0', 12],
//         ['其他支出', 'expense', '💸', '#90A4AE', 99],
//       ];
//       const incomes = [
//         ['工资', 'income', '💼', '#4CAF50', 1],
//         ['奖金', 'income', '🎁', '#FFC107', 2],
//         ['兼职', 'income', '🛠️', '#009688', 3],
//         ['投资', 'income', '📈', '#3F51B5', 4],
//         ['租金', 'income', '🏘️', '#FF9800', 5],
//         ['红包', 'income', '🧧', '#F44336', 6],
//         ['其他收入', 'income', '💰', '#607D8B', 99],
//       ];
//       const insertMany = db.transaction((rows) => {
//         for (const row of rows) insertCat.run(...row);
//       });
//       insertMany([...expenses, ...incomes]);
//     }
//
//     console.log('✅ 数据库初始化完成');
//   }
//
//   module.exports = { getDB, initDB };
// }
