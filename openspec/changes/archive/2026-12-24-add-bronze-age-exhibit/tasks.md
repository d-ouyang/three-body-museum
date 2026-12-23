# Tasks

## 1. 资料与布局

- [x] 1.1 查阅时间线节点 b2-doomsday-battle、b2-two-dark-ships、b3a-bronze-recalled、b3a-bronze-arrested、b3a-bronze-age-trial、b3a-snyder-warning 对应原文，整理原著依据与推演清单；验证：文案只用短句引文、无尺寸数字（`test/catalog.test.mjs`）
- [x] 1.2 编写 `src/layout.mjs`（六边形横截面、各部件位置、拆解位移、剖切函数）与 `src/catalog.mjs`（6 组部件档案）；验证：目录测试通过

## 2. 几何

- [x] 2.1 编写 `src/kit.mjs`（合并几何、按外法线提示定向的六棱面 / 端盖 / 厚壁管 / 棱柱）；验证：实心体绕序测试通过
- [x] 2.2 在 `src/components.mjs` 实现 6 组部件几何与舱内陈设；验证：“粗壮六棱柱、侧舷舱段在两侧”测试通过

## 3. 材质、模型与拾取

- [x] 3.1 编写 `src/optics.mjs`：剖切丢弃、刀口高亮、斜线截面、舷窗分层亮灯、喷口辉光、选中高亮；验证：截图无着色器错误
- [x] 3.2 编写 `src/model.mjs`：`createProbe()`、`pose()`（拆解、侧舷舱段展开、剖切、隔离、高亮）与 `pick()`；验证：`assertRoundTrip`、拆解全拾取、剖视拾取一致、单件隔离测试通过

## 4. 取景、特效与适配器

- [x] 4.1 编写 `src/framing.mjs`；验证：`assertFramed` 六种视口 × 整体 / 剖视 / 拆解 / 六个单件通过
- [x] 4.2 编写 `src/effects.mjs`（尾焰、星尘、分层灯光，`steady` 时静止）；验证：特效不可拾取、单件显示规则、减少动态效果测试通过
- [x] 4.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`（文案、事实条目、开关、锚点、外部标注、环境音、远处的蓝色地球）；验证：`npm test` 全部通过

## 5. 验证与交付

- [x] 5.1 `npm run build` 生成 `index.html`；验证：无外部资源引用
- [x] 5.2 用 `shared/shoot.mjs` 截取整体、剖视、拆解、开关、手机竖屏、单件到 `/tmp/bronze-age/` 并逐张目视检查；验证：截图工具退出码均为 0
- [x] 5.3 运行 `openspec validate add-bronze-age-exhibit --strict`；验证：通过
