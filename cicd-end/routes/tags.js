const Router = require('koa-router');
const auth = require('../middleware/auth');
const { getDB } = require('../db/init');

const router = new Router();
router.use(auth);

// 获取用户标签
router.get('/', async (ctx) => {
  const db = getDB();
  const tags = db.prepare('SELECT * FROM tags WHERE user_id = ? ORDER BY id ASC').all(ctx.state.user.id);
  ctx.body = { code: 200, data: tags };
});

router.post('/', async (ctx) => {
  const { name, color } = ctx.request.body;
  if (!name) { ctx.status = 400; ctx.body = { code: 400, msg: '标签名不能为空' }; return; }
  const db = getDB();
  const r = db.prepare('INSERT INTO tags (user_id, name, color) VALUES (?, ?, ?)').run(ctx.state.user.id, name, color || '#2196F3');
  ctx.body = { code: 200, data: { id: r.lastInsertRowid, name, color: color || '#2196F3' } };
});

router.delete('/:id', async (ctx) => {
  const db = getDB();
  db.prepare('DELETE FROM transaction_tags WHERE tag_id = ?').run(ctx.params.id);
  db.prepare('DELETE FROM tags WHERE id = ? AND user_id = ?').run(ctx.params.id, ctx.state.user.id);
  ctx.body = { code: 200, msg: '已删除' };
});

module.exports = router;
