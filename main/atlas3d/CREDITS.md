# 宫城三维漫游

这座课堂沙盘以公开地图定位院落，用故宫博物院的建筑资料核对殿顶和城门形制。中轴教学场景沿用既有尺度；地图与场景经过配准。屋高、未记录的瓦色、窗扇细部、桥身断面和部分树冠按展示尺度近似绘制。

**宫院与水系。** 侧宫建筑、门亭、院墙、铺装、道路和河岸轮廓取自 © OpenStreetMap contributors。使用 binbin52010 保存的 2026 年 10 月 11 日快照，按 ODbL 1.0 分发。衍生库保留 1,112 条建筑、门亭和院墙记录的源要素编号，并区分有记录的树位与按林地范围补绘的树冠。筒子河、城外桥面和午门内五座金水桥的桥轴也沿用该快照。可下载完整衍生数据。[地图源快照](https://github.com/binbin52010/forbidden-city-3d/tree/2dc3ac6b9598935d9097a11b5ee9891ee199eee8/public/data) · [衍生数据库](src/precincts.json) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) · [原数据署名](licenses/osm-ODbL.txt)

**轴线、屋顶与台基。** 中轴建筑位置和基本尺度源自 zghstart 的 `src/data/layout.ts`。殿顶、地面与城门参考同项目的 `geometry.ts`、`Terrain.tsx`、`Gates.tsx`、`Walls.tsx`。主要殿顶按 watsonbkeel 项目的 `RoofBuilder.js` 重做坡面交线，屋脊走兽和柱网也参考其建筑模块。三层石台在中和殿处收腰，两侧踏道参考 `ThreeHallTerrace.js`。太和门两侧的昭德门与贞度门依据分区档案分开绘制门楼和前后引阶。太和殿与乾清宫为重檐庑殿顶，保和殿的歇山顶保留独立山花，中和殿的四面屋坡汇入宝顶。[digital-forbidden-city](https://github.com/zghstart/digital-forbidden-city/tree/6f56fe8) · [上游 MIT 许可](licenses/digital-forbidden-city-MIT.txt) · [三大殿的屋顶形制](https://young.dpm.org.cn/uploads/1/file/public/202405/20240517091952_sd4txqf5ri.pdf) · [三台](https://www.dpm.org.cn/lemmas/244152.html)

**城门、角楼与御花园。** 午门的中央门楼与两翼、四隅角楼的交叠屋顶和侧城门依照馆方资料改绘。园亭、山石与树木参考 watsonbkeel 项目的 `data/anchors.json` 和 `GardenBuilder.js`，以钦安殿对齐位置。内金水桥采用有桥洞的单孔石拱和起伏桥面，桥宽与高度沿用参考项目的等级关系。[午门](https://www.dpm.org.cn/explore/building/236454.html) · [角楼](https://www.dpm.org.cn/explore/building/236522.html) · [东华门](https://www.dpm.org.cn/explore/building/236502.html) · [故宫里的桥](https://www.dpm.org.cn/architectural_art/246281.html)

地面漫游使用陈华山、陈诺的《故宫 3D 虚拟游览》内置 SD WebP 材质，取自 2026 年 11 月 26 日查阅的版本。选择了院砖、石板、琉璃瓦、朱墙、隔扇、彩画梁枋、斗拱、须弥座、石栏板及御路雕刻十种材质，并配套使用琉璃瓦法线贴图表现瓦垄光照。上游使用生成式图像制作这些材质，本项目将纹理平铺在简化建筑上，另绘殿名标识，用于课堂辨识。材质源文件收在 `assets/`，打包为内嵌数据以支持离线加载。[原项目与固定版本](https://github.com/watsonbkeel/forbidden-city-3d/tree/05854bc4f404e048a5912c3a3677df00bf91f8e9) · [材质生成记录](https://github.com/watsonbkeel/forbidden-city-3d/blob/05854bc4f404e048a5912c3a3677df00bf91f8e9/assets-src/gen_textures.py) · [上游 MIT 许可证](licenses/watsonbkeel-forbidden-city-3d-MIT.txt)

太和殿前选绘六座铜鼎及一对铜鹤，轮廓参考 `digital-forbidden-city` 的 `src/three/world/Decor.tsx`。日晷、嘉量石亭和乾清宫四座香炉参考 `forbidden-city-3d` 的 `TaiheTerraceInstruments.js` 与 `QianqingTerraceBurners.js`。陈设位置随教学场景调整。[故宫博物院太和殿资料](https://www.dpm.org.cn/explore/building/236465.html) · [故宫博物院乾清宫资料](https://www.dpm.org.cn/explore/building/236472.html)

[Three.js](https://github.com/mrdoob/three.js/tree/r180) r180 提供渲染、相机控制与几何合并功能，采用 [MIT 许可证](licenses/three-MIT.txt)。此视图使用本地脚本、内嵌贴图与程序化几何。

`atlas.js` 是可在浏览器中直接使用的脚本。修改 `src/` 后可在本目录运行 `npm install` 和 `npm run build` 重新生成。
