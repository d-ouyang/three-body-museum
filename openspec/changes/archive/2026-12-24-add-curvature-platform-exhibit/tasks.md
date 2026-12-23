# Tasks

## 1. 资料与脚手架

- [x] 1.1 由时间线节点 `b3b-sun-ring-accelerator`、`b3b-curvature-hair`、`b3b-curvature-engine-reveal` 查到原文行号，通读环日加速器、021 实验室与头发实验、以及后来揭开曲率引擎的原文，整理原著要素与推演边界
- [x] 1.2 确认 `exhibits/curvature-platform/` 已有 `package.json`、`build.mjs`、`.gitignore`，不运行 `npm install`

## 2. 部件目录与几何

- [x] 2.1 编写 `src/layout.mjs`（球心、半球、平台、透明罩、样本台、头发行程、线圈、实验舱与 `cutFor`）
- [x] 2.2 编写 `src/components.mjs`：01 能量汇聚半球、02 黑色金属平台、03 透明真空罩、04 样本台与头发、05 环日加速器线圈、06 实验舱与控制窗口
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`（6 组、来源标签、说明与注记），先写 `test/model.test.mjs` 的目录测试再验证通过

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：实体着色器（薄壳 / 实心剖面 / 红炽管道、`cutZ` 丢弃、刀口与选中高亮）及透明罩材质
- [x] 3.2 实现 `createProbe()` 与 `pose()`（拆解位移、隔离缩放与隐藏、头发位移、`warp` uniform），验证 `assertRoundTrip` 与拆解位移测试通过
- [x] 3.3 实现 `pick()`（跳过无 `userData.index`、不可见与 `z > cutZ` 的命中），验证“拆解 100% 时 6 组全部可拾取”“剖切 50% 拾取落在剖面之后”“剖掉透明罩前壁后射线落到罩后或样本台”测试通过

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`（`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 多个单件），验证通过
- [x] 4.2 编写 `src/effects.mjs`：弯曲空间网格、扰动涟漪、管道辉光；补充测试“特效不可拾取且开启后拾取结果与对照一致”“单件只显示所属特效”“减少动态效果时静止且不续帧”
- [x] 4.3 编写 `src/exhibit.mjs`（`text`、`anchors`、`sound`）与 `src/exhibit.css`，补充文案完整性与编号锚点随剖切隐藏的测试
- [x] 4.4 运行 `npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`），逐张目视检查
- [x] 5.2 根据截图修正造型、取景与开关效果；重新构建、截图复查，`npm test` 全部通过，`openspec validate add-curvature-platform-exhibit --strict` 通过
