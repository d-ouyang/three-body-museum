# Tasks

## 1. 资料与布局

- [x] 1.1 依据时间线节点 `b3a-staircase-named`、`b3a-cape-launch`、`b3a-brain-surgery`、`b3a-staircase-launch` 的原文行号，整理帆、索、舱、核弹与监测器的原著数据，区分原著设定与同人推演
- [x] 1.2 编写 `src/layout.mjs`：压缩比例的帆、索角度、舱体、大脑容器、航线与监测器参数，以及模型与特效共用的起爆时钟 `cycle()`

## 2. 几何、着色与模型

- [x] 2.1 编写 `src/components.mjs`：辐射帆（幅间鼓起、波状帆缘、缝线）、帆索、球形太空舱（蒸发层 + 金箔内壁 + 吊耳 + 种子管）、冷冻大脑容器、两种核弹、航线监测器
- [x] 2.2 编写 `src/optics.mjs`：薄壳 / 实心 / 帆膜 / 蒸发层 / 大脑五类着色，`cutZ` 丢弃、斜线剖面、刀口与选中高亮，帆膜鼓起与涟漪顶点位移
- [x] 2.3 编写 `src/model.mjs`：`catalog`（6 组，含原著数据与推演注记）、`createProbe()`、`pose()`（拆解、隔离、剖切、核弹沿航线滑行与缩放、飞行器前冲）、`pick()`（跳过隐藏网格与剖面前的命中）

## 3. 取景、特效与文案

- [x] 3.1 编写 `src/framing.mjs`：整体 / 剖视 / 拆解 / 单件的朝向与 `fitBoxes` 取景，横竖屏分别取向
- [x] 3.2 编写 `src/effects.mjs`：火球、辐射前沿、蒸发辉光与航线虚线，特效网格不可拾取，减少动态效果时静止
- [x] 3.3 编写 `src/exhibit.mjs`（`text`、`anchors`、`sound`）与 `src/exhibit.css`（深空背景、橙色强调色）

## 4. 测试

- [x] 4.1 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 多个单件，拆解包围盒、单件放大与旋转中心
- [x] 4.2 `test/model.test.mjs`：部件目录、原著数据、布局关系、`assertRoundTrip`、拆解位移、按相机方向拾取全部 6 组、剖切 50% 拾取舱内容器、剖切后前半张帆不拦截、核弹滑行与隐藏不可拾取、减少动态效果时静止、单件隔离
- [x] 4.3 `test/exhibit.test.mjs`：文案完整性与非官方声明、适配器接口、锚点随剖切隐藏、特效不可拾取且不改变拾取结果、特效按单件显示、减少动态效果时静止
- [x] 4.4 运行 `npm test` 全部通过

## 5. 构建与截图验证

- [x] 5.1 运行 `npm run build` 生成离线单文件 `index.html`
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏与单件视图，全部无页面错误，逐张目视检查并修正（帆改为幅间鼓起的软膜、放大舱体以便剖视、调整起爆点与竖屏取向）
- [x] 5.3 运行 `openspec validate add-staircase-probe-exhibit --strict` 通过
