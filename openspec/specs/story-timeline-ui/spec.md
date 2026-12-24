# story-timeline-ui Specification

## Purpose

在浏览器中展示剧情时间线：可缩放的纪元星图、按故事线分列的泳道视图、节点详情抽屉（含关联 3D 展厅入口），以及与时间联动的人物关系图。

## Requirements

### Requirement: 可缩放纪元星图
`story/index.html` SHALL 以深空星图形式呈现全部 320 个剧情节点，按 11 个纪元分段排布，支持鼠标滚轮/按钮缩放与拖拽平移。不同分量的节点 MUST 以亮度与大小区分，点击任意节点 MUST 打开右侧详情抽屉，展示概述、原句、出处、人物、关联 3D 展品及壁纸/视频预留位。

#### Scenario: 缩放与点击节点
- **WHEN** 访客在纪元星图上点击任意节点
- **THEN** 右侧详情抽屉打开并显示该节点的完整信息；若节点关联 3D 展品，提供直达展厅的链接

### Requirement: 叙事线并行视图
`story/index.html` SHALL 支持在同一页面切换到“叙事线视图”，将 13 条叙事线并行排列，标示多线交汇节点，并同样支持点击节点打开详情抽屉。

#### Scenario: 切换叙事线视图
- **WHEN** 访客点击顶部的“叙事线视图”按钮
- **THEN** 主画布切换为多条并行叙事线，节点按时间与所属叙事线排布

### Requirement: 时间轴联动的人物关系图与冬眠生命线
`story/relations.html` SHALL 提供底部时间轴滑块（覆盖全部节点），在“关系网络”视图中随当前时刻动态更新人物的活跃/冬眠/已故状态与有效关系连线；并提供“冬眠生命线”视图，以虚线展示人物的冬眠跃迁区间。

#### Scenario: 拖动时间轴观察冬眠状态
- **WHEN** 访客拖动底部时间轴滑块经过程心或罗辑的冬眠区间
- **THEN** 该人物在关系网络中显示冬眠态标记，点击人物可查看其冬眠区间与全部出场节点

### Requirement: 剧情页检索元信息
剧情时间线页与人物关系页 SHALL 各自提供含「三体」主题关键词的 title、description、keywords、robots、canonical、Open Graph / Twitter Card、内联 JSON-LD `WebPage` 与站点图标引用。

#### Scenario: 剧情时间线页元信息
- **WHEN** 抓取 `https://3body.nianan.site/story/index.html`
- **THEN** 页面包含描述、关键词、canonical、og:title、og:image、JSON-LD 与水滴图标

#### Scenario: 人物关系页元信息
- **WHEN** 抓取 `https://3body.nianan.site/story/relations.html`
- **THEN** 页面包含描述、关键词、canonical、og:title、og:image、JSON-LD 与水滴图标
