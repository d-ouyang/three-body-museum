# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到 `b2-space-elevator`、`b3a-space-elevator` 及相关节点的原文行号，阅读《三体》纳米材料讲话、《黑暗森林》天梯三号与黄河站、《死神永生》程心乘太空电梯段落，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/space-elevator/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（分段示意比例常量）与 `src/components.mjs` 中的 `workshop()`
- [x] 2.2 实现 5 组部件：海上基点、导轨截取段、运载舱、同步轨道终端站、配重站
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`、`createProbe()`、`pose()`、`pick()`、`cutFor()` 与上升轨迹 `climb()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：薄壳 / 实心剖面 / 导轨灯 / 舱侧灯 / 截断记号，旋转部件先转回组坐标系再剖切
- [x] 3.2 编写 `src/effects.mjs`：导轨光带与信号灯辉光；特效网格不可拾取；减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs`、`src/exhibit.mjs`（`text`、`anchors`、`sound`）、`src/exhibit.css`
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、`assertRoundTrip`、拆解位移、拆解可拾取、剖视拾取、旋转剖切、上升轨迹、单件隔离
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方声明、三盏灯出处、锚点隐藏、特效不改变拾取、减少动态效果
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证与 OpenSpec

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误，逐张目视检查并调整比例、信号灯与舱侧灯
- [x] 5.2 补齐 `design.md`、`tasks.md`、`specs/space-elevator-exhibit/spec.md`，运行 `openspec validate add-space-elevator-exhibit --strict` 通过，不归档
