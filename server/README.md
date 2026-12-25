# 城市自由行 · 行程服务

[Web 客户端](../app/README.md) 通过 Fastify API 保存行程、同步个人状态、浏览历史版本和分享路线。数据由 Node.js 内置的 `node:sqlite` 管理，服务首次运行时自动创建数据表。

## 本地启动

使用 Node.js 22.14 或更高的 22.x 版本，在仓库根目录执行以下命令。

```sh
cd server
npm ci
npm run dev
```

打开[健康检查](http://127.0.0.1:5179/api/health)查看服务状态。开发模式支持文件监听，生产环境使用 `npm start`。两个启动脚本均已配置 SQLite 运行参数。

如需在独立开发数据库中演练接口，可在另一个终端进入 `server` 目录，分别运行 `node scripts/smoke.mjs`、`node scripts/smoke-account.mjs` 和 `node scripts/smoke-history.mjs`。

## 服务配置

| 变量 | 默认值 | 用途 |
|---|---|---|
| `HOST`、`PORT` | `127.0.0.1`、`5179` | TCP 监听地址 |
| `CITY_SOCKET` | 按需设置 | 指定 Unix 套接字路径，供同机网关连接 |
| `DB_PATH` | `data/citywalk.db` | SQLite 文件路径 |
| `JWT_SECRET` | 开发配置 | **生产部署前必须设置独立的随机密钥** |
| `JWT_EXPIRES_IN` | `30d` | 登录令牌有效期 |
| `CORS_ORIGINS` | 本机开发站与 Capacitor 来源 | 允许访问的前端来源，以逗号分隔 |
| `SHARE_TTL_DAYS` | `7` | 分享链接有效天数 |
| `MAX_SHARE_BYTES` | `65536` | 单份分享快照的字节上限 |
| `NODE_ENV` | 开发模式 | 设为 `production` 启用生产配置校验与日志级别 |

## 接口导航

接口统一使用 `/api` 前缀。登录后通过 `Authorization: Bearer <token>` 访问个人数据。

| 模块 | 路径与方法 | 用途 |
|---|---|---|
| [账号](src/routes/auth.js) | `POST /auth/register`、`POST /auth/login`、`GET /me`、`DELETE /me` | 注册、登录、读取与注销账号 |
| [行程](src/routes/trips.js) | `GET /trips`、`GET /trips/:id`、`PUT /trips/:id`、`DELETE /trips/:id` | 列表、详情、按 ID 保存及删除行程 |
| [历史](src/routes/history.js) | `GET /history`、`POST /history`、`GET /trips/:id/versions`、`GET /trips/:id/versions/:vid` | 记录操作和读取历史快照 |
| 个人状态 | `GET /state`、`PUT /state` | 读取和同步用户状态 |
| [分享](src/routes/shares.js) | `POST /shares`、`GET /shares`、`GET /shares/:token`、`DELETE /shares/:token` | 创建分享、列出个人分享、公开查阅与撤销 |

## 存储与访问

[数据库模块](src/db.js) 管理用户、行程、历史快照与分享记录。密码使用独立随机盐和 scrypt 处理。匿名分享创建时返回一次 `ownerKey`，请妥善保存，用于撤销该分享。账号分享通过登录身份校验归属。

单份行程支持 256 KiB，分享快照默认支持 64 KiB。登录、注册和分享使用进程内计数进行频率控制。多实例部署时，可在网关统一管理访问频率。详细参数见[配置模块](src/config.js)与[部署指南](../DEPLOY.md)。
