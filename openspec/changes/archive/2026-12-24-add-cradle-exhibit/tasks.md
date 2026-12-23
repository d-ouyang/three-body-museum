# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到 `b2-cradle-and-stones`、`b2-tomb-deterrence` 的原文行号，阅读雷迪亚兹听证会与罗辑墓前对决，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/cradle/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（比例常量、剖切面函数 `cutFor`、示意弹位置）与 `src/kit.mjs`（`workshop` 合并几何）
- [x] 2.2 在 `src/components.mjs` 实现 6 组部件：手腕监测器、生命体征台、信号发射器、太空链路节点、日轨核弹示意、展台
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`（标题、来源标签、说明、注记、拆解位移）与 `createProbe()`、`pose()`、`pick()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：不透明材质（薄壳 / 实心剖面 / 状态灯 / 屏幕 / 太阳、`cutZ` 丢弃、刀口与选中高亮、`halt` 变色）
- [x] 3.2 编写 `src/effects.mjs`：滞后的 `halt` 状态、心电曲线、三十秒倒计时、信号链路与弹体光点；特效网格不可拾取，减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs` 与 `src/exhibit.mjs`（`text`、`anchors`、`sound`）、`src/exhibit.css`（墓前黎明夜空、心电绿强调色）
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、原著要点与无尺寸数字、`assertRoundTrip`、拆解位移、拆解与整体视图全部部件可拾取、剖视拾取与画面一致、剖切 100% 无命中、单件隔离
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件，拆解包围盒，单件放大与旋转中心
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方同人声明、适配器接口、编号锚点随剖切隐藏、特效不改变拾取、倒计时与减少动态效果时静止
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`），全部无页面错误，逐张目视检查
- [x] 5.2 根据截图调整造型与锚点后重新构建复查，运行 `openspec validate add-cradle-exhibit --strict` 通过
