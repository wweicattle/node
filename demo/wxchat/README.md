# 微信小程序后端Demo

这是一个为微信小程序设计的Node.js后端服务示例，实现了用户认证和基础的数据CRUD功能。

## 技术栈

- Node.js + Express.js
- MySQL (通过Sequelize ORM)
- JSON Web Tokens (JWT) for authentication
- dotenv for environment configuration

## 项目结构

```
wxchat/
├── config/           # 配置文件
├── controllers/      # 控制器层
├── middleware/       # 中间件
├── models/           # 数据模型
├── routes/           # 路由定义
├── utils/            # 工具函数
├── .env              # 环境变量配置
├── index.js          # 应用入口
└── package.json      # 依赖管理
```

## 接口说明

### 认证接口

1. **用户登录**
   - URL: `/api/auth/login`
   - Method: `POST`
   - Body: `{ "code": "微信登录凭证" }`
   - Response: `{ "message": "登录成功", "token": "...", "user": {...} }`

2. **获取用户信息**
   - URL: `/api/auth/user/:id`
   - Method: `GET`
   - Headers: `Authorization: Bearer <token>`
   - Response: `{ "message": "获取用户信息成功", "user": {...} }`

### 数据接口

1. **获取所有项目**
   - URL: `/api/data/items`
   - Method: `GET`
   - Headers: `Authorization: Bearer <token>`
   - Response: `{ "message": "获取项目列表成功", "data": [...] }`

2. **获取单个项目**
   - URL: `/api/data/items/:id`
   - Method: `GET`
   - Headers: `Authorization: Bearer <token>`
   - Response: `{ "message": "获取项目成功", "data": {...} }`

3. **创建项目**
   - URL: `/api/data/items`
   - Method: `POST`
   - Headers: `Authorization: Bearer <token>`
   - Body: `{ "title": "标题", "content": "内容" }`
   - Response: `{ "message": "创建项目成功", "data": {...} }`

4. **更新项目**
   - URL: `/api/data/items/:id`
   - Method: `PUT`
   - Headers: `Authorization: Bearer <token>`
   - Body: `{ "title": "新标题", "content": "新内容" }`
   - Response: `{ "message": "更新项目成功", "data": {...} }`

5. **删除项目**
   - URL: `/api/data/items/:id`
   - Method: `DELETE`
   - Headers: `Authorization: Bearer <token>`
   - Response: `{ "message": "删除项目成功", "data": {...} }`

## 本地开发环境配置

1. 克隆项目代码
2. 安装依赖: `npm install`
3. 配置环境变量文件 `.env`:
   ```
   PORT=3000
   HOST=localhost
   
   DB_HOST=localhost
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=wechat_miniprogram
   
   WECHAT_APP_ID=your_wechat_app_id
   WECHAT_APP_SECRET=your_wechat_app_secret
   JWT_SECRET=your_jwt_secret_key
   ```
4. 启动开发服务器: `npm run dev`

## 部署方案

### 开发阶段
使用本地Node.js服务进行开发和测试。

### 测试阶段
确保本地接口服务稳定运行，与小程序前端完成联调。

### 生产部署
1. 选择云服务器（如阿里云、腾讯云、AWS等）
2. 安装Node.js和MySQL
3. 配置生产环境变量
4. 使用PM2等进程管理工具运行应用
5. 配置Nginx反向代理和SSL证书

## 安全措施

1. 使用HTTPS加密传输
2. JWT Token验证用户身份
3. 对用户输入进行验证和过滤
4. 防止SQL注入和XSS攻击
5. 限制API请求频率

## 数据库表结构

### 用户表 (users)
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  openid VARCHAR(255) UNIQUE NOT NULL,
  nickname VARCHAR(255),
  avatar VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### 数据项表 (items)
```sql
CREATE TABLE items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```