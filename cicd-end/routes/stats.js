const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');
const dayjs = require('dayjs');

const router = new Router();
router.use(auth);

// 月度/年度总览
router.get('/overview', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const { year, month } = ctx.query;
  const y = year || dayjs().year();
  const m = month || (dayjs().month() + 1);
  const startD = dayjs(`${y}-${String(m).padStart(2, '0')}-01`).format('YYYY-MM-DD');
  const endD = dayjs(startD).endOf('month').format('YYYY-MM-DD');

  const summary = db.prepare(`
    SELECT
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense,
      COUNT(*)                                             as count
    FROM transactions WHERE user_id=? AND date>=? AND date<=?
  `).get(uid, startD, endD);

  // 分类支出排行
  const expenseByCategory = db.prepare(`
    SELECT c.name, c.icon, c.color, SUM(t.amount) as amount
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    WHERE t.user_id=? AND t.type='expense' AND t.date>=? AND t.date<=?
    GROUP BY t.category_id ORDER BY amount DESC LIMIT 10
  `).all(uid, startD, endD);

  // 每日收支明细（折线图用）
  const daily = db.prepare(`
    SELECT date,
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
    FROM transactions WHERE user_id=? AND date>=? AND date<=?
    GROUP BY date ORDER BY date ASC
  `).all(uid, startD, endD);

  // 账户余额汇总
  const accounts = db.prepare('SELECT name, icon, balance, color FROM accounts WHERE user_id=? AND include_in_total=1').all(uid);
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);

  ctx.body = { code: 200, data: { summary, expenseByCategory, daily, accounts, totalBalance } };
});

// 日历热力图数据
router.get('/calendar', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const { year, month } = ctx.query;
  const y = year || dayjs().year();
  const m = month || (dayjs().month() + 1);
  const startD = dayjs(`${y}-${String(m).padStart(2, '0')}-01`).format('YYYY-MM-DD');
  const endD = dayjs(startD).endOf('month').format('YYYY-MM-DD');

  const rows = db.prepare(`
    SELECT date,
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense,
      COUNT(*) as count
    FROM transactions WHERE user_id=? AND date>=? AND date<=?
    GROUP BY date
  `).all(uid, startD, endD);

  ctx.body = { code: 200, data: rows };
});

// 心情 vs 消费分析（特色功能）
router.get('/mood', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const { months = 3 } = ctx.query;
  const startD = dayjs().subtract(Number(months), 'month').format('YYYY-MM-DD');

  const moodStats = db.prepare(`
    SELECT mood, COUNT(*) as count, SUM(amount) as total, ROUND(AVG(amount), 2) as avg_amount
    FROM transactions WHERE user_id=? AND type='expense' AND date>=? AND mood > 0
    GROUP BY mood ORDER BY mood ASC
  `).all(uid, startD);

  // 最贵的心情购物
  const moodLabels = { 1: '😞 糟糕', 2: '😕 难过', 3: '😐 一般', 4: '😊 开心', 5: '🤩 兴奋' };
  const enriched = moodStats.map(r => ({ ...r, label: moodLabels[r.mood] || '' }));

  ctx.body = { code: 200, data: enriched };
});

// 消费趋势预测（简单移动平均）
router.get('/forecast', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = dayjs().subtract(i, 'month');
    const startD = d.startOf('month').format('YYYY-MM-DD');
    const endD = d.endOf('month').format('YYYY-MM-DD');
    const r = db.prepare(`SELECT SUM(amount) as s FROM transactions WHERE user_id=? AND type='expense' AND date>=? AND date<=?`).get(uid, startD, endD);
    months.push({ month: d.format('YYYY-MM'), expense: r.s || 0 });
  }

  const last3 = months.slice(-3).map(m => m.expense);
  const forecast = last3.reduce((a, b) => a + b, 0) / 3;
  const nextMonth = dayjs().add(1, 'month').format('YYYY-MM');

  ctx.body = { code: 200, data: { history: months, forecast: Math.round(forecast), nextMonth } };
});

// 财务健康评分（特色功能）
router.get('/score', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const startD = dayjs().subtract(3, 'month').format('YYYY-MM-DD');

  const summary = db.prepare(`
    SELECT SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
           SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
    FROM transactions WHERE user_id=? AND date>=?
  `).get(uid, startD);

  const budgetCount = db.prepare('SELECT COUNT(*) as c FROM budgets WHERE user_id=?').get(uid).c;
  const goalCount = db.prepare("SELECT COUNT(*) as c FROM goals WHERE user_id=? AND status='active'").get(uid).c;
  const txCount = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE user_id=? AND date>=?').get(uid, startD).c;

  const income = summary.income || 0;
  const expense = summary.expense || 0;
  const savingRate = income > 0 ? (income - expense) / income : 0;

  let score = 50;
  if (savingRate >= 0.3) score += 25;
  else if (savingRate >= 0.2) score += 15;
  else if (savingRate >= 0.1) score += 5;
  else if (savingRate < 0) score -= 20;

  if (budgetCount >= 3) score += 10;
  else if (budgetCount > 0) score += 5;
  if (goalCount >= 2) score += 10;
  else if (goalCount > 0) score += 5;
  if (txCount >= 30) score += 5;  // 坚持记账加分

  score = Math.max(0, Math.min(100, score));

  const levels = [
    { min: 85, label: '理财达人', desc: '你的财务状况非常健康，坚持下去！', color: '#10B981' },
    { min: 70, label: '财务稳健', desc: '做得不错！继续提高储蓄比例。', color: '#3B82F6' },
    { min: 55, label: '成长阶段', desc: '有意识地理财，再加把劲！', color: '#F59E0B' },
    { min: 0,  label: '需要关注', desc: '建议从记录每笔支出开始培养习惯。', color: '#EF4444' },
  ];
  const level = levels.find(l => score >= l.min);

  ctx.body = {
    code: 200,
    data: { score, level: level.label, desc: level.desc, color: level.color, savingRate, budgetCount, goalCount, txCount, income, expense }
  };
});

// 近 N 月收支趋势
router.get('/trend', async (ctx) => {
  const db = getDB();
  const uid = ctx.state.user.id;
  const { months = 6 } = ctx.query;
  const result = [];
  for (let i = Number(months) - 1; i >= 0; i--) {
    const d = dayjs().subtract(i, 'month');
    const startD = d.startOf('month').format('YYYY-MM-DD');
    const endD = d.endOf('month').format('YYYY-MM-DD');
    const r = db.prepare(`
      SELECT SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
             SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
      FROM transactions WHERE user_id=? AND date>=? AND date<=?
    `).get(uid, startD, endD);
    result.push({ month: d.format('MM月'), income: r.income || 0, expense: r.expense || 0 });
  }
  ctx.body = { code: 200, data: result };
});

module.exports = router;
