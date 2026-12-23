# 升级共享观测台外壳（@three-body/shell）

## Why
在四件新展品（审判日号、自然选择号、蓝色空间号、星环号）开发和两件旧展品（水滴、万有引力号）迁移到共享观测台外壳后，实际接入暴露出若干共性限制：构建时会把 `assets` 占位符重复内联进脚本、五字展品名在手机竖屏下挤压事实栏、剖视或开关状态下无法按需隐藏编号或收紧取景、特效无法主动续帧、专属开关不支持默认开启，以及 `assertRoundTrip` 不检查节点可见性。这些问题目前靠各展品自行绕过，增加了维护成本。

## What Changes
- **构建防重复内联**（`shared/build.mjs`）：`assets` 占位符仅替换 HTML 模板部分，不碰已打包的 `<script>`。
- **标注增强**（`shared/markers.mjs`）：`anchors.part(id, groups, ctx)` 接收当前状态并允许返回 `null` 隐藏；竖屏下外部标注被推回时自动垂直避让圆点。
- **场景状态透传与续帧**（`shared/scene.mjs`）：`frame()` 接收 `{ slice, spread, effect }`；`updateEffects` 接收 `mode` 与 `request`，返回 `true` 时自动续帧。
- **专属开关默认开启**（`shared/page.mjs`、`shared/viewer.mjs`、`shared/scene.mjs`）：支持 `text.effect.defaultOn: true`。
- **竖屏长标题自适应**（`shared/page.mjs`、`shared/shell.css`）：5 字及以上展品名在竖屏下自动缩小字号，不挤压右侧事实栏。
- **测试工具增强**（`shared/testing.mjs`）：`assertRoundTrip` 同时校验节点可见性。

## Impact
- 仅修改 `shared/` 及新增 `shared/test/shell.test.mjs` 测试用例，全部改动向后兼容。
- 7 件现有展品无需修改即可重新构建并通过全部 140+ 项测试。
