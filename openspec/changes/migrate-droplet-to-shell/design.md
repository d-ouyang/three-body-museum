# Design

## Context

- 共享外壳 `shared/` 是从红岸基地抽出的：页面模板 `page.html`、样式 `shell.css`、交互 `viewer.mjs`、场景 `scene.mjs`、标注 `markers.mjs`、取景 `framing.mjs`、构建 `build.mjs`。红岸基地已迁移完成，是参考实现。
- 水滴比红岸基地更早写成，外壳细节有不少不同：专属开关默认开启且字段叫 `power`；两条事实条目随开关切换并带 HTML 结构；页面用到共享模板没有的图标；夜空是程序生成的 JPEG，同时被着色器用作镜面环境贴图；取景按旋转体轮廓计算，旋转中心是轴向标量；标注按轴线法向布置。
- 本次只能修改 `exhibits/droplet/` 与本变更目录，`shared/` 冻结（有其他任务并行）。

## Goals / Non-Goals

**Goals**
- 水滴只通过适配器接入共享外壳，删除自带的页面、交互、场景、标注实现。
- 访客看到的画面与行为不变；无法完全复现之处列清楚并给出外壳改动建议。

**Non-Goals**
- 不修改 `shared/`、模型、着色器与取景算法。
- 不顺带修正原有文案（例如版权说明里没有“非官方同人作品”字样，按“逐字保留”不改）。

## Decisions

### 1. 适配器结构
`src/exhibit.mjs` 默认导出 `{ text, catalog, createProbe, frame, anchors, effects, sound }`，模型、零件、着色器仍在 `model.mjs`、`components.mjs`、`optics.mjs`，取景仍在 `framing.mjs`。顶层只构造文案与 `Vector3` 常量，所有 DOM 访问放在 `createProbe`、`effects` 的更新函数或 `frame` 的浏览器分支里（并先判断 `typeof document`），保证构建时在 Node 中导入不报错。

### 2. 差异点与处理方式

