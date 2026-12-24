# Proposal: improve-site-seo-layout-branding

## Why

三体博物馆已经上线 37 件展品，但首页几乎没有面向搜索的元信息（标题偏短、无关键词、无结构化数据、无分享封面），导航与标题区块仍靠左对齐，站点缺少浏览器小图标（访问时 `/favicon.ico` 404），剧情页也缺少描述与分享信息。这些直接影响「三体 3D 模型 / 三体博物馆 / 三体时间线」等词的检索曝光和分享呈现。

## What Changes

- **SEO**：首页补齐 title、description、keywords、robots、canonical、Open Graph、Twitter Card 与 JSON-LD（WebSite + CollectionPage/ItemList 37 件展品）；首屏 lede 文案自然融入《三体》与 3D 模型关键词。
- **剧情页 SEO**：`story/index.html` 与 `story/relations.html` 补齐 description、keywords、canonical、OG/Twitter、JSON-LD 与站点图标；时间线标题补上「三体博物馆」。
- **检索入口**：新增 `robots.txt`（声明 sitemap）与 `sitemap.xml`（首页、2 个剧情页、37 件展品，共 40 条）。
- **布局**：首页「展厅」与「外部链接」两个 `.section-head` 改为纵向居中（标题 + 数量标签一组居中，说明文字在下方居中）；修复 flex 下 `margin: 0 auto` 抵消 `justify-content: center` 的问题。
- **品牌资产**：新增水滴图标 `favicon.svg`、`favicon.ico`（16/32/48）、`apple-touch-icon.png`（180）、`og-cover.png`（1200×630 首页实拍），首页与剧情页、`deploy.sh` 全部接入。
- **文档**：新增本轮优化记录与项目 handoff 文档。
- 展品页保持不变（已有各自 title / description / 内联图标，且受离线单文件约束不允许出现 `href="http…"`）。

## Impact

- Affected specs: `museum-hall`（新增 SEO、居中标题、站点图标、检索入口要求）、`story-timeline-ui`（新增剧情页 SEO 要求）
- Affected code: `index.html`、`story/index.html`、`story/relations.html`、`deploy.sh`；新增 `favicon.svg`、`favicon.ico`、`apple-touch-icon.png`、`og-cover.png`、`robots.txt`、`sitemap.xml`、`docs/HANDOFF.md`、`docs/optimization-round-2026-12-24.md`
