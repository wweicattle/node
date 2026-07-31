const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');
const dayjs = require('dayjs');

const router = new Router();
router.use(auth);

// 列表查询（支持分页、过滤）
router.get('/', async (ctx) => {
  const db = getDB();
  const {
    page = 1, limit = 30,
    type, category_id, account_id,
    start_date, end_date,
    mood, keyword,
    year, month
  } = ctx.query;

  const uid = ctx.state.user.id;
  let where = 'WHERE t.user_id = ?';
  const params = [uid];

  if (type) { where += ' AND t.type = ?'; params.push(type); }
  if (category_id) { where += ' AND t.category_id = ?'; params.push(category_id); }
  if (account_id) { where += ' AND t.account_id = ?'; params.push(account_id); }
  if (mood) { where += ' AND t.mood = ?'; params.push(mood); }
  if (keyword) { where += ' AND (t.note LIKE ? OR t.location LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }

  if (year && month) {
    const startD = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).format('YYYY-MM-DD');
    const endD = dayjs(startD).endOf('month').format('YYYY-MM-DD');
    where += ' AND t.date >= ? AND t.date <= ?';
    params.push(startD, endD);
  } else {
    if (start_date) { where += ' AND t.date >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND t.date <= ?'; params.push(end_date); }
  }

  const baseSql = `
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts a ON t.account_id = a.id
    ${where}
  `;

  const totalRow = db.prepare(`SELECT COUNT(*) as cnt ${baseSql}`).get(...params);
  const offset = (Number(page) - 1) * Number(limit);
  const rows = db.prepare(`
    SELECT t.*,
      c.name as cat_name, c.icon as cat_icon, c.color as cat_color,
      a.name as acc_name, a.icon as acc_icon
    ${baseSql}
    ORDER BY t.date DESC, t.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, Number(limit), offset);

  ctx.body = {
    code: 200,
    data: {
      list: rows,
      total: totalRow.cnt,
      page: Number(page),
      limit: Number(limit)
    }
  };
});

// 按日期分组（账单流水，每天一组）
router.get('/grouped', async (ctx) => {
  const db = getDB();
  const { year, month } = ctx.query;
  const uid = ctx.state.user.id;
  const y = year || dayjs().year();
  const m = month || dayjs().month() + 1;
  const startD = dayjs(`${y}-${String(m).padStart(2, '0')}-01`).format('YYYY-MM-DD');
  const endD = dayjs(startD).endOf('month').format('YYYY-MM-DD');

  const rows = db.prepare(`
    SELECT t.*,
      c.name as cat_name, c.icon as cat_icon, c.color as cat_color,
      a.name as acc_name, a.icon as acc_icon
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts a ON t.account_id = a.id
    WHERE t.user_id = ? AND t.date >= ? AND t.date <= ?
    ORDER BY t.date DESC, t.created_at DESC
  `).all(uid, startD, endD);

  // 按日期分组
  const grouped = {};
  for (const row of rows) {
    if (!grouped[row.date]) grouped[row.date] = { date: row.date, income: 0, expense: 0, items: [] };
    grouped[row.date].items.push(row);
    if (row.type === 'income') grouped[row.date].income += row.amount;
    if (row.type === 'expense') grouped[row.date].expense += row.amount;
  }

  ctx.body = { code: 200, data: Object.values(grouped) };
});

// 单条详情
router.get('/:id', async (ctx) => {
  const db = getDB();
  const row = db.prepare(`
    SELECT t.*, c.name as cat_name, c.icon as cat_icon, c.color as cat_color, a.name as acc_name
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts a ON t.account_id = a.id
    WHERE t.id = ? AND t.user_id = ?
  `).get(ctx.params.id, ctx.state.user.id);
  if (!row) { ctx.status = 404; ctx.body = { code: 404, msg: '记录不存在' }; return; }
  ctx.body = { code: 200, data: row };
});

// 新增记录
router.post('/', async (ctx) => {
  const { account_id, category_id, type, amount, date, time, note, location, mood, weather } = ctx.request.body;
  if (!account_id || !category_id || !type || !amount || !date) {
    ctx.status = 400;
    ctx.body = { code: 400, msg: '缺少必填字段' };
    return;
  }
  const db = getDB();
  const uid = ctx.state.user.id;

  // 验证账户归属
  const acc = db.prepare('SELECT id, balance FROM accounts WHERE id = ? AND user_id = ?').get(account_id, uid);
  if (!acc) { ctx.status = 404; ctx.body = { code: 404, msg: '账户不存在' }; return; }

  const r = db.prepare(`
    INSERT INTO transactions (user_id, account_id, category_id, type, amount, date, time, note, location, mood, weather)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uid, account_id, category_id, type, Math.abs(parseFloat(amount)), date, time || '00:00', note || '', location || '', mood || 3, weather || '');

  // 更新账户余额
  if (type === 'expense') {
    db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(Math.abs(parseFloat(amount)), account_id);
  } else if (type === 'income') {
    db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(Math.abs(parseFloat(amount)), account_id);
  }

  ctx.body = { code: 200, msg: '记账成功', data: { id: r.lastInsertRowid } };
});

// 修改记录
router.put('/:id', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const old = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?').get(ctx.params.id, uid);
  if (!old) { ctx.status = 404; ctx.body = { code: 404, msg: '记录不存在' }; return; }

  const { account_id, category_id, type, amount, date, time, note, location, mood, weather } = ctx.request.body;

  // 回滚旧的余额变化
  if (old.type === 'expense') db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(old.amount, old.account_id);
  else if (old.type === 'income') db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(old.amount, old.account_id);

  db.prepare(`
    UPDATE transactions SET account_id=?, category_id=?, type=?, amount=?, date=?, time=?, note=?, location=?, mood=?, weather=?
    WHERE id=? AND user_id=?
  `).run(account_id, category_id, type, Math.abs(parseFloat(amount)), date, time || '00:00', note || '', location || '', mood || 3, weather || '', ctx.params.id, uid);

  // 应用新余额变化
  if (type === 'expense') db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(Math.abs(parseFloat(amount)), account_id);
  else if (type === 'income') db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(Math.abs(parseFloat(amount)), account_id);

  ctx.body = { code: 200, msg: '更新成功' };
});

// 删除记录
router.delete('/:id', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const t = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?').get(ctx.params.id, uid);
  if (!t) { ctx.status = 404; ctx.body = { code: 404, msg: '记录不存在' }; return; }

  if (t.type === 'expense') db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(t.amount, t.account_id);
  else if (t.type === 'income') db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(t.amount, t.account_id);

  db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').run(ctx.params.id, uid);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
