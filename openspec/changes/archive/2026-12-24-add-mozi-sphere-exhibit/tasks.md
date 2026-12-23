# Tasks

## 1. 原著资料

- [x] 1.1 用 `story/data/timeline.json` 查到 `b1-game-mozi` 的原文行号，阅读墨子宇宙机器、双层球壳、冷光源、记录员与烈焰结局，并对照简报纠正“外壳带孔 / 球内火焰”的偏差

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs`（球壳、光源、齿轮、方坑、星孔）与 `src/components.mjs`（6 组部件的合并几何）
- [x] 2.2 在 `src/model.mjs` 写出 `catalog`（6 组、编号 01–06、来源标签、说明与注记），并写目录与尺寸约束测试，验证通过
- [x] 2.3 写 `test/geometry.test.mjs`，验证双层壳间隙、光源在夹层、滑轮架在内壳内、齿轮托球与方坑布局

## 3. 着色、运转、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：部件空间剖切、铜与石膏材质、星孔、冷光、剖面斜线与选中高亮
- [x] 3.2 实现 `createProbe()` 与 `pose()`：多网格部件、拆解位移、隔离、点燃后的相位运转与收缩；验证 `assertRoundTrip` 与运转测试通过
- [x] 3.3 实现 `pick()`（部件空间跳过 `z > cutZ`），验证拆解全部可拾取、剖切后命中剖面之后

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`，验证六视口入镜
- [x] 4.2 编写 `src/effects.mjs`：冷光晕、夹层光、星孔光束、太阳光锥、光源辉光与坑底火焰；验证特效不可拾取且不改变拾取
- [x] 4.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`，验证文案区分冷光与火焰、含非官方声明
- [x] 4.4 运行 `npm run build` 生成离线单文件 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视、拆解、开关、剖视加开关、手机竖屏与单件，全部无页面错误，并逐张目视检查
- [x] 5.2 根据截图修正光源位置、铜锈与光源单件辉光后重新构建、截图复查；最后 `npm test` 全部通过，`openspec validate add-mozi-sphere-exhibit --strict` 通过
