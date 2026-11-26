# 宫城漫游 · 项目交接文档

《文化遗产》课程互动网页。访客可以从手绘风格的故宫鸟瞰图或可旋转的三维模型选殿，阅读建筑简介，进入实拍内景，再点击陈设查看特写和历史资料。[在线游览](https://gugong-palace-walks.resolutechili32.chatgpt.site/)

| 开放宫殿 | 可探索的陈设 |
| --- | --- |
| 太和殿 | 髹金雕龙宝座、掐丝珐琅香炉、“建极绥猷”匾、蟠龙藻井。藻井有单独的仰拍照片。 |
| 乾清宫 | 宝座和“正大光明”匾。 |

## 运行与课堂演示

项目是静态 HTML、CSS 和 JavaScript，图片、字体和三维脚本均随仓库提供。下载仓库并解压后，用现代 Chrome 或 Edge 打开根目录的 `index.html` 即可离线游览。馆方资料链接在联网时可用。

开发时，在项目根目录启动本地 HTTP 服务。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:8000/)。课堂演示可从太和殿开始，在御座前寻找蓝色香炉，然后返回总览，进入乾清宫看“正大光明”匾。打开文物卡后，“文物图录”会显示发现进度。

## 修改内容时从哪里入手

| 修改目标 | 文件与做法 |
| --- | --- |
| 首页、导航和宫殿选择 | [index.html](index.html) 管页面结构和首页地图标记，[style.css](style.css) 管布局及标记位置，[app.js](app.js) 管建筑介绍、图录筛选和三维视图入口。 |
| 建筑介绍、文物卡片、照片与出处 | 编辑 [palace-data.js](palace-data.js) 中的 `window.PALACES`。每座殿有一个固定 ID，各文物条目有各自的 `id`、图像、讲解、来源和热点坐标。 |
| 实景拖动、缩放、热点与弹窗 | [explore.js](explore.js) 和 [explore.css](explore.css)。热点的 `x`、`y` 是从整张室内原图左上角起算的百分比。替换或裁切内景后，需重新对点，并用窄屏检查。 |
| 三维建筑、相机和选殿 | [atlas3d/src](atlas3d/src) 是模型及交互源码，[atlas3d/atlas.js](atlas3d/atlas.js) 是网页实际加载的构建文件。 |
| 素材授权 | 照片放在 [assets/photos](assets/photos/)。更换图片时同步更新[逐图来源数据](assets/photos/credits.json)和[访客可读署名页](assets/photos/credits.html)，记录摄影者、原图链接、许可和裁切等改动。 |

**增加一处文物热点**时，可以复制同殿的一条 `artifacts` 记录，分配全局唯一 ID，替换图文、坐标和馆方来源。室内热点和文物图录会一起读取新条目。已发布的 ID 应尽量保留，发现记录使用浏览器本地存储键 `palace-atlas-discoveries`，更换设备或浏览器后进度独立。

**增加一座宫殿**时，除建筑数据和照片外，还要补首页地图标记、图录筛选按钮，以及三维子页面中的对应选点。三维页选殿后向主页面发送 `{ type: "palace:select", id: "taihe" }` 形式的消息，两个页面的建筑 ID 需要一致。

## 构建与发布

仓库已包含可运行的三维脚本。只改文字、图片或样式时，直接使用 Node.js 运行以下命令即可生成完整站点。本项目已用 Node.js 24 构建。

```sh
node build.mjs
```

若修改了 `atlas3d/src/`，先在项目根目录重建三维脚本，再构建整站。

```sh
npm --prefix atlas3d install --include=dev
npm --prefix atlas3d run build
node build.mjs
```

提交三维变更时一并提交更新后的 `atlas3d/atlas.js`，下载仓库的同学即可直接运行。根目录 [build.mjs](build.mjs) 将运行所需文件复制到 `dist/`，该目录由 Git 忽略。删除或改名资源后，可在新检出的目录构建，避免旧文件进入交付包。

将 `dist/` **里面的全部文件**一起压缩，就能分发离线版。现有线上站点使用 Sites，项目标识和静态目录保存在 [.openai/hosting.json](.openai/hosting.json)。GitHub 的 `main` 保存源码。要更新课堂使用的在线链接，需由具备原 Sites 项目发布权限的成员将新构建发布到该项目。

## 交付前走一遍

1. 从首页分别点太和殿和乾清宫，核对两张介绍卡及“进入内部”按钮。
2. 在两殿实景中依次打开六处陈设，检查热点位置、特写照片和来源链接。“仰看藻井”应打开仰视图。
3. 返回“文物图录”，按宫殿筛选。首次从无记录的浏览器完整探索后，发现进度应为 **6 / 6**，刷新后应保留。
4. 在“三维鸟瞰”中旋转、缩放，分别点两个宫殿标记，确认打开相应介绍。用手机窄屏再走一次选殿和关闭弹窗的流程。

## 素材来源与使用范围

首页鸟瞰图为 AI 辅助绘制的选点示意。室内和文物卡使用实拍，博物院资料用于核对建筑与陈设史实。照片分别采用 CC BY 或 CC BY-SA，后续改图和分发时按各自许可保留署名及许可链接。

三维部分复用了 MIT 许可的 `zghstart/digital-forbidden-city` 与 Three.js。外围轮廓数据来自 OpenStreetMap，按 ODbL 1.0 提供。分发时保留三维授权文件、地图署名及衍生数据入口。标题字体 Noto Serif SC 的 OFL 许可也已随项目保存。[三维来源与许可](atlas3d/CREDITS.md) · [字体许可](assets/FONT-LICENSE.txt)
