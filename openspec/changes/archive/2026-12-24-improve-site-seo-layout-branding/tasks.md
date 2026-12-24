# Tasks: improve-site-seo-layout-branding

## 1. SEO 元信息

- [x] 1.1 首页 title、description、keywords、robots、theme-color、canonical
- [x] 1.2 首页 Open Graph / Twitter Card 与 1200×630 分享封面 `og-cover.png`
- [x] 1.3 首页 JSON-LD：WebSite + CollectionPage / ItemList（37 件展品）
- [x] 1.4 首屏 lede 文案融入《三体》与 3D 模型关键词
- [x] 1.5 剧情页 `story/index.html`、`story/relations.html` 补齐描述、关键词、canonical、OG/Twitter、JSON-LD

## 2. 检索入口

- [x] 2.1 新增 `robots.txt`（允许全部、声明 sitemap）
- [x] 2.2 新增 `sitemap.xml`（首页、2 个剧情页、37 件展品，共 40 条）

## 3. 布局与品牌资产

- [x] 3.1 首页 `.section-head` 纵向居中，展厅标题与数量标签成组居中
- [x] 3.2 新增 `favicon.svg`、`favicon.ico`（16/32/48）、`apple-touch-icon.png`（180），首页与剧情页接入
- [x] 3.3 `deploy.sh` 同步新增的根目录静态资源

## 4. 记录与验证

- [x] 4.1 新增优化记录 `docs/optimization-round-2026-12-24.md` 与 `docs/HANDOFF.md`
- [x] 4.2 结构化数据 / sitemap / robots 脚本校验；桌面与手机无头截图确认标题居中
- [x] 4.3 本地零控制台错误（favicon 404 消除）；`bash -n deploy.sh` 通过
- [x] 4.4 提交、推送、部署后线上复核
