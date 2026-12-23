# Tasks

## 1. 原著与布局

- [x] 1.1 按时间线节点 b2-rey-diaz-sunphobia、b2-mercury-test、b2-probe-dust-cloud、b2-snow-project、b2-tomb-deterrence 的行号阅读原文，整理原著设定（油膜球外观、发动机位置、弹体尺寸、摇篮信号）与需推演的部分
- [x] 1.2 编写 `src/layout.mjs`，确定油膜球、弹体、弹芯、发动机、接收器、机械臂的比例与位置

## 2. 部件与着色

- [x] 2.1 编写 `src/components.mjs`：6 组部件几何（`workshop()` 合并、顶点材质）
- [x] 2.2 编写 `src/optics.mjs`：不透明部件着色器（剖切丢弃、带材质色的剖面斜线、刀口高亮、选中高亮、引爆光）、油膜加色着色器与截面盖着色器
- [x] 2.3 编写 `src/model.mjs`：`catalog`、`createProbe()`、`pose()`（拆解、隔离、剖切、截面盖、油膜淡出）、`pick()`

## 3. 取景、特效与文案

- [x] 3.1 编写 `src/framing.mjs`（含开关开启时的尘埃云取景）
- [x] 3.2 编写 `src/effects.mjs`：小太阳光球与尘埃粒子云，不可拾取，`steady` 时静止
- [x] 3.3 编写 `src/exhibit.mjs`（文案、编号锚点、外部标注、环境音）与 `src/exhibit.css`

## 4. 测试

- [x] 4.1 `test/model.test.mjs`：部件目录、parts 与 catalog 对应、`assertRoundTrip`、拆解位移、拆解全部可拾取、剖切 50% 拾取与画面一致、截面盖行为、单件隔离
- [x] 4.2 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件，特效取景，拆解包围盒，单件放大
- [x] 4.3 `test/exhibit.test.mjs`：文案完整性、锚点、特效不可拾取且不改变拾取、特效可见性、减少动态效果时静止、油膜淡出
- [x] 4.4 `npm test` 全部通过，`npm run build` 生成离线单文件

## 5. 截图验证

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误，逐张目视检查并修正
- [x] 5.2 `openspec validate add-stellar-bomb-exhibit --strict` 通过
