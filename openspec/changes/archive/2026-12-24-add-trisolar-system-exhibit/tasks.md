# Tasks

## 1. 原著与布局

- [x] 1.1 查阅时间线节点 `b1-game-zhou`、`b1-game-copernicus`、`b1-game-newton`、`b1-game-einstein`、`b1-fleet-departs` 的原文行号，整理太阳结构、飞星、三日凌空、最后一颗行星、舰队航速等原著设定与可推演部分
- [x] 1.2 编写 `src/layout.mjs`：行星、太阳、底座、中轴、舰队常量；恒纪元与三日凌空的太阳位置函数、气层可见度与导轨几何

## 2. 部件与着色

- [x] 2.1 编写 `src/components.mjs`：导轨、中轴、托臂、底座与刻度环、舰队航向针、行星球体
- [x] 2.2 编写 `src/optics.mjs`：铜件 / 行星 / 太阳内核 / 气层 / 剖面圆盘五类材质，统一的 `local` 矩阵与 `cutZ` 剖切
- [x] 2.3 编写 `src/model.mjs`：`catalog`、`createProbe()`、`pose()`（太阳与托臂摆位、剖面圆盘、拆解、隔离）、`pick()`（剖切与飞星气层过滤）、`bounds()`

## 3. 取景、特效与文案

- [x] 3.1 编写 `src/framing.mjs`（整体 / 剖视 / 拆解 / 单件视角与 `fitBoxes`）
- [x] 3.2 编写 `src/effects.mjs`：大气辉光、剥离尾迹与粒子流，不可拾取、服从剖切、`steady` 时静止
- [x] 3.3 编写 `src/exhibit.mjs` 文案、锚点、外部标注、环境音与 `src/exhibit.css` 夜空

## 4. 测试

- [x] 4.1 `test/model.test.mjs`：目录完整、无尺寸数字、`assertRoundTrip`、恒纪元与三日凌空的位置约束、`steady` 静止、托臂到位、拆解位移、拆解时 6 组可拾取、剖视拾取与画面一致、飞星气层不拦截、剖面圆盘显隐、单件隔离
- [x] 4.2 `test/framing.test.mjs`：`assertFramed` 六视口 × 多状态，包围盒覆盖所有开关相位，拆解包围盒与单件放大
- [x] 4.3 `test/exhibit.test.mjs`：文案完整性与非官方声明、锚点、特效不可拾取且不改变拾取结果、特效显隐、`steady` 静止
- [x] 4.4 `npm test` 全部通过

## 5. 构建与截图

- [x] 5.1 `npm run build` 生成离线 `index.html`，不含外部 http 资源
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误，逐张目视检查并修正（行星纹样、托臂颜色、舰队尺寸、拆解间距）
- [x] 5.3 `openspec validate add-trisolar-system-exhibit --strict` 通过
