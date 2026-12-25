# warship-gallery Specification

## Purpose

TBD - created by archiving change add-warship-gallery. Update Purpose after archive.

## Requirements

### Requirement: 百大战舰三视图图册与排名绑定
站点 SHALL 提供独立页面 `warships/gallery/index.html`，展示《三体 · 全球 3D 战舰共创计划》官方百强名册公开的 100 件作品 × 3 视角共 300 张三视图。卡片 MUST 按官方编号 NO.001–NO.100 升序排列，并逐件绑定：编号、创作者署名、身份（Tripo Ambassador 或 创作者优质投稿）、舰队或 Ambassador 标记、TOP 10 档位（NO.033–NO.042）与官方 3D 模型页 / 官方名册外链。图片 MUST 以站内相对路径 `ships/NO.xxx_<作者>/view-{1,2,3}.webp` 随站点同步，MUST NOT 引用外部图床或热链。

#### Scenario: 打开三视图图册
- **WHEN** 访客打开 `warships/gallery/index.html`
- **THEN** 看到标题「百大战舰 · 三视图图册」、说明与免责声明，以及按 NO.001 起顺序排列的 100 张作品卡片

#### Scenario: 卡片绑定关系
- **WHEN** 检查任意卡片（如 NO.033）
- **THEN** 卡片含 NO.033、创作者 Anonymous1787920617、创作者优质投稿、欧洲舰队、TOP 10 徽标，以及指向 Tripo 官方模型页 `https://studio.tripo3d.com/3d-model/cc6e1034-bf80-4074-b5ab-eb5d9a54e289` 的外链

#### Scenario: 三视图完整可用
- **WHEN** 统计图册图片文件并请求其中任意一张
- **THEN** 共 100 个作品目录、300 张 `view-{1,2,3}.webp`，均返回 HTTP 200 且为可解码 webp（1200×900）

#### Scenario: 点击切换三视图
- **WHEN** 访客点击某张卡片的图片
- **THEN** 图片依次切换为 view-1 → view-2 → view-3 → view-1，右下角标签同步为 1 / 3、2 / 3、3 / 3，`alt` 文本同步更新视角序号

### Requirement: 逐件署名、官方外链与免责声明
每张卡片 MUST 明文显示创作者署名、身份与「来源：官方百强名册」标注；68 位创作者优质投稿卡片的外链 MUST 指向各自 Tripo 官方模型页，32 位 Tripo Ambassador 卡片的外链 MUST 指向官方百强名册页，全部外链 MUST 在新窗口打开并带 `rel="noopener noreferrer"`。页面首屏 MUST 在可见位置展示「来源与免责声明（非商业同人展示）」，内容 MUST 包含：非商业用途、不提供图片打包下载、不进行二次创作/裁切/改绘/去署名、著作权归各创作者与三体宇宙 / Tripo、来源为官方公开名册三视图、本站与三体宇宙及 Tripo 无隶属或合作关系、权利人可经 GitHub 仓库 Issues 联系下架或更正署名。页面 MUST NOT 提供 `download` 属性链接、压缩包或批量下载入口。

#### Scenario: 外链数量与安全性
- **WHEN** 统计图册卡片外链
- **THEN** 恰好 68 个指向 `studio.tripo3d.com/3d-model/...`、32 个指向官方百强名册页，全部为 `target="_blank"` 且 `rel` 含 `noopener noreferrer`

#### Scenario: 免责声明可见且完整
- **WHEN** 打开页面并读取首屏免责声明文本
- **THEN** 文本包含「非商业」「不提供图片打包下载」「二次创作」「三体宇宙 / Tripo」「无隶属」「GitHub 仓库 Issues」等要点

#### Scenario: 不提供下载
- **WHEN** 检查页面全部链接与按钮
- **THEN** 不存在 `download` 属性，不存在打包下载按钮或压缩包链接

### Requirement: 图册筛选、搜索与响应式
图册 SHALL 提供筛选（全部 100、TOP 10 10、亚洲舰队 38、北美舰队 15、欧洲舰队 15、Ambassador 32）与搜索框。搜索纯数字 MUST 仅按官方编号精确匹配（`033` 只显示 NO.033）；其余文本 MUST 按创作者署名匹配（忽略大小写与空白）。筛选结果 MUST 实时更新 `aria-live="polite"` 的计数行与空状态，筛选标签 MUST 暴露 `aria-pressed`。桌面视口 MUST 为多列网格，390 宽视口 MUST 为单列且无横向溢出；`prefers-reduced-motion` 下 MUST 关闭悬停位移动画与图片缩放。

#### Scenario: 仅看 TOP 10
- **WHEN** 访客点击「TOP 10」筛选
- **THEN** 只显示 NO.033–NO.042 共 10 张卡片，结果行显示筛选与总数

#### Scenario: 编号精确搜索
- **WHEN** 访客在搜索框输入 `033`
- **THEN** 只显示 NO.033 一张卡片；输入 `leao` 只显示 NO.034

#### Scenario: 无匹配结果
- **WHEN** 访客输入不存在的关键词
- **THEN** 卡片全部隐藏并显示空状态提示

#### Scenario: 手机视口
- **WHEN** 在 390×844 视口打开图册页
- **THEN** 卡片单列排列、顶栏分为品牌与导航两行、页面无横向滚动、免责声明可完整阅读

### Requirement: 图册入口、SEO 与发布范围
`warships/index.html` MUST 提供指向 `gallery/index.html` 的站内链接（顶部导航与提示区）；`sitemap.xml` MUST 收录图册页面；`deploy.sh` MUST 随 `warships` 目录同步图册页与 300 张图片。图册页 MUST 具备独立的 title、description、keywords、canonical、Open Graph / Twitter 卡片、站点 favicon，以及 JSON-LD（`ImageGallery` 100 项与三级 `BreadcrumbList`）。`docs/` 下的本地研究资料（含 `docs/three-body-warship/gallery.html`）MUST NOT 纳入部署。

#### Scenario: sitemap 收录
- **WHEN** 解析 `sitemap.xml`
- **THEN** 包含 `https://3body.nianan.site/warships/gallery/index.html`，URL 无重复

#### Scenario: 部署范围
- **WHEN** 运行 `./deploy.sh --dry-run`
- **THEN** 同步清单包含 `warships/gallery/index.html` 与 `warships/gallery/ships/` 下的图片，但不包含 `docs/`

#### Scenario: 图册 SEO 元信息
- **WHEN** 检查图册页 `<head>`
- **THEN** canonical 为 `https://3body.nianan.site/warships/gallery/index.html`，JSON-LD 可解析且 `ImageGallery.image` 长度为 100
