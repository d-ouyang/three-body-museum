# Proposal

## Why

共享观测台外壳 `@three-body/shell` 已从红岸基地抽出并完成首件迁移，但已上线的水滴探测器（`exhibits/droplet/`）仍保留一整套独立外壳：`exhibit.html`、`exhibit.css`、`viewer.mjs`、`markers.mjs`、`scene.mjs` 与自写的 `build.mjs`，约 1300 行与共享外壳重复的代码。只要外壳再改一次（交互、无障碍、构建），水滴就要单独再改一次并逐渐走样。需要把水滴迁移到共享外壳上，只保留展品专属的模型、取景、特效、文案与夜空贴图，并且对访客而言行为与画面不变。

## What Changes

- 新增 `exhibits/droplet/src/exhibit.mjs` 展品适配器：
  - `text`：逐字取自现有 `exhibit.html` 与 `viewer.mjs` 的文案（标题、描述、图标、档案、事实条目、目录、开关文案与提示、画布标签、底部提示、观测说明），夜空为 `<img id="sky" alt="" src="SKY_PLATE" draggable="false">`。
  - `catalog`、`createProbe`（`pose` 改用共享约定的 `effect`，内部换算为原来的 `power = 1 - effect`）、`frame`（沿用水滴自己的轮廓取景，补充返回 `pivot: Vector3`）、`anchors`（随视角计算，复现原来外部标注与编号标注的锚点）、`effects`（照明虚线、力场辉光、推进尾迹，以及夜空贴图加载后的重绘）、`sound`（原音色与提示音频率）。
- 新增 `src/effects.mjs`（从原 `scene.mjs` 移出的水滴专属三维特效）与 `src/leaders.mjs`（共享外壳暂无标注排版钩子，在外壳画完标注后按水滴原算法重排引线，使标注位置不变）。
- `build.mjs` 改为 `buildExhibit({ assets: { SKY_PLATE } })`，保留程序生成星空贴图与 `.cache/sky.jpg` 缓存。
- `src/exhibit.css` 只保留水滴专属样式（夜空 `object-fit`、标题字号、事实条目宽度、强调色）。
- 删除被替代的 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`；`src/framing.mjs` 继续被适配器使用，保留。
- 测试新增 `assertRoundTrip` 与 `assertFramed`（来自 `@three-body/shell/testing.mjs`），原有测试保持通过。

不在本次范围内：
- 修改 `shared/`（共享外壳缺少的能力在适配器中先行解决，并在 design.md 的 Open Questions 中记录建议的外壳改动）。
- 万有引力号迁移、新展品、大厅。
- 水滴的模型、着色器与取景算法本身。

## Capabilities

### New Capabilities
- `droplet-exhibit`: 水滴探测器展品基于共享外壳运行，且迁移后对访客的行为与画面与迁移前一致。

### Modified Capabilities
- 无。

## Impact

- 仅 `exhibits/droplet/`：新增 `src/exhibit.mjs`、`src/effects.mjs`、`src/leaders.mjs`、`test/exhibit.test.mjs`；改写 `build.mjs`、`src/exhibit.css`；删除 `src/exhibit.html`、`src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`；重新生成 `index.html`。
- `package.json` 已加 `@three-body/shell` 依赖，无需再安装。