| # | 差异点 | 水滴原实现 | 共享外壳 | 处理 |
|---|---|---|---|---|
| 1 | 开关语义与默认值 | `power` 默认 1（力场开启），开关初始 `aria-checked="true"` | `effect` 默认 0，开关初始 `aria-checked="false"` | 定义 `effect` =“力场中断”，`power = 1 - effect`。`tipOff`=“关闭力场，观察失效的水滴”，`tipOn`=“恢复力场与镜面”，`notifyOn`=“力场中断，外壳变回普通金属。”，`notifyOff`=“力场恢复，镜面重新闭合。”。开关的 `aria-checked` 由适配器在运行时取反（首帧设为 `true`，之后在外壳的点击处理之后监听点击并取反），使开关外观与读屏语义仍为“力场开启” |
| 2 | 随开关变化的事实条目 | `#temperature`：`0 <span>K</span>` ↔ `<span>未知</span>`；`#reflectance`：`<span>≈</span>100<span>%</span>` ↔ `<span>下降</span>` | 只支持一条 `effect: true` 的纯文字状态条目 | 三条事实都按静态条目渲染（“0 K”“≈100 %”），适配器在首帧与每次点击后按原 HTML 改写第 2、3 条的 `<dd>` |
| 3 | 图标 | 事实条目用 `i-temp`、`i-gleam`，开关用 `i-force` | 模板只有 `length/clock/wave/pin`，开关固定 `i-wave` | 在 `text.sky` 的夜空 `<img>` 之后追加一个 `.symbols` SVG，定义这三个符号（路径逐字取自原页面）；事实条目直接写 `icon: 'temp' / 'gleam'`；开关图标在首帧改为 `#i-force` |
| 4 | 夜空与环境贴图 | `createScene(canvas, sky)` 用 `<img id="sky">` 建 `Texture` 传给 `createProbe(env)`，各向异性取 `min(4, 最大值)`，图片加载后重绘 | `createProbe()` 无参数；`effects` 才拿到场景 | `createProbe()` 在浏览器中懒获取 `document.getElementById('sky')` 建 `Texture`（Node 中传 `null`）；各向异性直接设 4（Three.js 会再按硬件上限截断，结果相同）；图片未加载完时在 `load` 后置 `needsUpdate` 并触发一次重绘（见 #6） |
| 5 | 旋转中心 | `v.pivot` 为 X 轴上的标量，`root.position = -X·pivot` | `pivot: Vector3`，同样按 `move` 系数插值 | `frame` 包装原取景，返回 `pivot = (solo < 0 ? 0 : catalog[solo].x, 0, 0)`，数学上等价 |
| 6 | 持续重绘条件 | 力场开启、非整体视图、且单件为 1/2/3/5 号或未隔离时持续 `requestAnimationFrame`（脉动、电弧、尾迹） | 仅 `state.effect` 为真时持续重绘 | `effects` 更新函数在满足原条件且未减少动态效果时，用微任务派发一次 `visibilitychange`（外壳监听它来调用 `request()`），把下一帧排上。视图模式取自 `frame` 最近一次调用的参数。力场关闭时外壳也会持续重绘，只多耗电，不影响画面 |
| 7 | 专属特效 | `scene.mjs` 内的 `illumination()`：拆解虚线、力场发生器辉光、推进单元尾迹环，读 `v.power` | `effects(probe, scene)` 返回 `(v, { solo, time, steady, q, camera })` | 原样移到 `effects`，`v.power` 换成 `1 - v.effect` |
| 8 | 可视区域（横屏） | `left = max(档案左 + 信息宽 + edge, 0.255w)`，信息宽在整体视图为事实条目宽度、其余为档案宽度 | `left = max(档案左 + max(事实宽, 240) + edge, 0.27w)`；1440×900 下整体视图左边界右移约 22px、剖视/拆解约 8px，水滴会变小、右移 | `frame` 在浏览器横屏时按原公式从 DOM 重新计算 `area.left`（其余边界相同）。以外壳传入的 `area` 对象为缓存键，只在外壳重新布局时读一次 DOM，与原来的计算时机一致；Node 测试中不做修正 |
| 9 | 外部标注 | 锚点随视角：`x=-0.975 / 1.35`，绕轴角 `facing ± 0.46 / 0.15`；正对轴线（`len < 0.43`）时隐藏“尾部尖端”；文字沿屏幕轴线法向偏移 `0.6r·unit + clamp(0.066h, 29, 72)` | 锚点为固定 `point`，文字按 `side` 斜向偏移固定 `reach`（横屏 `clamp(0.045w, 32, 80)`，竖屏 22） | `exterior[].point` 是可变 `Vector3`，适配器在 `effects` 更新函数里每帧按原公式重算；需要隐藏时把锚点移到屏幕外，外壳判定越界而隐藏。`labelOn`=“普通金属表面”。仅靠锚点时，外壳的固定引线会让“全反射镜面”压在镜面上，因此再加 #19 的引线重排 |
| 10 | 编号标注 | 锚点 = 部件轴向位置 ± 屏幕法向 × `start`（奇偶交替两侧）；文字沿同一法向，偏移随部件尺寸（剖视时落在轮廓外） | 文字从 `center` 向锚点方向放射，固定 `reach`（46 / 30），剖视时编号压在模型上 | `anchors.part(id, groups)` 用 `groups[0].parent.quaternion` 按原公式计算锚点；`center` 每帧设为轴线上可见部件的中点。文字位置由 #19 重排 |
| 19 | 引线排版 | 自带 `markers.mjs` | 外壳 `markers.mjs` 没有排版钩子 | 新增 `src/leaders.mjs`：`effects` 更新函数用微任务在外壳同一帧画完标注之后，按水滴原算法重排外壳生成的标注按钮与引线（位置、隐藏、避让与高亮），所需的视图模式、可视区域、竖屏标志取自 `frame` 最近一次调用，选中与悬停取自 `pose`。外壳仍负责创建标注、点击与悬停事件、文字切换与整体显隐 |
| 11 | 自动旋转角速度 | 0.26 rad/s | 0.24 rad/s | 外壳常量，适配器无法修改；接受，见 Open Questions |
| 12 | 开关提示音 | 力场开启 `chime[3]`（554.37 Hz），关闭 `chime[0]`（330 Hz） | `effect` 开 `chime[5]`、关 `chime[0]` | 保留原 6 个频率（视图切换、选部件的音高不变）；开关提示音变为：关闭力场 739.99 Hz、开启力场 330 Hz。仅在访客主动开启环境音后可闻；见 Open Questions |
| 13 | 提示消息停留 | 2.7 s | 2.8 s | 接受 |
| 14 | 画布初始标签 | HTML 里写“三维水滴，拖动旋转，点击拆解。也可用方向键旋转、回车键拆解。”，脚本启动后立即改为“三维水滴，拖动旋转，点击或按回车拆解” | 两处都用 `text.canvas.whole` | 取脚本运行时的文案（访客实际得到的），两处一致 |
| 15 | 上一/下一部件按钮 | `aria-label="上一部件"` / `"下一部件"` | 模板为“上一个{{partWord}}” | 仅读屏文案差一个“个”字，接受，见 Open Questions |
| 16 | 样式 | 自带完整样式表 | `shell.css` | 逐行比对后，`src/exhibit.css` 只保留差异：`#sky` 横屏 `object-fit:fill`、竖屏 `cover` + `61% center`；`h1` 字号 `clamp(72px,min(6.2vw,11.5vh),120px)`、字距 `.14em`；`.facts` 宽度与竖屏下的字号、图标；并在其后重申外壳各断点中被基础覆盖规则压住的 `h1` 字号与 `.facts` 宽度；强调色 `--signal` 设为水滴的冰蓝 |
| 17 | 构建 | 自写 esbuild 流程，`--sky` 只生成贴图 | `buildExhibit({ assets })` | 保留 `sky.mjs` 生成与 `.cache/sky.jpg` 按修改时间缓存、保留 `--sky`；其余交给 `buildExhibit({ assets: { SKY_PLATE: 'data:image/jpeg;base64,…' } })` |
| 18 | 状态缓存 | — | 适配器拿不到外壳的视图模式与可视区域 | `frame` 每次被调用时记下 `mode`、修正后的 `area`、`tall`；`pose` 记下 `selected`、`hover`；`effects` 更新函数记下 `v.spread`，供 `anchors.part` 与引线重排使用（外壳在同一帧先调 `frame`、`pose`、`effects`，后画标注） |

