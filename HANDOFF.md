# 宫城漫游维护交接

这是《文化遗产》期末课堂展示的静态站。第一部分为三维长卷，第二部分包含手绘地图、建筑沙盘、两座宫殿实景和六处文物热点。仓库根目录负责整站交付，`dist/` 是构建后的发布目录。正式站点由 Nginx 提供服务，公开路径为 `/forbiddencity/`。[正式首页](https://kaillier.top/forbiddencity/) · [独立三维展厅](https://kaillier.top/forbiddencity/main/atlas3d/index.html)

## 两个入口与源码位置

根首页是伙伴提供的三维长卷。其 ES 模块、Draco 解码器、GLB 模型和多视图图片需要通过本地或线上 HTTP 服务读取。长卷上的 NEXT 通过相对链接进入 `main/index.html`，第二部分在 `main/` 内独立组织页面、实景和建筑沙盘。[长卷入口](index.html) · [长卷来源](docs/scroll-credits.md) · [主导览入口](main/index.html)

| 要改的内容 | 源码入口 |
| --- | --- |
| 开场页面、模型或全套长卷更新 | 根目录 `index.html` 引用根 `assets/` 内带版本指纹的 JS/CSS，模型位于 `models/`，海报和视图位于 `posters/`、`views/`，解码器位于 `draco/`。交接新版长卷时，整套替换对应产物并检查 NEXT 及子路径加载。 |
| 手绘地图、主导航、宫殿卡与图录 | [main/index.html](main/index.html) 写地图标记、导航和筛选按钮，[main/style.css](main/style.css) 定布局与点位，[main/app.js](main/app.js) 渲染建筑介绍和图录。 |
| 宫殿简介、内景、文物热点与出处 | [main/palace-data.js](main/palace-data.js) 定义 `window.PALACES`。[main/explore.js](main/explore.js) 和 [main/explore.css](main/explore.css) 负责查看实景、文物弹窗及发现进度。 |
| 第二部分的三维展厅 | [展厅页面](main/atlas3d/index.html)、[建筑索引](main/atlas3d/gallery.js)、[展厅样式](main/atlas3d/gallery.css)。展厅复用 `main/` 中的实景组件，关掉内景即可回到原来的沙盘视角或步行位置。 |
| 三维模型、相机和步行操作 | [viewer.js](main/atlas3d/src/viewer.js) 初始化场景及简化鸟瞰，[model.js](main/atlas3d/src/model.js) 组装建筑。[gallery-camera.js](main/atlas3d/src/gallery-camera.js) 管聚焦与环绕，[walk.js](main/atlas3d/src/walk.js) 管落点、移动和进殿范围，[walk-guide.js](main/atlas3d/src/walk-guide.js) 管路线图及附近讲解。 |

在仓库根目录双击 macOS 的 `启动.command` 或 Windows 的 `启动.bat` 可以启动完整游览。Windows 启动器调用 Python 3，macOS 启动器优先使用本机的 Ruby/WEBrick，也支持 Python 3。开发时也可在根目录手动运行以下命令，在同一服务中分别检查长卷、主导览、展厅。[本地长卷](http://127.0.0.1:8000/) · [本地主导览](http://127.0.0.1:8000/main/index.html) · [本地展厅](http://127.0.0.1:8000/main/atlas3d/index.html)

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 新增文物或开放宫殿

**新增一处文物**时，先准备实拍特写，再复制对应宫殿 `artifacts` 数组里的一条记录。

1. 分配全站唯一且稳定的 `id`。例如太和殿香炉使用 `taihe-censer`。填写 `name`、`en`、热点操作文字 `title`、简述 `short`、讲解 `detail` 以及馆方资料链接 `source`。把特写放进 `main/assets/photos/`。`image` 按主导览目录填写，例如 `assets/photos/taihe-censer.webp`。
2. 在整张内景照片上确定点位。以原图左上角为原点，用 `x = 100 × 横向像素位置 / 原图宽度` 和 `y = 100 × 纵向像素位置 / 原图高度` 换算百分比。普通陈设用 `hotspotType: "object"`。藻井这类需要切换观察方向的细节可参照 `taihe-caisson` 的 `viewpoint` 记录和仰拍特写。更换或裁切内景后，要重新校对该殿的所有点位。
3. 在照片署名数据和访客可读页面中同时补上摄影者、原图、许可及裁剪或缩放说明。进入内景点开热点，在图录中确认名称、照片和发现数都更新。[署名数据](main/assets/photos/credits.json) · [访客署名页](main/assets/photos/credits.html)

**新增一座可入室的宫殿**时，在 `window.PALACES` 增加独立键。现有例子是 `taihe` 和 `qianqing`。填写 `name`、`en`、`zone`、`era`、`brief`、`description`、`exterior`、`room`、`roomAlt`、`source` 与 `artifacts`。主导览里的宫殿卡和图录内容会读取该记录。手绘地图上的 `data-palace` 标记、CSS 点位和图录的 `data-filter` 按钮需要手工增加。用 `main/index.html#room-宫殿ID` 可直接检查实景。

若该殿也要从三维展厅进入，请用同一宫殿 ID 增加建筑索引、沙盘标记、相机锚点和步行停靠点。把落点放在殿前可行走的位置，给停靠点配置 `entry` 范围。确认游客从沙盘能查看实景，从殿前能用 E 或入室按钮进入。新增建筑或台阶时同步核对碰撞与行走高度。[展厅索引](main/atlas3d/gallery.js) · [沙盘锚点](main/atlas3d/src/gallery-camera.js) · [步行停靠点](main/atlas3d/src/walk.js) · [碰撞与地面高度](main/atlas3d/src/walk-navigation.js)

发现进度以文物 ID 保存，浏览器本地存储键为 `palace-atlas-discoveries`。保留已发布的 ID 可以延续已有记录。直接双击 HTML 时，站内跨页链接会用 `found` 参数传递已发现的条目，兼容按文件隔离存储的浏览器。[实景组件](main/explore.js)

## 三维数据与构建

三维坐标按米组织，东是 +X，南是 +Z。中轴殿宇、台基、城门与御花园由模型程序绘制。侧宫轮廓、道路和水系来自配准后的 OpenStreetMap 数据。修改边界、桥梁或台阶时，要同时检查沙盘外形、步行高度、可穿过的门洞和二维路线图。[中轴布局](main/atlas3d/src/layout.ts) · [宫城边界](main/atlas3d/src/city-boundary.js) · [三台](main/atlas3d/src/three-hall-terrace.js) · [水系](main/atlas3d/src/jinshui.js) · [二维地图](main/atlas3d/src/precinct-map.js)

仓库保存了可直接使用的衍生数据库。仅在更新轮廓或配准规则时才需要重新提取。准备固定版快照里的 `palace.json` 和 `osm-source.json`，并备好含 `data/zones` 及门楼模板的 watsonbkeel 参考仓库。提取器使用 Python 3.10 以上、Shapely 2 和 Node.js。下面假设快照位于仓库旁的 `map-snapshot/`，参考仓库位于仓库内的 `forbidden-city-3d/`。参考仓库在其他位置时，给命令加上 `--reference 目录`。[固定地图快照](https://github.com/binbin52010/forbidden-city-3d/tree/2dc3ac6b9598935d9097a11b5ee9891ee199eee8/public/data) · [固定建筑参考版本](https://github.com/watsonbkeel/forbidden-city-3d/tree/05854bc4f404e048a5912c3a3677df00bf91f8e9) · [提取脚本](scripts/extract-precincts.py) · [衍生数据库](main/atlas3d/src/precincts.json)

```sh
python3 scripts/extract-precincts.py ../map-snapshot/palace.json ../map-snapshot/osm-source.json
```

修改 `main/atlas3d/src/`、三维贴图或轮廓数据后，在仓库根目录执行以下命令。第一条用于首次安装或依赖变更。第二条用 esbuild 将 Three.js、场景代码、轮廓和贴图打包成浏览器实际读取的 `main/atlas3d/atlas.js`。把更新后的脚本与源码一起保存，下载仓库的同学即可离线使用。[三维构建配置](main/atlas3d/package.json)

```sh
npm --prefix main/atlas3d install --include=dev
npm --prefix main/atlas3d run build
node build.mjs
```

更新根首页长卷产物、主导览 HTML/CSS、展厅索引、照片或文物数据后，运行 `node build.mjs` 生成整站。检查 `dist/index.html` 能展开长卷并进入 `dist/main/index.html`，新三维包位于 `dist/main/atlas3d/atlas.js`。删除或改名资源后，也要核对最终交付目录。[整站构建脚本](build.mjs)

## 离线交付与正式发布

- **离线分发。** 将 `dist/` 里的全部内容按原有层级压缩。解压后在 macOS 双击 `启动.command`，Windows 双击 `启动.bat`，由本机 HTTP 服务提供完整长卷和主导览。只展示第二部分时，浏览器可以直接打开 `main/index.html`。两种打开方式都先检查模型、照片和字体，馆方原文与摄影原图链接需要联网。
- **发布位置。** 将验收过的 `dist/` 的内容部署到 Nginx 站点根目录下的 `forbiddencity/`，保留上一份可回退的静态包。公开长卷、主导览、展厅分别对应 `forbiddencity/index.html`、`forbiddencity/main/index.html`、`forbiddencity/main/atlas3d/index.html`。相对路径使两部分可共存于这一前缀。根 `assets/` 属于长卷，`main/assets/` 属于主导览。[正式长卷](https://kaillier.top/forbiddencity/) · [正式主导览](https://kaillier.top/forbiddencity/main/index.html) · [正式展厅](https://kaillier.top/forbiddencity/main/atlas3d/index.html)
- **旧链接。** 根 `atlas3d/index.html` 是上一版展厅分享地址的兼容入口。发布后从这个地址进入，应落到 `main/atlas3d/index.html`。[验证旧展厅入口](https://kaillier.top/forbiddencity/atlas3d/index.html)
- **随站许可。** 保留长卷来源说明、摄影署名、字体许可、三维鸣谢和许可证，并保持 ODbL 衍生库 `main/atlas3d/src/precincts.json` 可下载。Git 仓库、完整参考工程和开发依赖留在开发目录。更换素材时按每项来源的许可更新记录。[长卷来源](docs/scroll-credits.md) · [摄影来源](main/assets/photos/credits.html) · [字体许可](main/assets/FONT-LICENSE.txt) · [三维来源](main/atlas3d/CREDITS.md) · [地图许可说明](main/atlas3d/licenses/osm-ODbL.txt)

## 验收一遍课堂游览

1. 在本地 `/dist/` 和正式站点的 `/forbiddencity/` 分别打开长卷。检查海报与 GLB 模型能加载、四张视图可放大、NEXT 能进 `main/index.html`。继续从主导览打开「三维展厅」。在开发者工具中核对静态资源请求位于相应子目录，兼容入口和新展厅链接均可访问。
2. 从沙盘依次聚焦午门、太和殿、乾清宫、御花园，再恢复全城。试一次拖动、缩放和旋转。手机上确认单指环绕、双指缩放和屏幕方向键可用。
3. 从太和殿前进入实景，打开御座旁的蓝色香炉和仰拍藻井。返回漫游后确认位置与朝向保留，键盘仍可移动。通过路线图前往乾清宫，再读“正大光明”匾。路线图应保留太和门、太和殿、保和殿和乾清宫四个停靠点。
4. 用新的浏览器会话逐一打开两殿所有文物，图录应显示 **6 / 6**，按殿筛选和刷新均应保留正确状态。若增减了文物，按 `artifacts` 的实际总数验收。[宫殿与文物数据](main/palace-data.js)
5. 从离线包启动器验证长卷到主导览的完整路径，再直接双击 `main/index.html` 重走一次入室和返回。再在关闭 WebGL 的浏览器检查简化鸟瞰可选殿并查看实景。正式站点最后检查「资料与鸣谢」和衍生数据入口可打开。[正式站点衍生数据库](https://kaillier.top/forbiddencity/main/atlas3d/src/precincts.json)
