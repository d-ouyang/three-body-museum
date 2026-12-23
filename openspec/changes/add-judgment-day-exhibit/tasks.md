# Tasks

## 1. 脚手架

- [x] 1.1 编写 `exhibits/judgment-day/build.mjs`（调用共享 `buildExhibit()`），确认 `package.json` 与 `.gitignore` 符合 `shared/README.md`；验证：`ls` 能看到 `build.mjs`、`package.json`、`.gitignore`、`src/`、`test/`

## 2. 部件目录与布局常量

- [x] 2.1 先写 `test/catalog.test.mjs`（目录 6 项、编号 01–06、标题顺序、来源标签合法、推演注记、文案不含渲染伤亡的字词），运行确认失败
- [x] 2.2 编写 `src/layout.mjs`（展台块、运河剖面 `heightAt`、船体超椭圆 `hullHalfWidth`/`hullBottom`、甲板舷弧、立柱、细丝高度、切片层）、`src/catalog.mjs` 与页面文案 `src/text.mjs`；验证：`node --test test/catalog.test.mjs` 通过

## 3. 几何

- [x] 3.1 先写 `test/geometry.test.mjs`（船型宽 < 水面宽一半、船底高于河床、立柱在两岸且高于船上最高点、细丝等间距并覆盖船高、计算机中心全部顶点在甲板下与船壳内、上层建筑底面贴合甲板、所有部件不越出展台），运行确认失败
- [x] 3.2 在 `src/components.mjs` 实现 `workshop()`、地形块、剖面封口、水面（挖出水线孔）、水体封口、立柱与飞刃支架、岸边植被与航标（部件 01）；验证：几何测试中与 01 相关的用例通过
- [x] 3.3 实现船壳分段生成（超椭圆截面、两端横舱壁、甲板）以及 02 船首与前货舱段、06 船尾与舵桨；验证：船体相关几何用例通过
- [x] 3.4 实现 03 上层建筑与驾驶台、04 计算机中心、05 中段船体与机舱；验证：`node --test test/geometry.test.mjs` 全部通过

## 4. 材质、剖切、拆解与切片

- [x] 4.1 先写 `test/model.test.mjs`（`assertRoundTrip`、拆解 100% 射线扫描 6 组可拾取、水线补面、剖切 50% 穿壳拾取 04、水体封口不可拾取、地层封口位置、单件隔离、切片层数与位移单调、切片后拾取与画面一致、关闭开关后薄层隐藏），运行确认失败
- [x] 4.2 编写 `src/optics.mjs`：地形、水面、水体封口、部件四种 `ShaderMaterial`，统一 `cutZ` 丢弃与冷蓝刀口、薄层区间丢弃与暖金切口、船壳涂装通道、选中 / 悬停高亮；验证：后续截图无着色器错误
- [x] 4.3 编写 `src/model.mjs`：`createProbe()`、`pose()`（拆解位移、剖切、隔离、切片层显示与位移）、`pick()`（剖切与薄层区间过滤、跳过 ghost）；验证：`node --test test/model.test.mjs` 全部通过

## 5. 取景、特效与适配器

- [x] 5.1 先写 `test/framing.test.mjs`（`assertFramed` 六种视口 × 整体 / 剖视 / 拆解 / 单件 01、03、04、05；单件比整体放大且以部件中心为旋转中心；切片包络包含最大位移），运行确认失败，再实现 `src/framing.mjs`；验证：测试通过
- [x] 5.2 编写 `src/effects.mjs`：飞刃细丝阵列（加色、遵守剖切、单件时仅 01 显示）；验证：开关截图中可见细丝
- [x] 5.3 编写 `src/exhibit.mjs`（文案、锚点、外部标注、环境音、`enterPart`）与 `src/exhibit.css`（热带暮色夜空、暖金强调色），并补 `test/exhibit.test.mjs`（适配器字段、飞刃阵列显示条件与不可拾取）；验证：`npm test` 全部通过，`npm run build` 成功

## 6. 构建与视觉验证

- [x] 6.1 在仓库根目录截取整体、剖视（`--do 2`）、拆解（`--do 3`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`）六张截图，用 Read 逐张检查：模型完整入镜、标注位置合理、切片与细丝正确、截图工具退出码为 0；发现问题修复后重截
- [x] 6.2 在 `exhibits/judgment-day/` 运行 `npm run build`，验证 `index.html` 生成且 `grep -E '(src|href)="https?:'` 无结果
- [x] 6.3 运行 `openspec validate add-judgment-day-exhibit --strict` 与 `npm test`，验证全部通过

## Workflow follow-up

- 由汇总方把审判日号接入博物馆大厅（“地球时代”卡片）、根目录 `package.json` 的 `build`/`test` 脚本，并负责提交与归档。
