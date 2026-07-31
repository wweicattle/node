const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');

const router = new Router();
router.use(auth);

router.get('/', async (ctx) => {
  const db = getDB();
  const { type } = ctx.query;
  let sql = `SELECT * FROM categories WHERE (user_id IS NULL OR user_id = ?)`;
  const params = [ctx.state.user.id];
  if (type) { sql += ' AND type = ?'; params.push(type); }
  sql += ' ORDER BY user_id IS NULL DESC, sort_order ASC, id ASC';
  const rows = db.prepare(sql).all(...params);
  ctx.body = { code: 200, data: rows };
});

router.post('/', async (ctx) => {
  const { name, type, icon, color } = ctx.request.body;
  if (!name || !type) { ctx.status = 400; ctx.body = { code: 400, msg: '名称和类型不能为空' }; return; }
  const db = getDB();
  const r = db.prepare('INSERT INTO categories (user_id, name, type, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, 50)').run(ctx.state.user.id, name, type, icon || '📝', color || '#9E9E9E');
  ctx.body = { code: 200, data: { id: r.lastInsertRowid } };
});

router.put('/:id', async (ctx) => {
  const { name, icon, color } = ctx.request.body;
  const db = getDB();
  db.prepare('UPDATE categories SET name=?, icon=?, color=? WHERE id=? AND user_id=?').run(name, icon, color, ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '更新成功' };
});

router.delete('/:id', async (ctx) => {
  const db = getDB();
  const cat = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(ctx.params.id, ctx.state.user.id);
  if (!cat) { ctx.status = 404; ctx.body = { code: 404, msg: '分类不存在或无权删除' }; return; }
  db.prepare('DELETE FROM categories WHERE id=?').run(ctx.params.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
