require('dotenv').config();
const Koa = require('koa');
const Router = require('koa-router');
const bodyParser = require('koa-bodyparser');
const cors = require('@koa/cors');
const path = require('path');
const fs = require('fs');

const { initDB } = require('./db/init');
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const categoryRoutes = require('./routes/categories');
const transactionRoutes = require('./routes/transactions');
const budgetRoutes = require('./routes/budgets');
const goalRoutes = require('./routes/goals');
const statsRoutes = require('./routes/stats');
const splitRoutes = require('./routes/split');
const tagsRoutes = require('./routes/tags');

// 确保 data 目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const app = new Koa();
const PORT = process.env.PORT || 3000;

// 初始化数据库
initDB();

app.use(cors({ origin: '*', credentials: true }));
app.use(bodyParser());

// 全局错误处理
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = { code: ctx.status, msg: err.message || '服务器错误' };
  }
});

// 挂载路由
const apiRouter = new Router({ prefix: '/api' });
apiRouter.use('/auth', authRoutes.routes());
apiRouter.use('/accounts', accountRoutes.routes());
apiRouter.use('/categories', categoryRoutes.routes());
apiRouter.use('/transactions', transactionRoutes.routes());
apiRouter.use('/budgets', budgetRoutes.routes());
apiRouter.use('/goals', goalRoutes.routes());
apiRouter.use('/stats', statsRoutes.routes());
apiRouter.use('/split', splitRoutes.routes());
apiRouter.use('/tags', tagsRoutes.routes());

app.use(apiRouter.routes()).use(apiRouter.allowedMethods());

// 健康检查
app.use(async (ctx) => {
  if (ctx.path === '/health') {
    ctx.body = { status: 'ok', time: new Date().toISOString() };
  } else {
    ctx.status = 404;
    ctx.body = { code: 404, msg: '接口不存在' };
  }
});

app.listen(PORT, () => {
  console.log(`✅ 小账本服务已启动: http://localhost:${PORT}`);
});
