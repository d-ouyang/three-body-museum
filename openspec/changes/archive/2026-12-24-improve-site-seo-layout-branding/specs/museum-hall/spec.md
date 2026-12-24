# Delta: museum-hall

## ADDED Requirements

### Requirement: 首页检索元信息与结构化数据
大厅首页 SHALL 在 `<head>` 提供面向搜索与分享的元信息：含「三体」与「3D 模型」关键词的 title、description、keywords、robots、`theme-color`、绝对地址 canonical、Open Graph 与 Twitter Card（1200×630 分享封面），并以内联 JSON-LD 声明 `WebSite` 与含 37 件展品的 `CollectionPage`/`ItemList`。

#### Scenario: 检索元信息齐全
- **WHEN** 抓取 `https://3body.nianan.site/` 的 HTML
- **THEN** 能看到 title、description、keywords、canonical、og:title/og:description/og:image、twitter:card 与 JSON-LD

#### Scenario: 结构化数据列出展品
- **WHEN** 解析首页 JSON-LD
- **THEN** `ItemList` 共 37 项，position 从 1 连续到 37，每项包含展品名称与绝对 URL，且与 `sitemap.xml` 中的展品地址一致

### Requirement: 首页区块标题居中
大厅首页的「展厅」与「外部链接」两个区块标题 SHALL 水平居中，数量标签与标题同组居中，说明文字在下方居中，在桌面与手机视口下均不偏移。

#### Scenario: 桌面与手机标题居中
- **WHEN** 在 1440×900 与 390×844 视口打开首页
- **THEN** 「展厅」「37 件展品」与「外部链接」标题位于内容区水平中线，说明文字在标题下方居中

### Requirement: 站点图标
站点 SHALL 提供水滴图案的 `favicon.svg`、`favicon.ico`（16/32/48）与 `apple-touch-icon.png`（180×180）；首页与剧情页 MUST 通过 `<link rel="icon">` 与 `<link rel="apple-touch-icon">` 引用，访问 `/favicon.ico` MUST 返回 200。

#### Scenario: 浏览器请求站点图标
- **WHEN** 浏览器打开首页或任一剧情页
- **THEN** 加载水滴图标，`/favicon.ico` 不再返回 404

### Requirement: 检索入口文件
站点根目录 SHALL 提供 `robots.txt`（允许抓取并声明 sitemap）与 `sitemap.xml`（覆盖首页、剧情时间线、人物关系图与 37 件展品，共 40 条不重复地址），并随 `deploy.sh` 一起发布。

#### Scenario: 搜索蜘蛛读取站点地图
- **WHEN** 抓取 `https://3body.nianan.site/robots.txt` 与 `/sitemap.xml`
- **THEN** robots 指向 sitemap，sitemap 列出全部 40 条可访问页面地址
