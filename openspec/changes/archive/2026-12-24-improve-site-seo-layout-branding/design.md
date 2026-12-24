# Design: improve-site-seo-layout-branding

## 技术决策

1. **只优化首页与两个剧情页的检索元信息**。展品页由 `shared/page.html` + `buildExhibit()` 生成，已有独立 title、description 与内联 SVG 图标；且构建守卫与 37 件展品的离线单文件测试都断言页面不含 `href="https?://…"`，加入 canonical 会破坏离线约束。因此展品页保持原样，通过 sitemap 与首页 JSON-LD 提升可发现性。
2. **结构化数据**用 JSON-LD 放在 `<head>`：`WebSite`（站点名与别名）+ `CollectionPage`，`mainEntity` 为 `ItemList`，按首页卡片顺序列出 37 件展品（名称、位置、绝对 URL）。
3. **关键词与文案**：`keywords` 覆盖站点名、三体 3D 模型、三体世界观、时间线/关系图、代表作（水滴、万有引力号、自然选择号、蓝色空间号、星环号、红岸基地、墨子铜球）与「三体同人/刘慈欣」；description 控制在 63 字，首屏 lede 改写为「把《三体》里的器物与舰船做成可旋转、可剖开、可拆解的 3D 模型，逐件看清它们的结构。」。
4. **标题居中**：`.section-head` 改为 `flex-direction: column; align-items: center; text-align: center`；「展厅」的 `h2` 与数量 `.tag` 包进 `.section-title` 居中成组，段落作为第二行居中。此前把段落设 `margin: 0 auto` 会让 flex 的剩余空间被自动边距吃掉，导致 `justify-content: center` 失效，这个坑记在优化记录里。
5. **图标与封面**：水滴图标用 Python/PIL 4× 超采样绘制（圆角深底 `#05070b`、纵向渐变 `#f2f8ff → #7fd3ff → #2a5fd0` 的水滴、高光弧），导出 16/32/48 打包 ICO、180 无圆角留白的 apple-touch-icon 与手写 `favicon.svg`；OG 封面用无头 Chrome 实拍首页 1200×630。
6. **部署**：`deploy.sh` 的 `ASSETS` 增加 `favicon.ico favicon.svg apple-touch-icon.png og-cover.png robots.txt sitemap.xml`，SSH 与首页校验不变。

## 验收

- 元信息：首页 title/description/keywords/canonical/OG/Twitter/JSON-LD 齐全，JSON-LD 37 项位置连续且 URL 唯一。
- 检索入口：`sitemap.xml` 40 条不重复，本地文件全部存在；`robots.txt` 指向 sitemap。
- 视觉：1440×900 与 390×844 下「展厅」「外部链接」标题居中，布局无溢出；`favicon.ico` 本地 200，无头浏览器零控制台错误。
- 文档：优化记录与 handoff 落盘；提交、推送、部署后线上逐项复核。
