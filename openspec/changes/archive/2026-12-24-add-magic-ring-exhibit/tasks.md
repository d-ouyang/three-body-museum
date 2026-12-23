# Tasks

## 1. 原著与设计

- [x] 1.1 用时间线节点查到原文行号，阅读发现魔戒、对话与跌入三维的段落，整理外形、颜色、尺寸估计与坍缩过程
- [x] 1.2 确定 6 组部件、坐标布局与来源标签（`design.md`）

## 2. 模型与着色

- [x] 2.1 编写 `src/layout.mjs` 与 `src/components.mjs`：环箍、四维叠影、太空艇、质数点阵窗、生态球、残骸
- [x] 2.2 编写 `src/optics.mjs`：擦痕纹理、环纹剖面、斜线剖面、半透明叠影与玻璃、剖切丢弃与选中高亮
- [x] 2.3 编写 `src/model.mjs`：`catalog`、`createProbe()`、`pose()`（拆解、隔离、剖切、自转、坍缩缩放）与 `pick()`

## 3. 特效、取景与文案

- [x] 3.1 编写 `src/effects.mjs`：四维坍缩残线与边缘短线，特效网格不可拾取，`steady` 定格
- [x] 3.2 编写 `src/framing.mjs`：各视图朝向与 `fitBoxes` 取景
- [x] 3.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`：文案、编号锚点（剖掉返回 `null`）、外部标注、环境音与夜空

## 4. 测试与验证

- [x] 4.1 `test/model.test.mjs`：部件目录、原著数字、`assertRoundTrip`、拆解位移、整体与拆解全部可拾取、剖视拾取一致、隔离、坍缩、steady
- [x] 4.2 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 全部单件
- [x] 4.3 `test/exhibit.test.mjs`：文案完整性、适配器接口、锚点隐藏、特效不可拾取且拾取一致、单件特效显示规则、steady 静止
- [x] 4.4 `npm test` 与 `npm run build` 通过；整体、剖视、拆解、开关、手机竖屏、单件六张截图目视检查无误
- [x] 4.5 `openspec validate add-magic-ring-exhibit --strict` 通过
