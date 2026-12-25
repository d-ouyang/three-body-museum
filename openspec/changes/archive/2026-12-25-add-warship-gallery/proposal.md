# Proposal: add-warship-gallery

## Why

`docs/three-body-warship/` 已归档《三体 · 全球 3D 战舰共创计划》官方百强名册的 100 件 × 3 视角三视图，但只在本地以 `gallery.html` 供内部查看；站点上线的 `warships/index.html` 是无图索引，访客看不到作品样子，也无从核对编号、创作者与名次的对应。需要一个可公开访问、逐件署名并明确非商业同人边界的「三视图图册」页面，作为百大战舰图鉴的配套展示层。

## What Changes

- 新增 `warships/gallery/index.html` 与 `warships/gallery/ships/`：100 件作品 × 3 视角共 300 张官方公开三视图，按官方编号 NO.001–100 排列，逐件绑定编号、创作者、身份、舰队/Ambassador、TOP 10 档位与官方 3D 模型页 / 名册外链。
- 首屏显著位置加入「来源与免责声明（非商业同人展示）」：不商用、不打包下载、不二次创作或裁切改绘、版权归创作者与三体宇宙 / Tripo、与官方无隶属关系、经 GitHub Issues 可联系下架或更正署名。
- 提供筛选（全部 / TOP 10 / 三支舰队 / Ambassador）与搜索（数字按编号精确匹配、文本按创作者匹配）、点击图片切换三视图、空状态、`aria-live` 与 reduced-motion 处理。
- `warships/index.html` 导航与提示区加入图册入口，并把「不转载任何图片」的旧声明改写为「本页为文字索引、不展示图片，三视图另见图册」以保持事实一致。
- `sitemap.xml` 收录图册页；`deploy.sh` 通过既有的 `warships` 目录同步 profile 一并发布图册与 300 张图，无需新增根资产；`docs/` 下的研究副本仍不随部署上线。
- 图册补齐独立 title / description / canonical / OG / Twitter / JSON-LD（ImageGallery + BreadcrumbList）与站点 favicon。

## Impact

- 新增文件：`warships/gallery/index.html`、`warships/gallery/ships/NO.xxx_<作者>/view-{1,2,3}.webp`（300 张，约 10.2 MB）。
- 修改：`warships/index.html`（导航 + 声明文案）、`sitemap.xml`、`openspec/specs/warship-index/spec.md`、`docs/HANDOFF.md`、`docs/three-body-warship/README.md`。
- 版权边界：仅展示官方名册已公开的三视图，逐件署名并附官方外链，非商用、不提供下载；若权利人提出异议，按免责声明经 Issues 下架或更正。
