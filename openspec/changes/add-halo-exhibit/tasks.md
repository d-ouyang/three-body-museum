# Tasks

## 1. 脚手架

- [x] 1.1 编写 `exhibits/halo/build.mjs`（调用 `buildExhibit()`）与最小的 `src/exhibit.mjs`、`src/model.mjs` 占位，验证 `node --test test/*.test.mjs` 能运行（不运行 `npm install`）

## 2. 部件目录与几何

- [x] 2.1 先写 `test/model.test.mjs` 的部件目录测试（6 组、编号 01–06、标题顺序、来源标签有效、文案非空、外形相关条目标注推演），再在 `src/model.mjs` 写出 `catalog`，验证该测试通过
- [x] 2.2 先写 `test/geometry.test.mjs` 的尺度与位置测试（环直径 ≥ 4 × 中轴最大直径且 ≥ 0.8 × 中轴总长、乘员舱跨越 x = 0 且居中、各部件位于设计范围），再在 `src/layout.mjs` 与 `src/components.mjs` 实现 01 曲率引擎环与 02 乘员舱，验证测试通过
- [x] 2.3 实现 03 生态维生舱、04 聚变动力舱、05 辐射散热翼、06 穿梭着陆艇，补充“中轴舱段不进入轮毂与环带、散热翼不进入环带、燃料罐在舱壳内”的测试，验证全部通过
- [x] 2.4 补充“实心三角形绕序与顶点法线一致、环带法线指向截面外侧”的测试，验证通过

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：顶点材质着色器（薄壳 / 实心剖面填充 / 曲率发射片 / 推进器辉光四类、`cutZ` 丢弃、刀口高亮、选中与悬停高亮、深空光照），验证后续截图无着色器错误
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()` 与 `pose()`（拆解位移、单件隔离缩放与隐藏、`cutZ`），验证 `assertRoundTrip` 与“拆解 100% 时部件位置等于 `travel`”测试通过
- [x] 3.3 实现 `pick()`（跳过 `z > cutZ` 命中），验证“拆解 100% 时射线网格可拾取全部 6 组”“同一射线未剖切选中 01、剖切 50% 选中 02”“单件隔离其余部件隐藏”测试通过

## 4. 取景、特效与文案

- [x] 4.1 先写 `test/framing.test.mjs`（`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件 01、02、06；单件放大且以部件中心为轴），再实现 `src/framing.mjs`，验证通过
- [x] 4.2 编写 `src/effects.mjs`：航迹、引擎环辉光与涟漪、常规推进尾焰，特效网格不可拾取，减少动态效果时静止；补充测试“特效创建后拾取结果不变、特效网格 `raycast` 为空”（用无 DOM 的方式验证），并在截图中目视确认
- [x] 4.3 编写 `src/exhibit.mjs` 的 `text`、`anchors`、`sound` 与 `src/exhibit.css` 深空背景，补充测试“文案区分星环号与星环城、含非官方同人声明、开关状态文字为常规推进 / 曲率航行”，验证通过
- [x] 4.4 运行 `npm run build` 生成 `index.html`，验证构建成功且不含外部 `http` 资源

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`），全部无页面错误，并用 Read 逐张检查：模型完整入镜、剖面填充与舱内设备可见、拆解分明、单件放大、航迹压暗星光、竖屏可读
- [x] 5.2 根据截图修正问题后重新构建、重新截图并复查，最后运行 `npm test` 全部通过与 `openspec validate add-halo-exhibit --strict` 通过
