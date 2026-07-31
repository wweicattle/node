const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');

const router = new Router();
router.use(auth);

// 获取分账账单列表
router.get('/', async (ctx) => {
  const db = getDB();
  const splits = db.prepare('SELECT * FROM splits WHERE user_id = ? ORDER BY date DESC').all(ctx.state.user.id);
  const result = splits.map(s => {
    const members = db.prepare('SELECT * FROM split_members WHERE split_id = ?').all(s.id);
    const paidCount = members.filter(m => m.paid).length;
    return { ...s, members, paidCount, total_members: members.length };
  });
  ctx.body = { code: 200, data: result };
});

// 获取单个分账详情
router.get('/:id', async (ctx) => {
  const db = getDB();
  const split = db.prepare('SELECT * FROM splits WHERE id = ? AND user_id = ?').get(ctx.params.id, ctx.state.user.id);
  if (!split) { ctx.status = 404; ctx.body = { code: 404, msg: '分账账单不存在' }; return; }
  const members = db.prepare('SELECT * FROM split_members WHERE split_id = ?').all(split.id);
  ctx.body = { code: 200, data: { ...split, members } };
});

// 创建分账账单
router.post('/', async (ctx) => {
  const { title, total_amount, date, note, members } = ctx.request.body;
  if (!title || !total_amount || !members || !members.length) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '标题、金额和成员不能为空' };
    return;
  }
  const db = getDB();
  const r = db.prepare('INSERT INTO splits (user_id, title, total_amount, date, note) VALUES (?, ?, ?, ?, ?)').run(ctx.state.user.id, title, total_amount, date || new Date().toISOString().split('T')[0], note || '');

  const insertMember = db.prepare('INSERT INTO split_members (split_id, name, amount, paid) VALUES (?, ?, ?, ?)');
  const insertAll = db.transaction((mems) => {
    for (const m of mems) insertMember.run(r.lastInsertRowid, m.name, m.amount, m.paid ? 1 : 0);
  });
  insertAll(members);

  ctx.body = { code: 200, data: { id: r.lastInsertRowid } };
});

// 标记成员已还款
router.put('/:id/members/:memberId/pay', async (ctx) => {
  const db = getDB();
  const split = db.prepare('SELECT * FROM splits WHERE id = ? AND user_id = ?').get(ctx.params.id, ctx.state.user.id);
  if (!split) { ctx.status = 404; ctx.body = { code: 404, msg: '不存在' }; return; }
  db.prepare('UPDATE split_members SET paid = 1 WHERE id = ? AND split_id = ?').run(ctx.params.memberId, split.id);

  // 检查是否全部还完
  const unpaid = db.prepare('SELECT COUNT(*) as c FROM split_members WHERE split_id = ? AND paid = 0').get(split.id);
  if (unpaid.c === 0) db.prepare("UPDATE splits SET status = 'settled' WHERE id = ?").run(split.id);

  ctx.body = { code: 200, msg: '已标记' };
});

// 删除分账账单
router.delete('/:id', async (ctx) => {
  const db = getDB();
  db.prepare('DELETE FROM split_members WHERE split_id = ?').run(ctx.params.id);
  db.prepare('DELETE FROM splits WHERE id = ? AND user_id = ?').run(ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
