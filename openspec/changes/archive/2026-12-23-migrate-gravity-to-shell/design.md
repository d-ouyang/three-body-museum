# Design

## Context

- 万有引力号的外壳（`exhibit.html`、`exhibit.css`、`viewer.mjs`、`markers.mjs`、`scene.mjs`）是红岸基地外壳的前身，共享外壳 `@three-body/shell` 又是从红岸基地抽出的，所以大部分逻辑逐行相同，差异集中在少数几处（见下表）。
- 迁移目标是“访客看不出变化”：模型、取景、档案文案、开关效果、星空背景保持一致；只有共享外壳固定下来、确实无法在适配器里复现的细节允许有细微差异，并在此逐条记录。
- 约束：不修改 `shared/`、根目录与其他展品。

## Goals / Non-Goals

**Goals**
- 万有引力号只保留展品专属代码：模型（`model.mjs`、`components.mjs`、`optics.mjs`）、取景（`framing.mjs`）、星空贴图（`sky.mjs`）、适配器（`exhibit.mjs`）与专属样式（`exhibit.css`）。
- 迁移前后用同一组参数截图，目视一致。
- 现有测试继续通过，并补上共享的 `assertRoundTrip` 与 `assertFramed`。

**Non-Goals**
- 不调整模型、文案、配色或取景参数。
- 不扩展共享外壳接口。

## 差异点与处理方式

