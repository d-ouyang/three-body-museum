# warship-index Specification

## Purpose

TBD - created by archiving change add-warship-index. Update Purpose after archive.

## Requirements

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

### Requirement: 百件作品卡片与官方外链
页面 SHALL 展示 100 张作品卡片，每张包含编号（NO.001–NO.100）、创作者名、身份（Tripo Ambassador 或 创作者优质投稿）、所属舰队或 Ambassador 标记，以及 TOP 10 徽标（仅 NO.033–NO.042）。68 位创作者优质投稿卡片的链接 MUST 指向各自 Tripo 官方模型页；32 位 Tripo Ambassador 卡片的链接 MUST 指向官方百强名册页；所有外链 MUST 在新窗口打开并带 `rel="noopener noreferrer"`。

#### Scenario: 卡片数量与链接
- **WHEN** 统计页面卡片与外链
- **THEN** 卡片共 100 张，其中 68 个指向 `studio.tripo3d.*/3d-model/...` 模型页、32 个指向官方百强名册页，TOP 10 标记共 10 个（NO.033–NO.042）

#### Scenario: 点击创作者模型卡片
- **WHEN** 访客点击 NO.033 卡片的「打开 3D 模型」
- **THEN** 新窗口打开 Tripo 官方对应模型详情页（`https://studio.tripo3d.com/3d-model/cc6e1034-bf80-4074-b5ab-eb5d9a54e289`）

#### Scenario: 点击 Ambassador 卡片
- **WHEN** 访客点击 NO.001 卡片的「查看官方名册」
- **THEN** 新窗口打开 Tripo 官方百强名册页

### Requirement: 筛选、搜索与 TOP 10
页面 SHALL 提供舰队/身份筛选（全部 100、亚洲舰队 38、北美舰队 15、欧洲舰队 15、Ambassador 32）、搜索框与「仅看 TOP 10」开关。搜索纯数字（含 `042`、`no.042` 写法）MUST 仅按编号精确匹配；其余查询 MUST 按创作者名匹配（忽略大小写与空白）。筛选结果 MUST 实时更新计数与空状态，并 MUST 同步到地址查询参数 `fleet`、`top`、`q`。

#### Scenario: 按舰队筛选
- **WHEN** 访客选择「亚洲舰队」
- **THEN** 只显示 38 张亚洲舰队卡片，结果行显示「显示 38 / 100 件 · 筛选：亚洲舰队」，地址带 `?fleet=asia`

#### Scenario: 编号精确搜索
- **WHEN** 访客在搜索框输入 `033`
- **THEN** 只显示 NO.033 一张卡片，不会匹配作者名中含数字串的其他作品

#### Scenario: 仅看 TOP 10
- **WHEN** 访客勾选「仅看 TOP 10」
- **THEN** 只显示 NO.033–NO.042 共 10 张卡片，结果行含「仅 TOP 10」

#### Scenario: 无匹配结果
- **WHEN** 访客输入不存在的关键词
- **THEN** 不显示卡片并显示空状态提示

### Requirement: 键盘与响应式
筛选标签 SHALL 支持左右方向键切换并暴露 `aria-selected`；结果行 MUST 使用 `aria-live="polite"`；桌面 1440 宽 MUST 为多列网格，390 宽 MUST 为单列且无横向溢出；`prefers-reduced-motion` 下 MUST 关闭过渡与悬停位移。

#### Scenario: 手机视口
- **WHEN** 在 390×844 视口打开图鉴页
- **THEN** 卡片单列排列、页面无横向滚动、标题不溢出

#### Scenario: 键盘切换筛选
- **WHEN** 焦点位于筛选标签上时按右方向键
- **THEN** 焦点与筛选结果切换到下一个标签
