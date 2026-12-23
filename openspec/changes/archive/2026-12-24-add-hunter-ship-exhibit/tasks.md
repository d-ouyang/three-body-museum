# Tasks

## 1. 资料与布局

- [x] 1.1 依据时间线节点查阅原著中亨特号的外形、动力、冬眠、对接、全景显示与光墓段落，整理原著 / 推演清单
- [x] 1.2 编写 `src/layout.mjs`：正四面体顶点、面法线与舱内部件布局常量

## 2. 几何与着色

- [x] 2.1 编写 `src/kit.mjs` 与 `src/components.mjs`：四面体厚壳及六组部件
- [x] 2.2 编写 `src/optics.mjs`：剖切丢弃、剖面斜线、刀口高亮、光墓偏色与航行灯

## 3. 模型、拆解与拾取

- [x] 3.1 编写 `src/model.mjs`：目录、剖切、包围盒、姿态与拾取
- [x] 3.2 编写 `test/model.test.mjs`：目录、尺寸文字、往复、拆解位移、拆解全拾取、剖切拾取、单件隔离

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`
- [x] 4.2 编写 `src/effects.mjs`：光墓天幕与聚变尾焰，特效不可拾取，`steady` 静止
- [x] 4.3 编写 `src/exhibit.mjs`、`src/exhibit.css` 与 `test/exhibit.test.mjs`

## 5. 构建与截图验证

- [x] 5.1 运行 `npm test` 与 `npm run build`
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏、单件并目视检查
- [x] 5.3 运行 `openspec validate add-hunter-ship-exhibit --strict`
