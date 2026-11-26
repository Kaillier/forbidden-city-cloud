# 宫城漫游维护交接

这是《文化遗产》期末课堂展示的静态站。首页手绘地图与独立三维展厅共用太和殿、乾清宫的实拍内景和六处文物热点。仓库根目录是维护入口，`dist/` 是构建后的交付目录。正式站点由 Nginx 提供服务，公开路径为 `/forbiddencity/`。[正式首页](https://kaillier.top/forbiddencity/) · [独立三维展厅](https://kaillier.top/forbiddencity/atlas3d/index.html)

## 从哪里开始改

| 要改的内容 | 源码入口 |
| --- | --- |
| 首页、手绘地图标记、主导航、图录筛选按钮 | [index.html](index.html) 写结构，[style.css](style.css) 定布局与标记位置，[app.js](app.js) 从宫殿数据生成介绍卡与图录。 |
| 宫殿简介、内景、文物热点与出处 | [palace-data.js](palace-data.js) 定义 `window.PALACES`。[explore.js](explore.js) 和 [explore.css](explore.css) 负责实景中的拖动、缩放、文物弹窗与发现进度。 |
| 展厅页面、建筑索引和「查看殿内实景」 | [atlas3d/index.html](atlas3d/index.html)、[gallery.js](atlas3d/gallery.js)、[gallery.css](atlas3d/gallery.css)。展厅在本页复用根目录的实景组件，关掉内景即可回到先前的沙盘视角或步行位置。 |
| 三维模型、相机和步行操作 | [viewer.js](atlas3d/src/viewer.js) 初始化场景及简化鸟瞰，[model.js](atlas3d/src/model.js) 组装建筑。[gallery-camera.js](atlas3d/src/gallery-camera.js) 管沙盘聚焦与环绕，[walk.js](atlas3d/src/walk.js) 管落点、移动和进殿范围，[walk-guide.js](atlas3d/src/walk-guide.js) 管路线图及附近讲解。 |

在仓库根目录运行以下命令，即可边改边看。浏览器打开本地首页即可从两个入口进入展厅。[本地首页](http://127.0.0.1:8000/) · [本地展厅](http://127.0.0.1:8000/atlas3d/index.html)

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 新增文物或开放宫殿

**新增一处文物**时，先准备实拍特写，再复制对应宫殿 `artifacts` 数组里的一条记录。

1. 分配全站唯一且稳定的 `id`。例如太和殿香炉使用 `taihe-censer`。填写 `name`、`en`、热点操作文字 `title`、简述 `short`、讲解 `detail` 以及馆方资料链接 `source`。把特写放进 `assets/photos/`，在 `image` 中填写相对站点根目录的路径。
2. 在整张内景照片上确定点位。以原图左上角为原点，用 `x = 100 × 横向像素位置 / 原图宽度` 和 `y = 100 × 纵向像素位置 / 原图高度` 换算百分比。普通陈设用 `hotspotType: "object"`。藻井这类需要切换观察方向的细节可参照 `taihe-caisson` 的 `viewpoint` 记录和仰拍特写。更换或裁切内景后，要重新校对该殿的所有点位。
3. 在照片署名数据和访客可读页面中同时补上摄影者、原图、许可及裁剪或缩放说明。进入内景点开热点，在图录中确认名称、照片和发现数都更新。[署名数据](assets/photos/credits.json) · [访客署名页](assets/photos/credits.html)

**新增一座可入室的宫殿**时，在 `window.PALACES` 增加独立键。现有例子是 `taihe` 和 `qianqing`。填写 `name`、`en`、`zone`、`era`、`brief`、`description`、`exterior`、`room`、`roomAlt`、`source` 与 `artifacts`。首页宫殿卡和图录内容会读取该记录。手绘地图上的 `data-palace` 标记、CSS 点位和图录的 `data-filter` 按钮需要手工增加。用 `index.html#room-宫殿ID` 可直接检查实景。

若该殿也要从三维展厅进入，请用同一宫殿 ID 增加建筑索引、沙盘标记、相机锚点和步行停靠点。把落点放在殿前可行走的位置，给停靠点配置 `entry` 范围。确认游客从沙盘能查看实景，从殿前能用 E 或入室按钮进入。新增建筑或台阶时同步核对碰撞与行走高度。[展厅索引](atlas3d/gallery.js) · [沙盘锚点](atlas3d/src/gallery-camera.js) · [步行停靠点](atlas3d/src/walk.js) · [碰撞与地面高度](atlas3d/src/walk-navigation.js)

发现进度以文物 ID 保存，浏览器本地存储键为 `palace-atlas-discoveries`。保留已发布的 ID 可以延续已有记录。直接双击 HTML 时，站内跨页链接会用 `found` 参数传递已发现的条目，兼容按文件隔离存储的浏览器。[实景组件](explore.js)

## 三维数据与构建

三维坐标按米组织，东是 +X，南是 +Z。中轴殿宇、台基、城门与御花园由模型程序绘制。侧宫轮廓、道路和水系来自配准后的 OpenStreetMap 数据。修改边界、桥梁或台阶时，要同时检查沙盘外形、步行高度、可穿过的门洞和二维路线图。[中轴布局](atlas3d/src/layout.ts) · [宫城边界](atlas3d/src/city-boundary.js) · [三台](atlas3d/src/three-hall-terrace.js) · [水系](atlas3d/src/jinshui.js) · [二维地图](atlas3d/src/precinct-map.js)

仓库保存了可直接使用的衍生数据库。仅在更新轮廓或配准规则时才需要重新提取。准备固定版快照里的 `palace.json` 和 `osm-source.json`，并备好含 `data/zones` 及门楼模板的 watsonbkeel 参考仓库。提取器使用 Python 3.10 以上、Shapely 2 和 Node.js。下面假设快照位于仓库旁的 `map-snapshot/`，参考仓库位于仓库内的 `forbidden-city-3d/`。参考仓库在其他位置时，给命令加上 `--reference 目录`。[固定地图快照](https://github.com/binbin52010/forbidden-city-3d/tree/2dc3ac6b9598935d9097a11b5ee9891ee199eee8/public/data) · [固定建筑参考版本](https://github.com/watsonbkeel/forbidden-city-3d/tree/05854bc4f404e048a5912c3a3677df00bf91f8e9) · [提取脚本](scripts/extract-precincts.py) · [衍生数据库](atlas3d/src/precincts.json)

```sh
python3 scripts/extract-precincts.py ../map-snapshot/palace.json ../map-snapshot/osm-source.json
```

修改 `atlas3d/src/`、三维贴图或轮廓数据后，在仓库根目录执行以下命令。第一条用于首次安装或依赖变更。第二条用 esbuild 将 Three.js、场景代码、轮廓和贴图打包成浏览器实际读取的 `atlas3d/atlas.js`。把更新后的脚本与源码一起保存，下载仓库的同学即可离线使用。[三维构建配置](atlas3d/package.json)

```sh
npm --prefix atlas3d install --include=dev
npm --prefix atlas3d run build
node build.mjs
```

只改主站 HTML、CSS、展厅索引、照片或文物数据时，运行 `node build.mjs` 即可。这个脚本将静态站复制进 `dist/`，跳过 `node_modules/`，也会保留先前构建产生的旧文件。若有资源移除或改名，可在干净检出目录重新构建，避免打包旧素材。[整站构建脚本](build.mjs)

## 离线交付与正式发布

- 分发**离线版**时，把 `dist/` 里的全部内容按原有层级压缩。解压后用现代 Chrome 或 Edge 打开顶层 `index.html`。首页、沙盘、步行和殿内照片都读取本地文件。故宫博物院、摄影原图等外部资料链接需要联网。禁用 WebGL 2 时可用简化鸟瞰选殿。
- 更新**正式站点**时，由负责发布的同学将验收过的 `dist/` 内容部署到 Nginx 站点根目录下的 `forbiddencity/`。公开首页应直接对应 `forbiddencity/index.html`，展厅对应 `forbiddencity/atlas3d/index.html`。保持 HTML、脚本、字体和图片的相对目录，特别是展厅访问上一级共享实景资源的路径。[公开首页](https://kaillier.top/forbiddencity/) · [公开展厅](https://kaillier.top/forbiddencity/atlas3d/index.html)
- 保留随站分发的**署名与许可**，包括摄影署名、字体许可、三维鸣谢、许可文件，以及可下载的 `atlas3d/src/precincts.json`。Git 仓库、参考工程和开发依赖都留在开发目录。保留上一份已验收的静态包，便于切换回上一版。后续更换素材时按每张照片的具体许可补全署名。[摄影来源](assets/photos/credits.html) · [字体许可](assets/FONT-LICENSE.txt) · [三维来源及适用范围](atlas3d/CREDITS.md) · [地图许可说明](atlas3d/licenses/osm-ODbL.txt)

## 验收一遍课堂游览

1. 在本地 `/dist/` 和正式站点的 `/forbiddencity/` 分别打开首页，再从主导航进入「三维展厅」。检查首屏地图、字体、地标、照片和开发者工具中的失败请求。直接访问展厅地址也应正常显示。
2. 从沙盘依次聚焦午门、太和殿、乾清宫、御花园，再恢复全城。试一次拖动、缩放和旋转。手机上确认单指环绕、双指缩放和屏幕方向键可用。
3. 从太和殿前进入实景，打开御座旁的蓝色香炉和仰拍藻井。返回漫游后确认位置与朝向保留，键盘仍可移动。通过路线图前往乾清宫，再读“正大光明”匾。路线图应保留太和门、太和殿、保和殿和乾清宫四个停靠点。
4. 用新的浏览器会话逐一打开两殿所有文物，图录应显示 **6 / 6**，按殿筛选和刷新均应保留正确状态。若增减了文物，按 `artifacts` 的实际总数验收。[宫殿与文物数据](palace-data.js)
5. 直接双击离线包首页重走一次入室和返回流程。再在关闭 WebGL 的浏览器检查简化鸟瞰可选殿并查看实景。正式站点最后检查「资料与鸣谢」和衍生数据入口可打开。[正式站点衍生数据库](https://kaillier.top/forbiddencity/atlas3d/src/precincts.json)
