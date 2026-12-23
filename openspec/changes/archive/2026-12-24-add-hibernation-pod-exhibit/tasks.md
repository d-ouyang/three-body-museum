# Tasks

## 1. 资料与脚手架

- [x] 1.1 从 `story/data/timeline.json` 查到冬眠相关节点的原文行号，阅读三亚冬眠调研、史强 / 面壁者 / 罗辑 / 山杉惠子冬眠、罗辑与程心苏醒等段落，整理原著设定与推演边界
- [x] 1.2 确认 `exhibits/hibernation-pod/` 骨架（`package.json`、`build.mjs`、`.gitignore`）可用，不运行 `npm install`

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（比例常量、剖切面函数 `cutFor`、超椭圆半宽 `across`）与 `src/kit.mjs`（`workshop` 合并几何、`loft` / `block` 超椭圆放样），用脚本校验放样法线朝外
- [x] 2.2 在 `src/components.mjs` 实现 6 组部件：透明舱盖（含玻璃）、舱体与卧床（含冬眠者）、体外循环系统（含玻璃储液柱与循环管）、冷却机组（含内部压缩机与盘管）、控制面板、底座
- [x] 2.3 在 `src/model.mjs` 写出 `catalog`（标题、来源标签、说明、注记、拆解位移）与 `createProbe()`、`pose()`、`pick()`

## 3. 着色与特效

- [x] 3.1 编写 `src/optics.mjs`：不透明材质（薄壳 / 实心剖面 / 体液 / 皮肤 / 灯带 / 盘管六类、`cutZ` 丢弃、刀口与选中高亮）与玻璃材质（菲涅尔透明、自下而上的霜花）
- [x] 3.2 编写 `src/effects.mjs`：滞后的 `cold` 状态、舱内雾气、七段数码温度读数与心电波形、冷却风扇；特效网格不可拾取，减少动态效果时静止

## 4. 取景、文案与测试

- [x] 4.1 编写 `src/framing.mjs` 与 `src/exhibit.mjs`（`text`、`anchors`、`sound`）、`src/exhibit.css`（冷光病房背景、冰蓝强调色）
- [x] 4.2 编写 `test/model.test.mjs`：部件目录、原著要点与无尺寸数字、`assertRoundTrip`、拆解位移、拆解 100% 与整体视图全部部件可拾取、未剖切命中舱盖而剖切 50% 命中舱体、被剖掉的几何不拦截、剖切 100% 无命中、单件隔离、玻璃网格可拾取
- [x] 4.3 编写 `test/framing.test.mjs`：`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件，拆解包围盒，单件放大与旋转中心
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整性与非官方同人声明、适配器接口、编号锚点随剖切隐藏、特效不改变拾取、降温过程与回温、雾气与风扇的显隐、减少动态效果时静止
- [x] 4.5 `npm test` 全部通过，`npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`），全部无页面错误，逐张目视检查
- [x] 5.2 根据截图调整光照、舱盖高度、霜花覆盖与编号锚点位置后重新构建复查，运行 `openspec validate add-hibernation-pod-exhibit --strict` 通过
