# 故宫三维长卷 · 素材与软件署名

课堂展示第一部分采用合作方提供的单景长卷，源自 Sac 的《中国古建筑瑰宝 3D》（GitHub 仓库 `xyiqq/china-heritage-3d`）。整合版选取故宫一站，通过「进入宫城漫游」衔接第二部分。[上游固定版本 e243926](https://github.com/xyiqq/china-heritage-3d/tree/e243926864edfe94913e29d260c45c0a61289720) · [第二部分实景照片署名](../main/assets/photos/credits.html) · [第二部分三维展厅署名](../main/atlas3d/CREDITS.md)

## 模型与图片

下列六个发布文件均与上游固定版本的对应文件逐字节一致。上游压缩脚本记录了输入文件名与转换方法。上游仓库及这些文件中未找到模型作者、原图作者或这些素材的单独许可声明。[模型与海报处理脚本](https://github.com/xyiqq/china-heritage-3d/blob/e243926864edfe94913e29d260c45c0a61289720/scripts/compress-models.mjs) · [四视图处理脚本](https://github.com/xyiqq/china-heritage-3d/blob/e243926864edfe94913e29d260c45c0a61289720/scripts/compress-views.mjs)

| 展示内容 | 上游记录的来源 | 展示使用的文件 |
| --- | --- | --- |
| 可旋转的故宫模型 | `故宫.glb` 经 glTF-Transform 优化，采用 Draco 压缩，内嵌 WebP 纹理 | [故宫 GLB](../models/gugong.glb) |
| 模型加载前的海报 | `design-demos/assets/gugong.png` 转为 WebP | [长卷海报](../posters/gugong.webp) |
| 故宫四视图 | `故宫（正）.png`、`故宫（后）.png`、`故宫（左）.png`、`故宫（右）.png` 经缩放和 WebP 编码 | [正面](../views/gugong-front.webp) · [背面](../views/gugong-back.webp) · [左侧](../views/gugong-left.webp) · [右侧](../views/gugong-right.webp) |

## 页面与查看器

| 组件 | 署名及随附许可 |
| --- | --- |
| 长卷页面、布局与双语卷宗 | 上游提交作者为 Sac。项目的 `package.json` 将软件包许可标为 ISC，该固定版本没有附独立许可证文件。[上游软件包声明](https://github.com/xyiqq/china-heritage-3d/blob/e243926864edfe94913e29d260c45c0a61289720/package.json) · [ISC 标准文本示例，保留模板占位符](licenses/ISC-template.txt) |
| Three.js r184 及其 GLTFLoader、DRACOLoader、OrbitControls | © 2010–2026 Three.js Authors。查看器保留了 MIT 声明，上游依赖锁定为 0.184.0。[随附 MIT 许可](licenses/three-r184-MIT.txt) · [上游查看器源码](https://github.com/xyiqq/china-heritage-3d/blob/e243926864edfe94913e29d260c45c0a61289720/src/viewer.js) |
| Draco glTF 解码器 1.5.6 | Google Inc. and other contributors。随包的 `draco_decoder.js`、`draco_decoder.wasm` 和 `draco_wasm_wrapper.js` 与 Three.js r184 所附 glTF 版本及 Google 发布的 1.5.6 对应构建一致。随附 Google Draco 的完整许可文件，含 Apache License 2.0。[随附许可](licenses/draco-1.5.6-LICENSE.txt) · [Draco 作者名单](https://github.com/google/draco/blob/1.5.6/AUTHORS) · [Three.js 更新记录](https://github.com/mrdoob/three.js/commit/a79f0788dced) |
| Vite 预加载代码 | 首屏脚本含 Vite 的模块预加载辅助代码。Vite 由 VoidZero Inc. 与 Vite contributors 署名。Vite 的浏览器兼容代码改编自 Guy Bedford 的 es-module-shims（© 2018–2021）。[Vite MIT 许可](licenses/vite-6.4.3-MIT.txt) · [es-module-shims MIT 许可](licenses/es-module-shims-MIT.txt) · [Vite 源码中的原始署名](https://github.com/vitejs/vite/blob/v6.4.3/packages/vite/src/node/plugins/modulePreloadPolyfill.ts) |
