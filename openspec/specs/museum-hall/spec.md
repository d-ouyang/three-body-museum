# museum-hall Specification

## Purpose

博物馆大厅是三体博物馆的入口页，负责陈列全部 3D 展品、按原著时代筛选展品，并提供进入各展品观测台和前往官方网站的链接。

## Requirements

### Requirement: 展品卡片陈列
大厅 SHALL 为每件已上线展品显示一张卡片，卡片 MUST 包含展品名称、副标题、简介、所属时代标签和“进入展厅”入口；点击卡片 MUST 跳转到该展品的观测台页面。当前上线展品为水滴探测器、万有引力号与红岸基地。

#### Scenario: 红岸基地卡片
- **WHEN** 访客浏览大厅展厅区
- **THEN** 能看到红岸基地卡片，时代标签为“地球时代”

#### Scenario: 进入红岸基地展厅
- **WHEN** 访客点击红岸基地卡片
- **THEN** 浏览器打开 `exhibits/red-coast/index.html`

### Requirement: 按时代筛选
大厅 SHALL 提供时代标签：全部、地球时代、危机纪元、威慑纪元、掩体与银河纪元。每个标签 MUST 显示该时代的展品数量；选中标签后 MUST 只显示该时代的展品，并同步更新展品总数徽标。所选时代 MUST 写入地址参数 `era`，带参数打开大厅时 MUST 直接显示对应筛选结果。

#### Scenario: 时代计数
- **WHEN** 访客打开大厅
- **THEN** 标签计数为：全部 3、地球时代 1、危机纪元 1、威慑纪元 1、掩体与银河纪元 0

#### Scenario: 筛选地球时代
- **WHEN** 访客点击“地球时代”标签
- **THEN** 只显示红岸基地卡片，展品总数徽标显示“1 件展品”，地址包含 `?era=earth`

#### Scenario: 通过地址打开筛选
- **WHEN** 访客直接打开 `index.html?era=earth`
- **THEN** “地球时代”标签处于选中状态，只显示红岸基地卡片

#### Scenario: 键盘切换标签
- **WHEN** 焦点在时代标签上时访客按左右方向键
- **THEN** 焦点与筛选结果切换到相邻标签

### Requirement: 空时代占位
当所选时代没有展品时，大厅 SHALL 显示“暂未开放”的占位卡片；选中“全部”时 SHALL 显示“敬请期待”占位卡片。

#### Scenario: 空时代
- **WHEN** 访客点击“掩体与银河纪元”标签
- **THEN** 不显示任何展品卡片，并显示“掩体与银河纪元 · 暂未开放”占位卡片

### Requirement: 官方链接与同人声明
大厅 SHALL 提供前往三体官网与三体世界观页面的外部链接（在新窗口打开），并在页脚声明本站为同人作品、与官方无关联。

#### Scenario: 官方链接
- **WHEN** 访客点击“三体官网”链接
- **THEN** 在新窗口打开 `https://www.3body.com/`

### Requirement: 首页螺旋光带背景
大厅首页 SHALL 以全屏 WebGL2 螺旋光带（LineSpiral）作为背景，光带配色取自站点色板（浅蓝、青色与深蓝），并在首屏文字下方提供柔和暗幕以保证可读性。背景 MUST NOT 拦截页面点击，MUST 在全屏范围内展示且不产生横向滚动。

#### Scenario: 首屏背景渲染
- **WHEN** 访客在支持 WebGL2 的浏览器打开大厅首页
- **THEN** 能看到围绕首屏中心旋转推进的蓝色螺旋光带，标题与说明文字清晰可读

#### Scenario: 背景不遮挡交互
- **WHEN** 访客点击导航、展厅卡片或时代筛选标签
- **THEN** 点击照常生效，背景不拦截事件

#### Scenario: WebGL2 不可用时降级
- **WHEN** 浏览器不支持 WebGL2 或创建上下文失败
- **THEN** 页面保留原有 CSS 星空渐变作为背景，页面其余功能正常

#### Scenario: 减少动态效果
- **WHEN** 系统开启“减少动态效果”偏好
- **THEN** 背景只呈现一帧静态螺旋光带，不持续运动

### Requirement: 顶部导航入口
顶部导航 SHALL 提供剧情时间线、人物关系图、展厅与三体官网四个入口，且 MUST NOT 再包含“外部链接”锚点入口。三体官网入口 MUST 在新窗口打开。

#### Scenario: 导航入口清单
- **WHEN** 访客查看顶部导航
- **THEN** 依次看到剧情时间线、人物关系图、展厅与三体官网，不再出现“外部链接”

#### Scenario: 打开官网
- **WHEN** 访客点击导航中的“三体官网”
- **THEN** 在新窗口打开 `https://www.3body.com/`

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

### Requirement: 百大战舰图鉴入口
大厅首页 SHALL 提供通往 `warships/index.html`「百大战舰 · 3D 共创图鉴」的入口：宽屏顶部导航 MUST 包含「百大战舰」链接；「外部链接」区块 MUST 包含同名入口卡片（对移动端同样可用）；`sitemap.xml` MUST 收录该页面，`deploy.sh` MUST 将其纳入同步范围。

#### Scenario: 从首页进入百大战舰图鉴
- **WHEN** 访客在首页点击「外部链接」区块的「百大战舰 · 3D 共创图鉴」卡片（或宽屏导航中的「百大战舰」）
- **THEN** 打开 `warships/index.html`

#### Scenario: 图鉴页可被检索发布
- **WHEN** 检查 `sitemap.xml` 与 `deploy.sh`
- **THEN** sitemap 含 `https://3body.nianan.site/warships/index.html`，部署脚本同步 `warships` 目录

### Requirement: 环矛级重巡展品入口与计数同步
大厅首页 SHALL 在展厅列表中加入第 38 件展品「环矛级重巡」，所属分组 MUST 为新增的「共创特展」（`data-era="special"`），并新增同名筛选标签。全部展品数 MUST 为 38；选中「共创特展」时 MUST 只显示该 1 张卡片、总数徽标显示「1 件展品」且 URL 写入 `era=special`。页面 description 与 JSON-LD `CollectionPage/ItemList` MUST 更新为 38 件（position 1–38，末项为环矛级重巡）；`sitemap.xml` MUST 收录 `https://3body.nianan.site/exhibits/ring-lance/index.html` 且总条目为 43 条。既有五个分组名称与其它展品卡片 MUST NOT 被移除或改写。

#### Scenario: 首页计数与标签
- **WHEN** 读取首页展品卡片与时代标签
- **THEN** 共 38 张卡片，标签依次为 全部 38 / 地球时代 11 / 危机纪元 11 / 威慑纪元 7 / 掩体与银河纪元 8 / 共创特展 1，徽标显示「38 件展品」

#### Scenario: 筛选共创特展
- **WHEN** 点击「共创特展」标签
- **THEN** 仅显示「环矛级重巡」一张卡片，徽标显示「1 件展品」，地址为 `?era=special`，占位卡不显示

#### Scenario: JSON-LD 与 sitemap
- **WHEN** 解析首页 JSON-LD 与 `sitemap.xml`
- **THEN** `numberOfItems` 为 38 且第 38 项为环矛级重巡 URL；sitemap 共 43 条且包含该 URL

#### Scenario: 卡片进入展品
- **WHEN** 点击「环矛级重巡」卡片
- **THEN** 打开 `exhibits/ring-lance/index.html` 观测台页面
