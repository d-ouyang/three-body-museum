# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到 `b2-luo-ji-wakes` 等节点的原文行号，阅读罗辑苏醒、观景走廊、地下城漫步与悬挂住宅段落，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/tree-building/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（比例常量、剖切面函数 `cutFor`）与 `src/kit.mjs`（`workshop` 合并几何、定向梁）
- [x] 2.2 在 `src/components.mjs` 实现 6 组部件：树干（含电梯井）、树枝、悬挂建筑（含透明叶）、空中交通、信息墙、穹顶与广场
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`（标题、来源标签、说明、注记、拆解位移）与 `createProbe()`、`pose()`、`pick()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：不透明材质（薄壳 / 实心剖面 / 信息灯 / 草地、`cutZ` 丢弃、刀口与选中高亮）与玻璃材质
- [x] 3.2 编写 `src/effects.mjs`：滞后的 `wake` 状态、流动车队、广告屏；特效网格不可拾取，减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs` 与 `src/exhibit.mjs`（`text`、`anchors`、`sound`）、`src/exhibit.css`（投影蓝天与地下城背景）
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、原著要点与无尺寸数字、`assertRoundTrip`、拆解位移、拆解与整体拾取、剖视拾取、单件隔离
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方同人声明、适配器接口、编号锚点随剖切隐藏、特效不改变拾取、苏醒过程、减少动态效果时静止
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误，逐张目视检查
- [x] 5.2 根据截图调整造型与锚点后重新构建复查，运行 `openspec validate add-tree-building-exhibit --strict` 通过
