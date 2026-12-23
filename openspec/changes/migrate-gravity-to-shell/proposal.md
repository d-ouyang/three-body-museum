# Proposal

## Why

万有引力号（`exhibits/gravity/`）是最早上线的展品，红岸基地就是从它复制改造的。共享观测台外壳 `@three-body/shell` 抽出后，红岸基地已经迁移，万有引力号仍然保留自己的一整套外壳：`exhibit.html`、`exhibit.css`、`viewer.mjs`、`markers.mjs`、`scene.mjs`，以及自行拼装页面的 `build.mjs`。两套外壳并存意味着外壳的任何修正都要改两遍，万有引力号会逐渐和其他展品走样。现在把它迁到共享外壳上，只保留展品专属的模型、取景、标注锚点、特效、音色和样式。

## What Changes

- 新增展品适配器 `exhibits/gravity/src/exhibit.mjs`：
  - `text`：页面与运行时文案，逐字取自原 `exhibit.html` 与 `viewer.mjs`；`partWord` 为“舱段”；夜空沿用 `<img id="sky" src="SKY_PLATE">` 星空贴图。
  - `catalog`、`createProbe`：沿用原模型；`pose` 的专属开关参数由 `broadcast` 改为共享约定的 `effect`。
  - `frame`：保留原基于舰体剖面的取景算法，并返回旋转中心 `pivot: Vector3`。
  - `anchors`：在模型坐标中给出外部标注“白色圆柱舰体”“三联聚变喷口”与 6 个编号标注的锚点。
  - `effects`：原 `scene.mjs` 中的拆解轴向参考虚线与引力波环。
  - `sound`：原环境音音色与提示音。
- `build.mjs` 改为调用共享的 `buildExhibit`，星空贴图仍由 `sky.mjs` 生成并缓存在 `.cache/sky.jpg`，以 `SKY_PLATE` 资源占位符内联。
- `src/exhibit.css` 只保留万有引力号专属样式（星空贴图铺放方式、事实条目尺寸、蓝色状态强调色）。
- 删除被共享外壳替代的 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`。
- 测试补充 `assertRoundTrip` 与 `assertFramed`。

不在本次范围内：
- 修改共享外壳 `shared/`、根目录文件或其他展品。
- 改变万有引力号的模型、文案或视觉风格。

## Capabilities

### New Capabilities
- `gravity-exhibit`: 万有引力号观测台对访客可见的行为——离线交付、六组舱段、整体/剖视/拆解/单件查看、引力波广播开关、标注、星空背景与音效；本次以“迁移到共享外壳后行为不变”的可验证要求记录。

### Modified Capabilities
- 无（共享外壳 `exhibit-shell` 的要求不变）。

## Impact

- `exhibits/gravity/`：新增 `src/exhibit.mjs`；改写 `build.mjs`、`src/exhibit.css`、`src/model.mjs`（`pose` 参数改名）、`src/framing.mjs`（返回 `pivot`）、测试；删除 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`；重新生成 `index.html`。
- 依赖：`exhibits/gravity/package.json` 已声明 `@three-body/shell`，无需新增安装。