| # | 差异点 | 原实现 | 共享外壳约定 | 处理方式 |
|---|---|---|---|---|
| 1 | 专属开关状态 | `state.broadcast`、`v.broadcast`、`pose({ broadcast })` | `state.effect`、`v.effect`、`pose({ effect })` | `model.mjs` 的 `pose` 参数改名为 `effect`，内部仍写入着色器 uniform `broadcast`（着色器不改） |
| 2 | 旋转中心 | 标量 `v.pivot`，`root.position = -AXIS * pivot`，单件时为 `catalog[solo].x` | `frame()` 返回 `pivot: Vector3` | `framing.mjs` 返回 `pivot: new Vector3(solo < 0 ? 0 : catalog[solo].x, 0, 0)`；共享场景对 `Vector3` 用同样的 `move` 系数插值，效果等价 |
| 3 | 取景算法 | 按舰体剖面 + 拆解位移 + 单件球形包络计算，不返回 `pivot` | 推荐 `fitBoxes`，但只要求返回 `{ q, scale, cx, cy, pivot }` | 保留原算法（包围盒会高估圆柱的投影轮廓、改变画面），只补 `pivot` |
| 4 | 轴向参考虚线、引力波环 | `scene.mjs` 中 `gravitationalEffects(root)`，签名 `(v, solo, time)` | `effects(probe, scene) => (v, { solo, time, steady, q, camera })` | 原样移入 `src/effects.mjs`，读 `v.effect`；仍挂在 `probe.root` 上 |
| 5 | 外部标注锚点 | 每帧按视角 `facing` 求舰体表面点：x = -0.6（舰体，角度 `facing + 0.35`）与 x = 1.58（喷口，角度 `facing - 0.35`） | `exterior[].point` 为模型坐标固定点 | 所有默认视角（桌面与竖屏）里 `q` 不含绕 x 轴的旋转，`facing` 恒为 0。舰体标注取 `(-0.6, R·sin0.35, R·cos0.35)`、`side: 'left'`，默认视角下锚点与原来完全一致。喷口标注见第 6 行 |
| 6 | 外部标注引线长度 | 沿舰体法线伸出 `0.72·R·unit + clamp(0.066·height, 29, 72)` | 固定伸出 `clamp(0.045·width, 32, 80)`（竖屏 22 px），左侧向上 0.6、右侧向下 0.8，并夹在取景区域内 | 无法在适配器中复现。舰体标注接受“离锚点更近、仍在左上”。喷口标注若沿用原锚点 `(1.58, -R·sin0.35, R·cos0.35)` + `right`：竖屏时标签被右边界夹回、正好盖住锚点圆点（截图实测），桌面时文字压在舰尾端面上。改为舰尾上沿 `(1.58, R·sin1, R·cos1)` + `side: 'left'`：桌面与竖屏标签都落在舰体左上方的空白星空里，不遮挡锚点。代价是喷口标注从“右下”移到“左上” |
| 7 | 轴线正对镜头时隐藏喷口标注 | `len < 0.43` 时隐藏 | 只在越出画布时隐藏 | 接受：仅在用户把舰体转成正对镜头时出现差异 |
| 8 | 开关开启后舰体标注改名 | 硬编码“引力波共振舰体” | `labelOn` | `exterior[0].labelOn = '引力波共振舰体'` |
| 9 | 编号标注位置 | 锚点在舱段中轴位置，沿屏幕法线按编号奇偶交替伸向两侧 | 锚点由 `anchors.part(id, groups)` 给出，从 `anchors.center` 向外放射，伸出 46 px（竖屏 30 px） | 锚点仍取原来引线起点：中轴上偏移 ±0.16（奇偶决定上下，沿模型 y 轴，在默认视角下即屏幕法线方向）；舰体 01 的锚点取上半壳的内壁点并跟随上半壳的拆解位移（通过 `groups[0].children[0]` 的矩阵变换）；`center` 取原点。标签方向变为从中心放射，靠近中部的舱段仍是上下交替，两端舱段的标签偏向舰首/舰尾外侧——接受为细微差异 |
| 10 | 夜空 | `<img id="sky" src="SKY_PLATE">` + 构建时替换（只替换一次） | `text.sky` 原始 HTML + `buildExhibit({ assets })`，替换页面中**所有**出现的键 | `text.sky` 用原元素；`build.mjs` 生成/缓存 `.cache/sky.jpg` 后以 `assets.SKY_PLATE` 传入。`text` 也会被打包进脚本，若字面量 `SKY_PLATE` 出现在脚本里，1 MB 的贴图会被内联两次（实测 2.64 MB）；因此适配器用 `['SKY', 'PLATE'].join('_')` 拼出占位符，产物 1.59 MB，只含一份贴图 |
| 11 | 样式差异 | 原 `exhibit.css` 与 `shell.css` 有 6 处不同：`#sky` 铺放（`object-fit:fill`，竖屏 `cover` + `61% center`）、无 `--signal`、`.facts` 宽度、事实条目允许换行、竖屏事实条目字号/图标/间距 | `shell.css` + 展品 `exhibit.css` 追加覆盖 | `exhibit.css` 只写这些差异；因为追加在 `shell.css` 之后，凡是会压过共享样式中后续媒体查询的覆盖（`.facts` 宽度），按原层叠顺序重复写出 `max-width:1100px`、`max-width:920px`、`max-height:520px` 中的宽度 |
| 12 | 广播状态颜色 | 开启时 `<span style="color:var(--ice)">发射中</span>`，元素 id `broadcast-state` | 外壳写入 `color:var(--signal)`，元素 id `effect-state` | `exhibit.css` 中 `:root { --signal: var(--ice); }`；原 CSS 没有引用 `#broadcast-state`，改 id 不影响样式 |
| 13 | 画布无障碍标签 | HTML 初始值“…点击拆解。也可用方向键旋转、回车键拆解。”，脚本启动后立即改为“…点击或按回车拆解” | 初始值与运行时都用 `text.canvas.whole` | 取脚本运行后的值“万有引力号三维战舰，拖动旋转，点击或按回车拆解”，与访客实际听到的一致 |
| 14 | 上一/下一舱段按钮无障碍标签 | “上一舱段”“下一舱段” | 模板固定为“上一个{{partWord}}” | 接受：变为“上一个舱段”，仅影响读屏文字 |
| 15 | 档案区无障碍名称 | “战舰档案” | `text.dossier` | `dossier: '战舰档案'` |
| 16 | 环境音 | 五个持续音 + 6 个提示音，无风声 | `sound` 可选，默认值恰好相同 | 仍显式写出 `sound`，避免共享默认值将来变化影响本展品 |
| 17 | 回车默认舱段 | 2 | `enterPart` 默认 2 | 显式写 `enterPart: 2` |
| 18 | `pose` 收到 `steady` | 无 | 共享场景会传 `steady` | 模型忽略该参数，行为不变 |

