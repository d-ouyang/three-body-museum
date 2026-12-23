# Tasks

## 1. 脚手架

- [x] 1.1 编写 `exhibits/blue-space/build.mjs`（调用共享 `buildExhibit()`），确认 `package.json` 脚本 `build`、`test` 与依赖正确；验证：`node -e "import('@three-body/shell/build.mjs')"` 在展品目录内可解析

## 2. 部件目录与布局

- [x] 2.1 编写 `src/layout.mjs`（舰体宽度 / 厚度函数、横截面、各部件位置常量、拆解位移）与 `src/catalog.mjs`（6 组部件档案）；验证：`test/catalog.test.mjs` 中“6 组部件、编号 01–06、标题顺序、来源标签合法、01/04 不是原著设定”通过

## 3. 几何构建

- [x] 3.1 在 `src/components.mjs` 实现 `workshop()`（合并几何、顶点 `alloy`/`finish`）与 01 箭形主舰体（12 点横截面放样蒙皮、舰尾封板、舱壁、甲板、龙骨、次声波氢弹弹舱）；验证：`test/geometry.test.mjs` 中“全长 ≥ 3 × 舰宽、舰宽 ≥ 2 × 厚度、最宽处在后半部、舰艏收尖”通过
- [x] 3.2 实现 02 舰桥（上层建筑外壳、窗带、指挥甲板、深海加速舱阵列）与 03 生态循环舱（椭球穹顶、种植梯田、水循环环、照明）；验证：测试“加速舱顶点在舰体横截面内”“生态舱内部结构在穹顶椭球内”“生态舱中心在舰体中点之前”通过
- [x] 3.3 实现 04 两翼散热板（左右两个子几何，散热条、热管、翼梁、翼根连接件、翼尖航行灯）、05 聚变推进段（卧式环形反应堆、磁约束线圈、输能管、四个喷口）、06 通讯与探测阵列；验证：测试“翼展 > 2.5 × 舰宽”“反应堆顶点在舰体横截面内”“喷口位于舰尾之后”通过

## 4. 材质、剖切、四维与拾取

- [x] 4.1 编写 `src/optics.mjs`：外壳 / 内部 / 线框 / 薄层四种着色器，支持 `cutZ` 丢弃、刀口高亮、选中高亮、`fold` 溶解与网格线；验证：构建后截图工具无着色器错误（在 6.1 截图时确认）
- [x] 4.2 在 `src/model.mjs` 实现 `createProbe()`：部件组、外壳线框与薄层附件、`pose()`（拆解位移、散热板左右外移、剖切、四维、隔离、高亮）；验证：`test/model.test.mjs` 中 `assertRoundTrip`、“单件隔离”“四维时线框与薄层可见、关闭时隐藏”通过
- [x] 4.3 实现 `pick()`：跳过 `z > cutZ` 的命中，`effect ≥ 0.5` 时跳过外壳；验证：测试“同一条右舷水平射线：未剖切命中 01，剖切 50% 命中 03，四维开启命中 03”“拆解 100% 射线网格扫描 6 组都能拾取”通过

## 5. 取景、特效与适配器

- [x] 5.1 编写 `src/framing.mjs`（`extents`、`orientationFor`、`frame`）；验证：`test/framing.test.mjs` 中 `assertFramed` 六种视口 × 整体 / 剖视 / 拆解 / 单件 03 / 单件 04 通过，单件缩放大于整体
- [x] 5.2 编写 `src/effects.mjs`：四维碎片光幕（加色、不写 alpha、`steady` 时静止、单件模式隐藏）；验证：6.1 中开关截图可见光幕且无脚本错误
- [x] 5.3 编写 `src/exhibit.mjs`（文案、事实条目、开关文案、观测说明、标注锚点、环境音）与 `src/exhibit.css`（深空背景、强调色）；验证：`npm test` 全部通过，`npm run build` 成功

## 6. 截图与交付

- [x] 6.1 用 `shared/shoot.mjs` 截取整体、剖视、拆解、单件、四维开关、手机竖屏共 6 张图到 `/tmp/blue-space/`，逐张用 Read 打开检查（完整入镜、剖面可见、四维线框与光幕出现、竖屏不遮挡），发现问题即修复并重截；验证：6 张截图均无页面错误且目视通过
- [x] 6.2 运行 `npm run build` 生成 `index.html`；验证：`grep -E '(src|href)="https?:|url\(https?:'` 无匹配
- [x] 6.3 运行 `openspec validate add-blue-space-exhibit --strict`；验证：通过
