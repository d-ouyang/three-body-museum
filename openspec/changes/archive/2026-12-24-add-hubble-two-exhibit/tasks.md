# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到 `b2-hubble-sees-fleet` 及相关节点的原文行号，阅读《黑暗森林》哈勃二号装配、观测刷子、光锥守候与再次捕捉航迹段落，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/hubble-two/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs` 与 `src/kit.mjs`
- [x] 2.2 实现 6 组部件：遮光罩、主镜筒、组合主镜、仪器舱、太阳能帆板、观测成像屏
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`、`createProbe()`、`pose()`、`pick()` 与 `cutFor()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：厚壁剖面、成像屏星场与刷子航迹
- [x] 3.2 编写 `src/effects.mjs`：瞄准光束与口沿辉光；特效网格不可拾取；减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs`、`src/exhibit.mjs`、`src/exhibit.css`
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、`assertRoundTrip`、拆解位移、拆解可拾取、剖视拾取、单件隔离
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方声明、锚点隐藏、特效不改变拾取、减少动态效果
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证与 OpenSpec

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误，逐张目视检查并调整
- [x] 5.2 补齐 `design.md`、`tasks.md`、`specs/hubble-two-exhibit/spec.md`，运行 `openspec validate add-hubble-two-exhibit --strict` 通过，不归档
