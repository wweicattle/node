const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');

const router = new Router();
router.use(auth);

router.get('/', async (ctx) => {
  const db = getDB();
  const accounts = db.prepare(
    'SELECT * FROM accounts WHERE user_id = ? ORDER BY is_default DESC, created_at ASC'
  ).all(ctx.state.user.id);

  // 计算每个账户的总资产（含转入转出）
  ctx.body = { code: 200, data: accounts };
});

router.post('/', async (ctx) => {
  const { name, type, balance, icon, color, note, include_in_total } = ctx.request.body;
  if (!name || !type) { ctx.status = 400; ctx.body = { code: 400, msg: '名称和类型不能为空' }; return; }
  const db = getDB();
  const r = db.prepare(
    'INSERT INTO accounts (user_id, name, type, balance, icon, color, note, include_in_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(ctx.state.user.id, name, type, balance || 0, icon || '💰', color || '#4CAF50', note || '', include_in_total !== false ? 1 : 0);
  ctx.body = { code: 200, data: { id: r.lastInsertRowid } };
});

router.put('/:id', async (ctx) => {
  const { name, type, balance, icon, color, note, include_in_total } = ctx.request.body;
  const db = getDB();
  db.prepare(
    'UPDATE accounts SET name=?, type=?, balance=?, icon=?, color=?, note=?, include_in_total=? WHERE id=? AND user_id=?'
  ).run(name, type, balance, icon, color, note, include_in_total !== false ? 1 : 0, ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '更新成功' };
});

router.delete('/:id', async (ctx) => {
  const db = getDB();
  const hasTransactions = db.prepare('SELECT id FROM transactions WHERE account_id = ? LIMIT 1').get(ctx.params.id);
  if (hasTransactions) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '该账户有交易记录，无法删除' };
    return;
  }
  db.prepare('DELETE FROM accounts WHERE id=? AND user_id=?').run(ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