## Decisions

### 1. 模块划分
- `src/exhibit.mjs`：只做装配（文案、锚点、音色），顶层不访问 DOM。
- `src/effects.mjs`：轴向虚线与引力波环。
- `src/framing.mjs`：保留原算法并返回 `pivot`。
- 测试用的 `extents(mode, solo)` 写在 `test/shell.test.mjs` 中（需要生成几何，不放进运行时模块）。
- `build.mjs`：`--sky` 参数保留（只烘焙星空贴图）。

### 2. 取景测试的几何
`assertFramed` 用包围盒的 8 个角点检查越界。圆柱的轴对齐包围盒角点会超出圆柱真实的投影轮廓，用它测试会误报。测试改为摆好对应状态（拆解/剖视/隔离）后取所有可见网格的顶点，每个顶点作为一个退化的 `Box3`，检查的是真实几何。

## Risks / Trade-offs

- [外部标注与编号标注的引线形态和原来不同] → 锚点在默认视角下与原来一致，标签所在象限一致；截图对比时逐张记录差异。
- [保留自定义取景而不是 `fitBoxes`] → 用真实几何做 `assertFramed`，保证六种视口不越界。

## Migration Plan

1. 截基线图到 `/tmp/gravity-base/`。
2. 新增适配器与特效模块，改 `model.mjs`、`framing.mjs`、`build.mjs`、`exhibit.css`，删除旧外壳文件。
3. 跑测试、构建，截图到 `/tmp/gravity-after/`，逐张目视对比，必要时调整锚点。
4. 回滚：恢复被删除的文件与旧 `build.mjs` 即可（git 中仍有）。

## 截图对比结果

基线 `/tmp/gravity-base/`，迁移后 `/tmp/gravity-after/`（另有 `phone-apart.png` 作竖屏拆解自查）。除目视外，用 `sips` 转 BMP 后在 Node 中逐像素比较（通道差 > 24 计为不同，按 40 px 网格统计）：

| 状态 | 不同像素 | 分布 |
|---|---|---|
| 整体 | 4202 | 仅外部标注两处（文字、引线、圆点） |
| 剖视 | 4047 | 仅编号标注 |
| 拆解 | 4188 | 仅编号标注 |
| 单件 | 0 | 完全一致 |
| 引力波广播 | 4387 | 仅外部标注；引力波环、舰体光带、蓝色“发射中”一致 |
| 手机竖屏 | 2931 | 仅外部标注 |

模型、取景、星空贴图、档案文案、事实条目换行、开关与工具栏在所有截图中像素一致。

## Open Questions

- 共享 `markers.mjs` 的外部标注引线长度固定、编号标注只能从单一中心放射，无法复现万有引力号原来“沿舰体法线、编号奇偶交替伸出”的版式。建议共享外壳将来允许 `exterior[].reach`（或按模型尺寸计算的伸出量）与 `anchors.direction(id)`（编号标注的伸出方向）。
- 共享外部标注在竖屏下伸出量只有 22 px，标签被右边界夹回时会盖住自己的锚点圆点（本展品已通过改锚点规避）。建议被横向夹回时把标签整体移到锚点下方/上方。
- `buildExhibit` 的 `assets` 会替换页面里所有出现的键，包括打包脚本中的 `text.sky`，导致贴图重复内联。建议只在 HTML 部分替换，或在打包时从 `text` 中去掉 `sky`。
- 共享模板把上一/下一按钮的读屏文字固定为“上一个{{partWord}}”，与原“上一舱段”略有不同；如需完全一致，可让模板支持 `text.prev/next`。
- README 要求 `about.credit` 注明“非官方同人作品”，但原创作说明没有这句；本次按“文案逐字不变”保留原文，是否补上由汇总阶段决定。
