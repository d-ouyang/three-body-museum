# Design: add-warship-gallery

## 定位

`warships/index.html` 是「数据索引」：无图、文字卡片、外链官方模型页，自包含单文件。
`warships/gallery/index.html` 是「三视图图册」：把官方公开名册里每件作品的三张渲染图按名次铺开，让访客不进 Tripo 也能一眼看到外观，再用外链把人导回官方页面。两者共用同一份 `docs/three-body-warship/manifest.json` 数据来源，页面互相可达。

## 页面结构

```
warships/
  index.html                 文字索引（已有，本轮加图册入口与声明修正）
  gallery/
    index.html               图册页（生成物，单文件内联样式与脚本）
    ships/
      NO.001_Tony-Jensen/view-{1,2,3}.webp
      … 100 个目录 / 300 张 1200×900 webp
```

- 图片复制自 `docs/three-body-warship/ships/`，保持原文件名、原分辨率（1200×900），不加裁切、不改内容、不加水印。
- 页面卡片顺序按 `rankNo`（NO.001–100）升序，与官方名册编号绑定；TOP 10（NO.033–042）带金色标记。官方海报 TOP 10 栏为字母序，不臆造 1–10 内部名次。

## 免责声明与署名（合规设计）

- 首屏 hero 之后立即放 `aside.notice#disclaimer`（金色边框，移动端首屏可见），四段：
  1. 非商业同人展示，不作商业用途，不提供打包下载，不进行二次创作、裁切、改绘、去署名；
  2. 版权归各创作者与三体宇宙 / Tripo；来源为官方公开名册三视图；与非官方站点无隶属；
  3. 逐件保留编号、创作者与官方模型页 / 名册链接，查看可交互 3D 请前往官方；
  4. 权利人异议经 GitHub Issues 联系，及时下架或更正。
- 每张卡片页脚固定显示「来源：官方百强名册」，且链接为官方 3D 模型页（68 件）或官方名册（32 件）。
- 不提供 `<a download>`、压缩包或原图直链；页面无任何自定义下载按钮。

## 交互与可访问性

- `.pic` 使用 `<button type="button">`，点击循环 `view-1 → view-2 → view-3 → view-1`，同时更新 `alt` 与右下角 `n / 3` 标签；对键盘原生可用。
- 筛选复用索引页语义：`aria-pressed` 标签、`aria-live="polite"` 结果行、空状态；额外把搜索收紧为「纯数字按编号精确匹配」，避免 `033` 误中作者名含 33 的条目。
- 图片 `loading="lazy"`、`width=1200 height=900` 预留比例，避免布局抖动。
- `prefers-reduced-motion` 关闭悬停位移、缩放与过渡；390 宽顶栏分两行、卡片单列且无横向溢出。

## 部署与 SEO

- `deploy.sh` 的 `ASSETS` 已包含 `warships`，图册与 300 张图自动随站点同步；`docs/` 不在 `ASSETS`，研究副本与 `docs/three-body-warship/gallery.html` 不会上线。
- `sitemap.xml` 在百大战舰索引条目后追加图册 URL（priority 0.7，lastmod 2026-12-25）。
- head：独立 title / description / keywords / canonical / OG / Twitter；`favicon.svg|ico` 与 `apple-touch-icon` 使用 `../../` 相对路径；JSON-LD 为 `ImageGallery`（100 个 `ImageObject`，含 position、contentUrl、creator、creditText）与三级 `BreadcrumbList`。

## 取舍

- 原图原样上线（10.2 MB）而非压缩成缩略图：数量有限、webp 单张平均约 34 KB，且官方名册展示的就是这组图；避免二次加工图片本身。
- 不把 `docs/` 整目录纳入部署：保持研究资料与公开页面分离。
- 不在页面内嵌任何官方模型页 iframe：Tripo 条款与时效签名 URL 都不允许。
