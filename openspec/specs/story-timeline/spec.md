# story-timeline Specification

## Purpose

TBD - created by archiving change add-story-timeline-data. Update Purpose after archive.

## Requirements

### Requirement: 剧情节点数据
系统 SHALL 在 `story/data/timeline.json` 中提供按时间先后排序的剧情节点。每个节点 MUST 包含唯一 id、纪元、时间标签、标题、自写概述（40–260 字）、剧情分量（1–3）、呈现形态（`3d`、`wallpaper` 或 `both`）、至少一条叙事线，以及原文出处（书、章节、行号范围）。

#### Scenario: 节点按时间排序
- **WHEN** 运行 `npm run build -w story`
- **THEN** 生成的节点先按纪元、再按纪元内年、月、日、时刻排序，同一时刻按 `seq` 与原文行号排序

#### Scenario: 威慑最后十分钟精确到秒
- **WHEN** 节点发生在威慑纪元62年11月28日16:17:34
- **THEN** 节点的 `time` 记录年、月、日与 `clock`，排序位于同日16:00的节点之后

### Requirement: 原文引用受限
每个节点 MUST 至多包含 2 条关键原句，每条不超过 60 字，并记录其在本地全集中的行号；行号 MUST 落在该节点的出处行号范围内。仓库中 MUST NOT 存放超出上述限制的原文段落。

#### Scenario: 原句逐字核对
- **WHEN** 设置环境变量 `SANTI_SOURCE` 指向本地全集并运行测试
- **THEN** 每条原句都能在其标注行的原文中逐字找到，否则测试失败并指出节点与原句

### Requirement: 人物与关系数据
系统 SHALL 在 `story/data/characters.json` 中提供节点引用的全部人物，包括姓名、别名、所属阵营与冬眠区间；并在 `story/data/relations.json` 中提供人物关系，每条关系 MUST 包含双方、类型、说明，且可以用节点 id 标注起止时刻。

#### Scenario: 引用一致
- **WHEN** 节点或关系引用了人物 id 或节点 id
- **THEN** 该 id 必须在人物表或节点表中存在，否则校验失败

### Requirement: 关联衍生内容
节点 SHALL 可以通过 `exhibits` 关联现有 3D 展品目录名，通过 `candidates` 列出未来适合 3D 建模的物品，并为壁纸与视频预留 `media` 字段。

#### Scenario: 关联现有展品
- **WHEN** 节点 `exhibits` 包含某个名称
- **THEN** 该名称必须对应 `exhibits/` 下已存在的展品目录
