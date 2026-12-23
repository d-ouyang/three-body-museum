# Tasks

## 1. 基线

- [x] 1.1 在仓库根目录用 `shared/shoot.mjs` 截取整体、剖视、拆解、单件、引力波广播、手机竖屏六张基线图到 `/tmp/gravity-base/`，验证截图工具无页面错误

## 2. 适配器

- [x] 2.1 `model.mjs` 的 `pose` 参数 `broadcast` 改为 `effect`；`framing.mjs` 返回 `pivot: Vector3`，验证现有 `probe.test.mjs` 通过
- [x] 2.2 新增 `src/effects.mjs`（轴向参考虚线、引力波环），读取 `v.effect`
- [x] 2.3 新增 `src/exhibit.mjs`：`text`（逐字取自原 `exhibit.html`/`viewer.mjs`，`partWord: '舱段'`，`sky` 为星空 `<img>`）、`catalog`、`createProbe`、`frame`、`anchors`、`effects`、`sound`、`enterPart`，验证在 Node 中可导入且 `renderPage(text)` 无遗留占位符

## 3. 构建与样式

- [x] 3.1 `build.mjs` 改为生成/缓存星空贴图后调用 `buildExhibit({ assets: { SKY_PLATE } })`，保留 `--sky` 参数
- [x] 3.2 `src/exhibit.css` 只保留与 `shared/shell.css` 的差异（`#sky` 铺放、`--signal`、事实条目尺寸与换行）
- [x] 3.3 删除 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`，验证 `npm run build` 成功且产物不含外部 `http` 资源

## 4. 测试

- [x] 4.1 新增 `test/shell.test.mjs`：`assertRoundTrip(createProbe)`、以真实几何为范围的 `assertFramed`（含各舱段单件状态）、适配器文案与锚点检查，验证 `npm test` 全部通过

## 5. 截图对比

- [x] 5.1 以相同参数截图到 `/tmp/gravity-after/`，逐张与基线目视对比模型、标注、档案文案、开关效果、星空；不一致处修正或在 design.md 记录
- [x] 5.2 运行 `openspec validate migrate-gravity-to-shell --strict`
