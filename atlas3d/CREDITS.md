# 宫城立体总览

此视图使用 zghstart 的 [digital-forbidden-city](https://github.com/zghstart/digital-forbidden-city/tree/6f56fe8)（MIT）。宫城布局、各宫殿的方位尺寸和形制、东西院落及配殿、台基和城墙取自 `src/data/layout.ts`。屋面曲线和脊线使用 `src/utils/geometry.ts` 中的生成函数。轻量殿身、午门、角楼及内金水河根据原工程简化绘制。场景是程序化教学示意模型，建筑尺度、纹样及院落表现存在近似。

[上游代码许可证](licenses/digital-forbidden-city-MIT.txt)

侧翼补绘 131 座建筑的轮廓概括数据取自 © OpenStreetMap contributors，经 [binbin52010 的 2026-10-11 数据快照](https://github.com/binbin52010/forbidden-city-3d/blob/main/public/data/palace.json) 筛选、旋转并缩放以衔接中轴模型。此项数据仅用于外围轮廓示意。[可下载的衍生数据库](src/side-buildings.json) 同以 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，[原数据署名](licenses/osm-ODbL.txt)。

[Three.js](https://github.com/mrdoob/three.js/tree/r180) r180 提供渲染、相机控制与几何合并功能，采用 [MIT 许可证](licenses/three-MIT.txt)。此视图只使用本地脚本与程序化几何。

`atlas.js` 是可在浏览器中直接使用的脚本。修改 `src/` 后可在本目录运行 `npm install` 和 `npm run build` 重新生成。
