使用说明（模拟模式）

为了在本地快速启动后端并避免本机编译 native 模块（如 better-sqlite3），仓库提供了模拟数据模式：

- 启动模拟服务（Windows PowerShell）:

```powershell
Set-Location 'd:\zm\Project\cicd-end'
$env:USE_MOCK = 'true'
npm start
```

或使用 npm 脚本：

```powershell
npm run start:mock
```

- 模拟模式说明：
  - 会创建一个示例用户 `demo`（密码 `demo`），包含若干默认账户和分类。
  - 适用于前端开发和联调，数据存在内存中，服务重启后数据会丢失。

- 推荐流程：
  1. 启动后端模拟服务（见上文）。
  2. 在 `CICD-test` 前端项目中直接运行（前端默认使用相对 `\api` 的 baseURL，使用 dev server 的代理或将前端 `vite` 代理指向 `http://localhost:3000`）。

如需恢复真实 sqlite 模式，请移除 `USE_MOCK` 环境变量并安装依赖 `better-sqlite3`（可能需要本地构建工具）。
