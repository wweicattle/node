const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');
const dayjs = require('dayjs');

const router = new Router();
router.use(auth);

router.get('/', async (ctx) => {
  const db = getDB();
  const goals = db.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY status ASC, created_at DESC').all(ctx.state.user.id);
  ctx.body = { code: 200, data: goals };
});

router.post('/', async (ctx) => {
  const { name, target_amount, deadline, icon, note } = ctx.request.body;
  if (!name || !target_amount) { ctx.status = 400; ctx.body = { code: 400, msg: '名称和目标金额不能为空' }; return; }
  const db = getDB();
  const r = db.prepare('INSERT INTO goals (user_id, name, target_amount, deadline, icon, note) VALUES (?, ?, ?, ?, ?, ?)').run(ctx.state.user.id, name, target_amount, deadline || null, icon || '🎯', note || '');
  ctx.body = { code: 200, data: { id: r.lastInsertRowid } };
});

// 存入金额
router.post('/:id/deposit', async (ctx) => {
  const { amount } = ctx.request.body;
  if (!amount || amount <= 0) { ctx.status = 400; ctx.body = { code: 400, msg: '存入金额无效' }; return; }
  const db = getDB();
  const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(ctx.params.id, ctx.state.user.id);
  if (!goal) { ctx.status = 404; ctx.body = { code: 404, msg: '目标不存在' }; return; }
  const newAmount = goal.current_amount + parseFloat(amount);
  const achieved = newAmount >= goal.target_amount;
  db.prepare('UPDATE goals SET current_amount = ?, status = ? WHERE id = ?').run(newAmount, achieved ? 'achieved' : 'active', goal.id);
  ctx.body = { code: 200, msg: achieved ? '🎉 恭喜！目标已达成！' : `成功存入 ¥${amount}`, data: { current_amount: newAmount, achieved } };
});

// 取出金额
router.post('/:id/withdraw', async (ctx) => {
  const { amount } = ctx.request.body;
  const db = getDB();
  const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(ctx.params.id, ctx.state.user.id);
  if (!goal) { ctx.status = 404; ctx.body = { code: 404, msg: '目标不存在' }; return; }
  const newAmount = Math.max(0, goal.current_amount - parseFloat(amount));
  db.prepare('UPDATE goals SET current_amount = ?, status = ? WHERE id = ?').run(newAmount, 'active', goal.id);
  ctx.body = { code: 200, msg: '已取出', data: { current_amount: newAmount } };
});

router.put('/:id', async (ctx) => {
  const { name, target_amount, deadline, icon, note, status } = ctx.request.body;
  const db = getDB();
  db.prepare('UPDATE goals SET name=?, target_amount=?, deadline=?, icon=?, note=?, status=? WHERE id=? AND user_id=?').run(name, target_amount, deadline || null, icon, note, status, ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '更新成功' };
});

router.delete('/:id', async (ctx) => {
  const db = getDB();
  db.prepare('DELETE FROM goals WHERE id=? AND user_id=?').run(ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
