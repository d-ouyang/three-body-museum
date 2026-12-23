# Tasks

## 1. 脚手架

- [x] 1.1 确认 `exhibits/swordholder-switch/` 已有 `package.json`、`build.mjs` 与 `.gitignore`，编写最小的 `src/exhibit.mjs`、`src/model.mjs` 占位，验证 `node --test test/*.test.mjs` 能运行（不运行 `npm install`）

## 2. 部件目录与几何

- [x] 2.1 先写 `test/model.test.mjs` 的部件目录测试（6 组、编号 01–06、标题顺序、来源标签有效、开关座标为同人推演、文案非空、不出现原著没有的尺寸数字），再在 `src/model.mjs` 写出 `catalog`，验证该测试通过
- [x] 2.2 先写 `test/geometry.test.mjs` 的布局测试（各部件位于大厅平面范围内、开关卧在托架上、护盖罩住开关、钢门厚于直墙），再在 `src/layout.mjs` 与 `src/components.mjs` 实现 01 红色开关与 02 开关座与护盖，验证测试通过
- [x] 2.3 实现 03 全息按钮、04 弧形白墙、05 黑色钢门、06 半圆大厅与岩基，补充白墙、全息数字与岩基位置的测试，验证全部通过
- [x] 2.4 补充“三角形绕序与顶点法线一致”的测试，验证通过

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：顶点材质着色器（薄壳 / 实心剖面填充 / 冰面墙体 / 警示灯 / 全息 / 按钮六类、`cutX` 丢弃、刀口高亮、选中与悬停高亮、警报红墙与红光、护盖坐标映射），验证截图无着色器错误
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()` 与 `pose()`（拆解位移、单件隔离缩放与隐藏、`cutX`、护盖缓缓开启与复位），验证 `assertRoundTrip`、“拆解 100% 时部件位置等于 `travel`”与护盖测试通过
- [x] 3.3 实现 `pick()`（跳过 `x > cutX` 命中），验证“拆解 100% 时射线网格可拾取全部 6 组”“同一射线未剖切命中白墙、剖切 50% 命中红色开关”“多种剖切深度下拾取与画面一致”“单件隔离其余部件隐藏”测试通过

## 4. 取景、特效与文案

- [x] 4.1 先写 `test/framing.test.mjs`（`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 六个单件；拆解包围盒；剖视只容纳保留部分；单件放大），再实现 `src/framing.mjs`，验证通过
- [x] 4.2 编写 `src/effects.mjs`：墙面时钟与倒计时、警示灯光晕、全息投影光束，特效网格不可拾取并共享剖切面，减少动态效果时静止；在 `test/exhibit.test.mjs` 补充“特效创建后拾取结果不变、时钟从 16:17:34 走秒并在 16:27:58 停止、减少动态效果时画面不随时间变化、单件只显示所属特效”，验证通过
- [x] 4.3 编写 `src/exhibit.mjs` 的 `text`、`anchors`、`sound` 与 `src/exhibit.css` 地下岩层背景，补充测试“文案含非官方同人声明、标注推演、开关标签为最后十分钟”，验证通过
- [x] 4.4 运行 `npm run build` 生成 `index.html`，验证构建成功且不含外部 `http` 资源

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`）、开关（`--do "#field"`）、手机竖屏（`--size 390x844`），全部无页面错误，并用 Read 逐张检查：模型完整入镜、剖面填充与开关内部可见、拆解分明、单件放大、警报时白墙变红且时钟可读、竖屏可读
- [x] 5.2 根据截图修正问题后重新构建、重新截图并复查，最后运行 `npm test` 全部通过与 `openspec validate add-swordholder-switch-exhibit --strict` 通过
