# Tasks

## 1. 原著资料

- [x] 1.1 用 `story/data/timeline.json` 查到 `b1-game-zhou`、`b1-game-einstein`、`b1-sophon-project` 的原文行号，阅读朝歌石摆、巨摆纪念碑、单摆启动与元首关闭电源的原文，整理外形、材质与用法，并列出原著没有给出的内容（尺寸、内部构造、动力方式）

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（双塔、天桥、摆轴、摆锤、绞车、基座、石摆的比例与位置）与 `src/components.mjs`（`workshop()` 合并几何，6 组部件与开关拨杆、石摆摆动部分）
- [x] 2.2 在 `src/model.mjs` 写出 `catalog`（6 组、编号 01–06、来源标签、说明与注记），并写 `test/model.test.mjs` 的目录与“无尺寸数字”测试，验证通过

## 3. 着色、摆动、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：顶点材质着色器（普通金属 / 镜面环境反射 / 石材 / 灯 / 线圈，`cutX` 丢弃、刀口高亮、实心剖面斜线、薄壳内壁、选中高亮），截图确认无着色器错误
- [x] 3.2 实现 `createProbe()` 与 `pose()`：摆动节点、`swing()` 周期调制、隔离停摆、线圈亮度、拨杆、拆解位移与隔离缩放；验证 `assertRoundTrip`、拆解位移、摆动范围与圆弧测试通过
- [x] 3.3 实现 `pick()`（跳过 `x > cutX` 与特效网格），验证拆解（含摆动中）全部可拾取、剖切后命中剖面之后、隔离隐藏其余部件的测试通过

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs`（静止 / 摆动两套包围盒、各视图姿态、单件旋转中心），写 `test/framing.test.mjs` 并验证六视口全部入镜
- [x] 4.2 编写 `src/effects.mjs`：主摆与石摆轨迹弧、平台软影；写测试确认特效网格不可拾取、拾取结果不变、显隐正确、减少动态效果时静止
- [x] 4.3 编写 `src/exhibit.mjs`（`text`、`anchors`、`sound`）与 `src/exhibit.css`（黎明天幕与巨月、竖屏调整），写 `test/exhibit.test.mjs` 验证文案与锚点
- [x] 4.4 运行 `npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2` 与 `--do "2,@20"`）、拆解（`--do 3`）、开关（`--do "#field"`，含 `--motion`）、手机竖屏（`--size 390x844`，含剖视）、单件（`--do "3,#part-list .row:nth-child(2),#solo"` 与摆锤），全部无页面错误，并逐张目视检查
- [x] 5.2 根据截图修正（摆锤放大、巨月移位与竖屏调整）后重新构建、截图复查；最后 `npm test` 全部通过，`openspec validate add-giant-pendulum-exhibit --strict` 通过
