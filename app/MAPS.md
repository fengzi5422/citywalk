# 城市自由行 · 六城体验版

2026-12-21 更新。成都、北京、上海、杭州、西安和重庆各 20 个参考地点，按 5 个片区编排，提供 3 条主题路线。新建计划使用所选城市的车站、片区和地点。旧的成都示例保留 ID，供已有收藏与行程使用。地点顺序、时间与位置仅供参考，票务、闭馆日和现场入口没有逐一核实。分日路线用虚线连接，不能用来导航。

## 地图和数据

- 首页点击城市地图，点击聚合数字放大，也可以从下拉框定位。行程中点击地图查看当天路线。街道图由 Leaflet 和 Canvas 渲染，采用 [OpenFreeMap](https://openfreemap.org/) 的 [OpenMapTiles](https://openmaptiles.org/) 矢量瓦片，数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。未在应用内镜像底图。加载失败或主动关闭街道时，可在已打开的页面缩放、拖动和选择编号。HTTP 公网地址不保证离线冷启动。天地图仍为可选设置。
- 地点数据库见 [cities.ts](src/data/cities.ts)。以手工选择的片区点为起点，借助 OpenFreeMap 20261214_190122_pt 的相关区域地标、道路及公园要素修订了 114 处坐标，部分使用附近建筑、街道或桥梁的代表点。没有实地勘察。该地理数据表按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，归属见上一项。
- 上线只更新 /city/ 静态资源，不改服务端、数据库和登录配置。不要从示意位置推断营业或交通信息。保持开发中标注，待完成实地抽查、数据更新流程、授权审查、HTTPS 和真机验证后重新评估。

## 复验

在 app 目录执行 npm ci 和 npm run build -- --base=/city/。Node 22 下运行 node --experimental-strip-types --test tests/*.test.mjs。12 例覆盖历史备份以及 6 城 × 3 种节奏 × 5 个天数和全部 18 条模板，检查错城、重复、空日与导入一致性。浏览器测试使用独立 Chromium 工具目录与本地 Noto Sans SC 测试字体，运行 TEST_TOOLS=/path/to/check node tests/browser.mjs http://127.0.0.1:8000/city/ /tmp/city-shots。测试创建浏览器临时行程，断开地图请求后恢复，检查实际渲染的道路和水面。