### 3. 测试
- 保留 `test/probe.test.mjs`、`test/framing.test.mjs`（直接测模型与取景，接口未变）。
- 新增 `test/exhibit.test.mjs`：
  - `assertRoundTrip(exhibit.createProbe)`；
  - `assertFramed(exhibit.frame, extents, …)`：水滴按轮廓取景而非包围盒，整体包围盒的角点本就超出轮廓，因此 `extents` 返回模型表面顶点采样（退化为点的 `Box3`），检查整体、剖视、拆解与单件状态；
  - 文案、开关语义（`effect=1` 时外壳变暗金属：`power` uniform 为 0）与 `frame` 返回 `pivot` 的检查。

## Risks / Trade-offs

- [适配器在运行时改写外壳生成的 DOM（开关 `aria-checked`、图标、两条事实）] → 只改共享模板中稳定的选择器（`#field`、`.facts dd`），集中在一个函数里，外壳补齐能力后可整体删除。
- [借 `visibilitychange` 请求重绘依赖外壳内部实现] → 只用于两处（贴图加载、持续动画），失败时退化为“动画暂停直到下一次交互”，不会出错。
- [`frame` 在浏览器中读取 DOM] → 仅限横屏整体视图，Node 中不执行；外壳若改变布局公式，这里需要同步。
- [引线重排依赖外壳标注的 DOM 顺序（先外部标注、后编号；`#tethers` 与 `#markers` 一一对应）] → 逻辑集中在 `leaders.mjs`，外壳提供排版钩子后整份删除；外壳若改变 DOM 顺序，截图对比会立即暴露。
- [外壳每帧都会因持续重绘而重画标注，适配器随后再重排一次] → 每帧只改 8 个元素，开销可忽略。

## Migration Plan

1. 迁移前用 `shared/shoot.mjs` 截取 6 张基线到 `/tmp/droplet-base/`。
2. 新增适配器与测试，改写 `build.mjs`、`exhibit.css`，删除旧外壳文件。
3. `npm test`、`npm run build`，再截 6 张到 `/tmp/droplet-after/` 逐张目视对比，不一致则修正适配器。
4. 回退：旧文件仍在 git 中，`git checkout -- exhibits/droplet` 即可恢复。

## Open Questions

建议在汇总阶段给共享外壳增加以下能力（本次未改 `shared/`，均已在适配器内临时解决或接受差异）：

1. **开关默认开启**：`text.effect.initial: true`（或 `inverted`），外壳据此设置初始 `aria-checked` 与 `state.effect`；水滴即可去掉 `aria-checked` 取反的运行时补丁。
2. **多条、带 HTML 的状态事实**：允许事实条目提供 `valueOn` / `valueOff`（受信 HTML 或 `{ value, unit, prefix }`），外壳切换时统一改写。
3. **自定义图标**：`text.symbols`（额外 `<symbol>` 原始 HTML）与 `text.effect.icon`；水滴即可不借用 `text.sky` 注入符号，也不用在运行时改开关图标。
4. **特效请求重绘**：`effects` 的更新函数返回 `true` 时外壳继续下一帧（或给 `effects` 传入 `request`）；并把 `mode` 传给 `effects`。可去掉 `visibilitychange` 借道。
5. **标注布局钩子**：例如 `anchors.layout(context)` 返回每个标注的 `{ anchor: [x, y], label: [x, y], hidden }`，或至少 `anchors.exterior[].reach`、`anchors.direction(id, q)`、`anchors.reach(id)`；有了它们水滴即可删除 `leaders.mjs` 及其对外壳 DOM 顺序的依赖。
6. **可视区域公式**：`infoWidth` 的 240px 下限与 `0.27w` 左边界改为可配置（或由 CSS 自定义属性提供），水滴即可去掉 `frame` 中读取 DOM 的修正。
7. **自动旋转角速度**、**开关提示音序号**（`sound.effectChime: [off, on]`）、**提示消息停留时间**可配置。
8. 模板中“上一个{{partWord}}”可改为可配置的 `text.prev` / `text.next`。
