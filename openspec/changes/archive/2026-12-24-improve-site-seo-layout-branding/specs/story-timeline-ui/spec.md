# Delta: story-timeline-ui

## ADDED Requirements

### Requirement: 剧情页检索元信息
剧情时间线页与人物关系页 SHALL 各自提供含「三体」主题关键词的 title、description、keywords、robots、canonical、Open Graph / Twitter Card、内联 JSON-LD `WebPage` 与站点图标引用。

#### Scenario: 剧情时间线页元信息
- **WHEN** 抓取 `https://3body.nianan.site/story/index.html`
- **THEN** 页面包含描述、关键词、canonical、og:title、og:image、JSON-LD 与水滴图标

#### Scenario: 人物关系页元信息
- **WHEN** 抓取 `https://3body.nianan.site/story/relations.html`
- **THEN** 页面包含描述、关键词、canonical、og:title、og:image、JSON-LD 与水滴图标
