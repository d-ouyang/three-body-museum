# 优化记录 · 2026-12-24（首页 SEO / 标题居中 / 站点图标）

本轮三件事：**面向「三体」检索词的 SEO 优化**、**首页两个区块标题居中**、**水滴站点图标**。另附验证结果与文件清单；项目整体交接见 `docs/HANDOFF.md`。

## 1. SEO 与检索优化

| 项目 | 改动 | 文件 |
|---|---|---|
| 首页标题 | `三体博物馆 · 三维展厅` → `三体博物馆 · 三维展厅｜《三体》3D 模型与世界观展示`（28 字） | `index.html` |
| 首页描述 | 63 字，覆盖 37 件 3D 模型、可旋转/剖视/拆解、剧情时间线、人物关系图 | `index.html` |
| 关键词 | 15 个：三体、三体博物馆、三体 3D 模型、三体世界观、三体剧情时间线、三体人物关系图、水滴探测器、万有引力号、自然选择号、蓝色空间号、星环号、红岸基地、墨子宇宙铜球、三体同人、刘慈欣 | `index.html` |
| 抓取与规范化 | `robots: index,follow,max-image-preview:large`、`theme-color`、`canonical: https://3body.nianan.site/` | `index.html` |
| 社交分享 | Open Graph（10 项）+ Twitter Card（4 项），封面 `og-cover.png`（1200×630 首页实拍） | `index.html`、`og-cover.png` |
| 结构化数据 | JSON-LD：`WebSite` + `CollectionPage`，`mainEntity` 为 37 件展品的 `ItemList`（名称、顺序、绝对 URL） | `index.html` |
| 首屏文案 | lede 改为「把《三体》里的器物与舰船做成可旋转、可剖开、可拆解的 3D 模型，逐件看清它们的结构。」，自然带入核心词 | `index.html` |
| 剧情页 | 时间线页标题补「三体博物馆」；两页均补 description、keywords、canonical、OG/Twitter、JSON-LD `WebPage`、站点图标 | `story/index.html`、`story/relations.html` |
| robots | 允许全部抓取并声明 sitemap | `robots.txt`（新增） |
| sitemap | 首页、2 个剧情页、37 件展品，共 40 条不重复地址 | `sitemap.xml`（新增） |

**展品页为什么没改 `<head>`**：37 件展品由 `shared/page.html` + `shared/build.mjs` 生成，每页已有独立 title、description 与内联水滴图标；同时构建守卫与各展品离线单文件测试都断言页面不含 `(src|href)="https?://`，加入 `<link rel="canonical" href="https://…">` 会破坏离线约束。因此通过首页 JSON-LD、sitemap 与站内链提升展品可发现性，保留离线不变量。

## 2. 布局：区块标题居中

- 首页「展厅」（连同 `37 件展品` 标签）与「外部链接」两组标题改为水平居中，说明文字在标题下方独立一行居中；桌面与手机一致。
- CSS：`.section-head` 改为 `flex-direction: column; align-items: center; text-align: center`；新增 `.section-title` 包住 `h2` 与 `.tag` 成组居中；`#exhibits` 的标题区相应包了一层。
- 踩坑记录：最初给段落设 `flex-basis: 100%; margin: 0 auto`，但 flex 布局里自动边距会吃掉全部剩余空间，`justify-content: center` 失效、段落也因被 `max-width` 夹住而没换行——所以改了纵向布局，后续勿再给该容器内元素加 `margin: auto`。

## 3. 站点图标与分享封面

- 水滴图标：Python/PIL 4 倍超采样绘制（深底 `#05070b` 圆角、纵向渐变 `#f2f8ff → #7fd3ff → #2a5fd0`、高光弧）。
  - `favicon.svg`（矢量，手写路径）
  - `favicon.ico`（打包 16/32/48 三档 PNG 条目）
  - `apple-touch-icon.png`（180×180 满版，iOS 自动圆角）
- `og-cover.png`：无头 Chrome 实拍首页 1200×630，已用于 OG/Twitter 封面。
- 首页与两个剧情页都通过 `<link rel="icon">` / `apple-touch-icon` 引用；访问 `/favicon.ico` 不再 404。
- `deploy.sh` 的 `ASSETS` 增加 6 个根目录文件：`favicon.ico favicon.svg apple-touch-icon.png og-cover.png robots.txt sitemap.xml`。

## 4. 验证

| 验证项 | 结果 |
|---|---|
| JSON-LD 合法性 | 解析通过，37 个 ItemList 项，position 1–37 连续，URL 唯一 |
| sitemap.xml | XML 解析通过，40 条 URL 全部唯一，对应本地文件全部存在，与 JSON-LD 展品集合一致 |
| robots.txt | 末行为 `Sitemap: https://3body.nianan.site/sitemap.xml` |
| 标题/描述长度 | title 28 字，description 63 字；剧情页 description 62 / 57 字 |
| 桌面与手机截图 | 1440×900 与 390×844 下两个标题区水平居中；无横向溢出；无头浏览器零控制台错误（原 `favicon.ico` 404 消除） |
| 图标文件 | ICO 含 16/32/48；SVG 渲染实拍为水滴；apple-touch 180×180；og-cover 1200×630 |
| 脚本语法 | `bash -n deploy.sh` 通过 |
| 线上部署后 | 首页、`/robots.txt`、`/sitemap.xml`、`/favicon.ico`、`/favicon.svg`、`/apple-touch-icon.png`、`/og-cover.png` 均为 200，线上 HTML 含新标题与 JSON-LD（见最终汇报） |

## 5. 文件改动清单

- 修改：`index.html`、`story/index.html`、`story/relations.html`、`deploy.sh`、`openspec/specs/museum-hall/spec.md`、`openspec/specs/story-timeline-ui/spec.md`
- 新增：`favicon.svg`、`favicon.ico`、`apple-touch-icon.png`、`og-cover.png`、`robots.txt`、`sitemap.xml`、`docs/optimization-round-2026-12-24.md`、`docs/HANDOFF.md`、`openspec/changes/archive/2026-12-24-improve-site-seo-layout-branding/`
- OpenSpec 变更：`improve-site-seo-layout-branding`（`--strict` 校验通过并归档；museum-hall +4 需求，story-timeline-ui +1 需求）
