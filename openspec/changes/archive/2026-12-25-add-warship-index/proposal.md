# Proposal: add-warship-index

## Why

三体宇宙 × Tripo 的「全球 3D 战舰共创计划」已公布百大战舰（Top 100）。经调研（`docs/three-body-warship/web-3d-research.md`），官方模型与三视图受版权与条款限制不宜直接转载；`docs/HANDOFF.md` 与调研结论给出的低成本合规路径 A 是「官方外链图鉴」：只展示编号、作者、身份、舰队等事实信息并跳转官方页面。这样既能让站内用户按舰队/编号找到 100 件官方共创作品，又不需要转载任何受版权保护的模型或图片。

## What Changes

- 新增独立页面 `warships/index.html`（自包含单文件）：固定头部（返回大厅、官方活动页、百强名册）、标题区、统计条、来源与版权声明、搜索框、舰队/身份筛选、TOP 10 开关、结果统计、100 张卡片（编号、作者、身份、舰队徽标、TOP 10 标记、外链按钮）与空状态。
- 68 位创作者投稿卡片外链各自 Tripo 官方 3D 模型页；32 位 Tripo Ambassador 卡片外链官方百强名册页；卡片统一 `target="_blank" rel="noopener noreferrer"`。
- 交互：按舰队/Ambassador 筛选（全部 100 / 亚洲舰队 38 / 北美舰队 15 / 欧洲舰队 15 / Ambassador 32）、搜索（纯数字精确匹配编号，其余匹配作者名）、仅看 TOP 10（NO.033–NO.042）、结果实时提示、筛选状态写入 URL 查询参数（`fleet` / `top` / `q`）、空结果提示、标签左右方向键切换。
- 不使用任何官方图片/模型/Logo：舰队与身份图标均为本站原创几何线稿（环、楔、方块、星形），只用站内色板。
- 首页入口：宽屏导航新增「百大战舰」链接（移动端沿用现有规则隐藏，由外部链接区块卡片兜底）；「外部链接」区块新增「百大战舰 · 3D 共创图鉴」入口卡片。
- 同步 `sitemap.xml`（新增 warships/index.html）与 `deploy.sh`（`ASSETS` 增加 `warships`）。
- OpenSpec 新增 `warship-index` 规格并在 `museum-hall` 追加入口要求。

## Impact

- Affected specs: `warship-index`（新增）、`museum-hall`（新增入口要求）
- Affected code: `warships/index.html`（新增）、`index.html`、`sitemap.xml`、`deploy.sh`
- 无模型/图片资产上线；仅文字元数据与外链。
