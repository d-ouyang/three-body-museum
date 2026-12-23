# Tasks

## 1. 原著与布局

- [x] 1.1 依据时间线节点 `b1-eto-meeting`、`b1-raid` 的原文行号阅读“地球叛军”“叛乱”两章，整理外形、材质、尺寸与用法中哪些是原著、哪些需要推演
- [x] 1.2 编写 `src/layout.mjs`：基座、线圈阵列、支架、飞行区中心与三球初始构型

## 2. 三体积分

- [x] 2.1 编写 `src/orbits.mjs`：软化引力 + 约束场 + 接触弹簧，速度 Verlet 固定步长，轨迹历史环形缓冲
- [x] 2.2 编写 `test/orbits.test.mjs`：可复现、倒回重算、混沌不重复、十分钟内不越界不相撞，验证通过

## 3. 模型、着色与拾取

- [x] 3.1 编写 `src/components.mjs` 六组部件几何（实心钢壁、控制舱、线圈、支架、普通球空腔与磁体、核弹球同心分层）
- [x] 3.2 编写 `src/optics.mjs`：夕照光照、镜面环境反射、剖面斜线填充、线圈随球发光、`lift` 部件空间剖切
- [x] 3.3 编写 `src/model.mjs` 的 `catalog`、`createProbe()`、`pose()`（拆解、隔离、运动系数、积分推进）与 `pick()`
- [x] 3.4 编写 `test/model.test.mjs`：目录与文案、`assertRoundTrip`、拆解拾取、剖视拾取一致、运动与复位、单件隔离，验证通过

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`（`assertFramed` 六视口），验证通过
- [x] 4.2 编写 `src/effects.mjs`：三条带状渐隐轨迹，不可拾取，减少动态效果时静止
- [x] 4.3 编写 `src/exhibit.mjs`（`text`、锚点、外部标注、环境音）与 `src/exhibit.css`（黄昏食堂背景）
- [x] 4.4 编写 `test/exhibit.test.mjs`：文案完整、锚点深剖隐藏、球锚点随动、轨迹不影响拾取与静止，验证通过

## 5. 构建与截图

- [x] 5.1 运行 `npm test` 与 `npm run build`，构建成功且无外部资源
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏与单件，逐张目视检查并修正问题
- [x] 5.3 运行 `openspec validate add-trisolaran-model-exhibit --strict` 通过
