# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到 `b3a-lagrange-meeting` 的原文行号，阅读拉格朗日点会面段落，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/meeting-pod/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（比例常量、剖切面函数 `cutFor`）与 `src/kit.mjs`（`workshop` 合并几何、半球辅助）
- [x] 2.2 在 `src/components.mjs` 实现 6 组部件：球形舱体、透明舷窗（含玻璃）、智子显示球、舷窗三色灯、乘员座椅、展台
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`（标题、来源标签、说明、注记、拆解位移）与 `createProbe()`、`pose()`、`pick()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：不透明材质（薄壳 / 实心剖面 / 镜面 / 太空服 / 舱灯 / 三色灯、`cutZ` 丢弃、刀口与选中高亮）与玻璃材质
- [x] 3.2 编写 `src/effects.mjs`：滞后的 `link` 状态、智子表面白噪声与麦田渐显、舱灯对话节奏、三色灯显隐；特效网格不可拾取，减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs` 与 `src/exhibit.mjs`（`text`、`anchors`、`sound`）、`src/exhibit.css`（深空背景、麦金强调色）
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、原著要点、`assertRoundTrip`、拆解位移、拆解 100% 与整体视图全部部件可拾取、未剖切命中舷窗而剖切 50% 命中舱内、被剖掉的几何不拦截、剖切 100% 无命中、单件隔离、玻璃网格可拾取
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件，拆解包围盒，单件放大与旋转中心
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方同人声明、适配器接口、编号锚点随剖切隐藏、特效不改变拾取、通话推进与回落、减少动态效果时静止
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`），全部无页面错误，逐张目视检查
- [x] 5.2 根据截图调整光照、构图与编号锚点后重新构建复查，运行 `openspec validate add-meeting-pod-exhibit --strict` 通过
