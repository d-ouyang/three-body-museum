# Delta: warship-index

## MODIFIED Requirements

### Requirement: 百大战舰图鉴页与来源声明
站点 SHALL 提供独立页面 `warships/index.html` 作为《三体 · 全球 3D 战舰共创计划》百强作品的外部索引。页面 MUST 自包含（内联样式与脚本、无外链脚本/样式/图片资源），并 MUST 显著声明：本页为文字索引、不展示图片且不包含 3D 模型文件、作品版权归创作者与三体宇宙所有、本站为非官方同人站点且与三体宇宙、Tripo 无隶属关系；MUST 提供官方活动页、百强名册页与站内三视图图册页（`gallery/index.html`）的入口与数据整理日期。

#### Scenario: 打开图鉴页
- **WHEN** 访客打开 `warships/index.html`
- **THEN** 看到标题、100 / 32 / 68 / 3 / 10 统计条、来源与版权声明、官方活动页与官方名册入口、三视图图册入口

#### Scenario: 页面不加载外部资源
- **WHEN** 检查页面 DOM 与网络请求
- **THEN** 页面无 `<img>`、无外部脚本/样式请求，仅用户点击卡片时才跳转外部页面

#### Scenario: 进入三视图图册
- **WHEN** 访客点击顶部导航的「三视图图册」或提示区内的图册链接
- **THEN** 打开站内 `warships/gallery/index.html`
