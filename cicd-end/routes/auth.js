const Router = require('koa-router');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDB } = require('../db/init');

const router = new Router();
const SECRET = process.env.JWT_SECRET || 'xiaozhangben_secret_2024_koa';

router.post('/register', async (ctx) => {
  const { username, password, nickname } = ctx.request.body;
  if (!username || !password) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '用户名和密码不能为空' };
    return;
  }
  const db = getDB();
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
    ctx.status = 409;
    ctx.body = { code: 409, msg: '用户名已被占用' };
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  const r = db.prepare('INSERT INTO users (username, password, nickname) VALUES (?, ?, ?)').run(username, hash, nickname || username);

  // 创建默认钱包账户
  db.prepare('INSERT INTO accounts (user_id, name, type, icon, is_default) VALUES (?, ?, ?, ?, 1)').run(r.lastInsertRowid, '现金', 'cash', '💵', );
  db.prepare('INSERT INTO accounts (user_id, name, type, icon) VALUES (?, ?, ?, ?)').run(r.lastInsertRowid, '银行卡', 'bank', '🏦');
  db.prepare('INSERT INTO accounts (user_id, name, type, icon) VALUES (?, ?, ?, ?)').run(r.lastInsertRowid, '微信钱包', 'wechat', '💚');

  const token = jwt.sign({ id: r.lastInsertRowid, username }, SECRET, { expiresIn: '30d' });
  ctx.body = { code: 200, msg: '注册成功', data: { token, id: r.lastInsertRowid, username, nickname: nickname || username } };
});

router.post('/login', async (ctx) => {
  const { username, password } = ctx.request.body;
  if (!username || !password) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '请填写用户名和密码' };
    return;
  }
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    ctx.status = 401;
    ctx.body = { code: 401, msg: '用户名或密码错误' };
    return;
  }
  const token = jwt.sign({ id: user.id, username: user.username }, SECRET, { expiresIn: '30d' });
  ctx.body = {
    code: 200, msg: '登录成功',
    data: { token, id: user.id, username: user.username, nickname: user.nickname, currency: user.currency, theme: user.theme }
  };
});

router.get('/profile', require('../middleware/auth'), async (ctx) => {
  const db = getDB();
  const user = db.prepare('SELECT id, username, nickname, avatar, currency, theme, created_at FROM users WHERE id = ?').get(ctx.state.user.id);
  ctx.body = { code: 200, data: user };
});

router.put('/profile', require('../middleware/auth'), async (ctx) => {
  const { nickname, currency, theme } = ctx.request.body;
  const db = getDB();
  db.prepare('UPDATE users SET nickname = ?, currency = ?, theme = ? WHERE id = ?').run(nickname, currency, theme, ctx.state.user.id);
  ctx.body = { code: 200, msg: '保存成功' };
});

router.put('/password', require('../middleware/auth'), async (ctx) => {
  const { oldPassword, newPassword } = ctx.request.body;
  const db = getDB();
  const user = db.prepare('SELECT password FROM users WHERE id = ?').get(ctx.state.user.id);
  if (!(await bcrypt.compare(oldPassword, user.password))) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '原密码错误' };
    return;
  }
  const hash = await bcrypt.hash(newPassword, 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, ctx.state.user.id);
  ctx.body = { code: 200, msg: '密码已更新' };
});

module.exports = router;
