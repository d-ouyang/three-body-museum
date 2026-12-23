## 1. 构建与页面模板
- [x] 1.1 修改 `shared/build.mjs`：`assets` 占位符只替换 HTML 模板部分，不替换 `<script>`
- [x] 1.2 修改 `shared/page.html` 与 `shared/page.mjs`：支持 `text.effect.defaultOn` 和 5 字及以上长标题 `class="long"`
- [x] 1.3 修改 `shared/shell.css`：竖屏下为 `h1.long` 设置自适应较小字号

## 2. 场景与标注
- [x] 2.1 修改 `shared/scene.mjs`：支持 `defaultOn` 初始状态、向 `frame()` 传入状态对象、向 `updateEffects` 传入 `mode` / `request` 并支持返回 `true` 续帧
- [x] 2.2 修改 `shared/markers.mjs`：`anchors.part()` 传入状态且支持返回 `null` 隐藏；竖屏外部标注被推回时垂直避让圆点

## 3. 测试工具与文档
- [x] 3.1 修改 `shared/testing.mjs`：`assertRoundTrip` 同时校验节点可见性
- [x] 3.2 补充 `shared/test/shell.test.mjs` 单元测试，覆盖上述新增行为
- [x] 3.3 更新 `shared/README.md` 记录新参数与射线拾取注意事项

## 4. 验证
- [x] 4.1 运行根 `npm test` 与 `npm run build`，确保 7 件展品与共享模块全部通过
- [x] 4.2 运行 `openspec validate upgrade-exhibit-shell --strict` 通过
