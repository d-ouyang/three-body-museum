# Tasks

## 1. 基线

- [x] 1.1 在仓库根目录用 `shared/shoot.mjs` 截取整体、剖视（`--do 2`）、拆解（`--do 3`）、单件（`--do "3,#part-list .row:nth-child(2),#solo"`）、关闭力场（`--do "#field"`）、手机（`--size 390x844`）6 张基线到 `/tmp/droplet-base/`，验证 6 个文件都生成且无页面错误

## 2. 适配器

- [x] 2.1 新增 `src/exhibit.mjs`：`text`（逐字取自 `exhibit.html` / `viewer.mjs`）、`catalog`、`sound`，验证在 Node 中导入不访问 DOM，`renderPage(text)` 不报缺失文案
- [x] 2.2 实现 `createProbe`（`effect` → `power = 1 - effect`，懒获取 `#sky` 作环境贴图）与 `frame`（包装原取景，返回 `pivot`，浏览器横屏整体视图修正可视区域左边界），验证 `assertRoundTrip` 与 `assertFramed` 通过
- [x] 2.3 实现 `effects`（照明虚线、力场辉光、推进尾迹、持续重绘、开关与事实条目的 DOM 补丁）与 `anchors`（随视角计算外部标注与编号锚点），验证页面无脚本错误

## 3. 构建与清理

- [x] 3.1 `build.mjs` 改为 `buildExhibit({ assets: { SKY_PLATE } })`，保留贴图生成与缓存；`src/exhibit.css` 只保留水滴专属样式；删除 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`，验证 `npm run build` 成功且产物不含外部 `http` 资源
- [x] 3.2 新增 `test/exhibit.test.mjs`（`assertRoundTrip`、`assertFramed`、文案与开关语义），验证 `npm test` 全部通过

## 4. 回归

- [x] 4.1 按同样参数截图到 `/tmp/droplet-after/`，用 Read 工具逐张与基线目视对比模型、标注、档案文案、开关效果与星空，不一致则修正，验证差异只剩 design.md 中列出且接受的部分
- [x] 4.2 运行 `openspec validate migrate-droplet-to-shell --strict`
