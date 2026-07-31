const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');
const dayjs = require('dayjs');

const router = new Router();
router.use(auth);

router.get('/', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const year = ctx.query.year || dayjs().year();
  const month = ctx.query.month || (dayjs().month() + 1);
  const startD = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).format('YYYY-MM-DD');
  const endD = dayjs(startD).endOf('month').format('YYYY-MM-DD');

  const budgets = db.prepare(`
    SELECT b.*, c.name as cat_name, c.icon as cat_icon, c.color as cat_color
    FROM budgets b
    LEFT JOIN categories c ON b.category_id = c.id
    WHERE b.user_id = ? AND b.year = ? AND (b.month = ? OR b.month IS NULL)
    ORDER BY b.category_id IS NULL DESC, b.id ASC
  `).all(uid, year, month);

  const result = budgets.map(b => {
    let spent = 0;
    if (b.category_id) {
      const r = db.prepare(`SELECT SUM(amount) as s FROM transactions WHERE user_id=? AND category_id=? AND type='expense' AND date>=? AND date<=?`).get(uid, b.category_id, startD, endD);
      spent = r.s || 0;
    } else {
      const r = db.prepare(`SELECT SUM(amount) as s FROM transactions WHERE user_id=? AND type='expense' AND date>=? AND date<=?`).get(uid, startD, endD);
      spent = r.s || 0;
    }
    const pct = b.amount > 0 ? Math.min(100, (spent / b.amount) * 100) : 0;
    return { ...b, spent, remaining: b.amount - spent, pct };
  });

  ctx.body = { code: 200, data: result };
});

router.post('/', async (ctx) => {
  const { category_id, amount, year, month } = ctx.request.body;
  if (!amount) { ctx.status = 400; ctx.body = { code: 400, msg: '预算金额不能为空' }; return; }
  const db = getDB();
  const uid = ctx.state.user.id;
  const y = year || dayjs().year();
  const m = month || (dayjs().month() + 1);

  // 存在则更新，否则插入
  const existing = db.prepare('SELECT id FROM budgets WHERE user_id=? AND category_id IS ? AND year=? AND month=?').get(uid, category_id || null, y, m);
  if (existing) {
    db.prepare('UPDATE budgets SET amount=? WHERE id=?').run(amount, existing.id);
    ctx.body = { code: 200, msg: '预算已更新' };
  } else {
    const r = db.prepare('INSERT INTO budgets (user_id, category_id, amount, year, month) VALUES (?, ?, ?, ?, ?)').run(uid, category_id || null, amount, y, m);
    ctx.body = { code: 200, data: { id: r.lastInsertRowid } };
  }
});

router.delete('/:id', async (ctx) => {
  const db = getDB();
  db.prepare('DELETE FROM budgets WHERE id=? AND user_id=?').run(ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
