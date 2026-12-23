# Tasks

## 1. 脚手架

- [x] 1.1 在 `exhibits/natural-selection/` 新建 `build.mjs`（调用 `buildExhibit()`）与 `src/layout.mjs`（尺寸常量、`hullRadius(x)` 轮廓函数），验证 `node -e "import('./src/layout.mjs')"` 可加载且 `hullRadius` 在两端与中段取值符合 design.md

## 2. 几何模型

- [x] 2.1 先写 `test/geometry.test.mjs` 中主舰体外壳的测试（纺锤比例、最大半径在中段、舰艏收尖、横截面高宽比 0.9–1.1），再在 `src/components.mjs` 实现 `workshop()` 与 `hull()`，验证 `node --test test/geometry.test.mjs` 通过
- [x] 2.2 先写测试“三组舱内部件所有顶点在壳内、纵向互不重叠、液舱有 18 个浸没舱”，再实现 `bridge()`、`seaTank()`、`habitat()`，验证测试通过
- [x] 2.3 先写测试“武器顶点不深入外壳、推进环外半径 ≥ 1.6 × 舰体最大半径且推进段位于舰尾之后”，再实现 `weapons()`、`drive()`，验证测试通过

## 3. 模型、着色与拾取

- [x] 3.1 先写 `test/model.test.mjs` 的部件目录测试（6 组、编号 01–06、标题、来源标签、档案字段、`travel` 为向量），再在 `src/model.mjs` 写 `catalog`，验证测试通过
- [x] 3.2 编写 `src/optics.mjs`（通道 0–5、`cutZ` 剖切丢弃、刀口高亮、选中高亮、`emission` 与 `level`），在 `model.mjs` 实现 `createProbe()` 与 `pose()`；验证测试“拆解位移 = travel × spread”“`assertRoundTrip` 通过”“单件隔离其余部件隐藏、被选部件保持原位”通过
- [x] 3.3 实现 `pick()`，验证测试“拆解 100% 网格射线扫描 6 组都能拾取”“沿 -z 穿过液舱的射线未剖切时返回 01、剖切 50% 时返回 03”通过

## 4. 取景、特效与适配器

- [x] 4.1 先写 `test/framing.test.mjs`（`assertFramed` 六种视口 × 整体 / 剖视 / 拆解 / 单件 02、05、06；单件比整体放大至少 1.5 倍），再实现 `src/framing.mjs`，验证测试通过
- [x] 4.2 实现 `src/effects.mjs`：尾焰圆锥、发光液体体积、共享 `cutZ`、`raycast` 置空、单件时只在 03 / 06 显示；验证测试“前进四开启后穿过尾焰的射线不返回尾焰、未命中时返回 -1”通过
- [x] 4.3 编写 `src/exhibit.mjs`（文案、外部标注、编号锚点、环境音）与 `src/exhibit.css`（深空背景、`--signal`），验证 `npm run build` 成功且产物不含外部 http 资源，`npm test` 全部通过

## 5. 截图验证

- [x] 5.1 在仓库根目录截取整体、剖视（`--do 2`）、拆解（`--do 3`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`）、前进四（`--do "#field"`）、手机竖屏（`--size 390x844`）到 `/tmp/natural-selection/`，命令全部以退出码 0 结束，并逐张打开目视检查：模型完整入镜、剖面露出舱段、拆解各部件分离、前进四尾焰与发光液体出现、竖屏斜置
- [x] 5.2 根据截图修正问题后重新截图确认，并补拍剖视 + 前进四（`--do "2,#field"`）与竖屏拆解，确认特效被剖切面截断

## 6. 收尾

- [x] 6.1 运行 `npm run build` 生成最终 `index.html`，`grep` 确认无 `src="http` / `href="http`；运行 `openspec validate add-natural-selection-exhibit --strict` 通过
