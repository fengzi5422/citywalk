# 城市自由行 Web 客户端

使用 React、TypeScript 和 Vite 构建。用户可浏览城市片区、生成多日路线、在地图上查看地点并调整每日安排。

## 开发

在本目录执行 `npm ci` 与 `npm run dev`，浏览器访问 [本地应用](http://127.0.0.1:5178/)。账号、同步和分享短链需要[后端服务](../server/README.md)。开发和预览服务器都将 `/api` 转发至本机 5179 端口。

| 要修改的内容 | 入口 |
|---|---|
| 城市、片区与地点 | [数据目录](src/data/) |
| 多日安排与时间计算 | [排程器](src/core/scheduler.ts) |
| 地图和街道图层 | [城市地图](src/components/CityAtlas.tsx)、[瓦片绘制](src/components/streets.ts) |
| 行程历史、备份与分享 | [业务逻辑](src/core/) |

执行 `npm run build` 生成 `dist/`，用 `npm run preview` 预览。安装到 Android 设备见 [Capacitor 指南](docs/CAPACITOR.md)。地点数据、地图来源和行程规划示例见[项目说明](../README.md)。
