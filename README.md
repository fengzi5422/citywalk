# 城市自由行 · 多日行程规划

把想去的地点排成每天走得完的路线。先按兴趣和可用时间生成草案，再结合地图调整顺序、换日或跳过地点，出发时直接查看当天安排。

[在线规划](http://123.57.92.56:8000/city/) · [交互设计稿](design/城市自由行-App设计稿-v1.html) · [部署指南](DEPLOY.md)

## 试着安排一次杭州两日游

1. 选择杭州，设置停留天数和出游偏好，确认默认住宿片区。也可以选择成都、北京、上海、西安或重庆。
2. 生成计划后，在地图和每天的地点列表之间对照，看看相邻两站是否需要跨片区往返。
3. 锁定必去地点，把同一片区的景点安排在同一天。使用撤销功能对比调整前后的路线。
4. 保存行程，出发时从「今天」查看安排。需要与同伴协作时可分享行程快照，或导出本地备份。

出发前可结合场馆公告与实时交通信息，确认开放时间、预约安排和路程。在线体验使用 HTTP，请使用体验专用密码，并以公共地标作为行程起点。

## 工作原理

| 关注点 | 技术实现 |
|---|---|
| 地点与排程 | [城市目录](app/src/data/cities.ts) 提供片区和坐标，[排程器](app/src/core/scheduler.ts) 结合地点偏好、停留时长和可用时段安排游览顺序。 |
| 地图呈现 | [城市地图](app/src/components/CityAtlas.tsx) 联动地点与路线。[街道图层](app/src/components/streets.ts) 用 Leaflet 和 Canvas 绘制 OpenFreeMap 矢量瓦片，示意图则突出各站的相对位置与游览顺序。 |
| 编辑与恢复 | [行程历史](app/src/core/history.ts) 记录调整，[本地备份](app/src/core/backup.ts) 支持导入和导出。 |
| 分享与同步 | React 前端通过同源 API 连接 Fastify。服务端使用 SQLite 保存账号、行程与分享记录，支持撤销分享。 |

## 本地运行

准备 Node.js 22.14 或更高的 22.x 版本。分别在仓库根目录打开两个终端。

**终端一 · API 服务**

```sh
npm --prefix server ci
npm --prefix server run dev
```

**终端二 · Web 应用**

```sh
npm --prefix app ci
npm --prefix app run dev
```

打开 [本地应用](http://127.0.0.1:5178/)。Vite 将 `/api` 代理到本机 5179 端口，数据库默认位于 `server/data/citywalk.db`。生产部署前需单独配置 `JWT_SECRET` 和允许访问的来源。

## 验证与构建

```sh
npm --prefix app run validate:data
cd app
node --experimental-strip-types --test tests/*.test.mjs
npm run build
npm run preview
```

数据检查针对基础地点表，城市覆盖和排程规则另有[自动化测试](app/tests/cities.test.mjs)。生产预览使用本机 5180 端口。移动端打包见 [Capacitor 说明](app/docs/CAPACITOR.md)。
