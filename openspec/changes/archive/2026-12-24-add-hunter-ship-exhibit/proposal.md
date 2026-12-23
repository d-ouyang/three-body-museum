# Proposal

## Why

掩体纪元之后的银河叙事需要一件能代表 DX3906 的小型光速飞船。关一帆把停在蓝星同步轨道上的四面体小飞船命名为亨特号，并用它飞向灰星、见证死线与光墓。馆内已有星环号、青铜时代号、蓝色空间号、万有引力号等舰船，四面体金字塔造型能立刻区分开来。

共享外壳 `@three-body/shell` 已提供整体、四维剖视、结构拆解、单件查看、专属开关、标注与离线构建，本次只需实现展品适配器。

## What Changes

- 新增展品目录 `exhibits/hunter-ship/`：亨特号 3D 观测台，构建离线单文件 `index.html`。
- 6 组可点选部件：四面体舰壳、四人冬眠舱、聚变与低光速推进、曲率引擎、穿梭机对接口、监视与全景系统。
- 观察方式：整体、四维剖视、结构拆解、单件查看。
- 专属开关 **「光墓」**：飞船陷入降低光速的黑域，周围光线变暗，星光分成蓝红两极，聚变尾焰与航行灯熄灭。“减少动态效果”时画面静止。
- 不修改 `shared/`、大厅、`story/` 与其他展品；不提交、不归档。

## Capabilities

### New Capabilities

- `hunter-ship-exhibit`: 亨特号 3D 观测台的展示内容、原著与推演区分、观察方式、剖视拾取一致性、光墓开关、离线交付与多视口取景。

### Modified Capabilities

（无。）

## Impact

- 新增 `exhibits/hunter-ship/` 下的 `src/`、`test/` 与构建产物。
- 依赖仅 `three 0.180.0` 与 `@three-body/shell 1.0.0`。
- 资料来源：时间线节点 `b3b-hunter-light-tomb`、`b3b-death-lines`、`b3b-death-line-rupture`，并参考亨特号后续遥感相关段落。
