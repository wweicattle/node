const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'xiaozhangben_secret_2024_koa';

module.exports = async function auth(ctx, next) {
  const raw = ctx.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : raw;
  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, msg: '请先登录' };
    return;
  }
  try {
    ctx.state.user = jwt.verify(token, SECRET);
    await next();
  } catch {
    ctx.status = 401;
    ctx.body = { code: 401, msg: 'Token 已过期，请重新登录' };
  }
};
