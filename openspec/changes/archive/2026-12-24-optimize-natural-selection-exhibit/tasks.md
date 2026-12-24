# Tasks

## 1. 基线

- [x] 1.1 确认 `/tmp/museum-before/natural-selection-{whole,cut,apart,effect}.png` 已存在；缺失则用共享截图工具补齐

## 2. 渲染链

- [x] 2.1 重写 `src/optics.mjs`：lightField、菲涅尔、窄高光、面板分缝、hash 舷窗/舰廊灯带、内衬 lining、径向楔形剖切 + 发光刀口
- [x] 2.2 `src/model.mjs` 外壳拆上下两瓣，拆解开盖 + 内件轴排，拾取与剖切一致

## 3. 部件与动效

- [x] 3.1 `src/components.mjs` 升级生态居住环（去像素绿、分层农田/透光/亮窗）与其余舱段材质细节
- [x] 3.2 `src/effects.mjs` 轴虚线 + 前进四辉光/扩散环；档案事实联动
- [x] 3.3 `src/framing.mjs` 每个 solo 舱段专属机位与 pivot；`src/exhibit.mjs` 锚点/标注适配

## 4. 星空与构建

- [x] 4.1 新增 `sky.mjs` 并接入 `build.mjs` 缓存内联，产物 < 2 MB 且无外部 http 资源

## 5. 测试与验收

- [x] 5.1 更新/新增测试，`npm test` 全绿；六视口取景不越界、拆合不漂移
- [x] 5.2 `npm run build` 成功；截取 `/tmp/museum-after/natural-selection-{whole,cut,apart,effect}.png` 与基线对比并记录
- [x] 5.3 `openspec validate optimize-natural-selection-exhibit --strict` 通过；归档变更并同步 `openspec/specs/natural-selection-exhibit/spec.md`
- [x] 5.4 输出改造摘要：改动文件、测试结果、截图对比、遗留问题
