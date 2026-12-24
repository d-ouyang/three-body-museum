# Design

## Context

- 改造基准：`docs/3d-exhibit-quality-playbook.md` 第 1、5、6 节。
- 直接参考实现：`exhibits/gravity/src/`（hullHalf 解析法线、`optics.mjs` 的 lightField/lining/径向剖切、`model.mjs` 的上下半壳、`framing.mjs` 的 solo 机位、`sky.mjs` 天空板、`effects.mjs` 的轴虚线与扩散环）。
- 约束：不修改 `shared/`、其他展品与根目录文件；`natural-selection-exhibit` 未列出的既有要求（纺锤比例、舱内位置、拾取一致、拆合不漂移、六视口取景、文案与原著/推演标注）继续成立。

## Goals / Non-Goals

**Goals**
- 首屏观感接近万有引力号：白/浅蓝陶瓷舰体有反射高光、分缝、舷窗灯带，背景为烘焙星空。
- 剖视是“掀开外壳看内脏”，内件不被切；拆解有“开盖”叙事与虚线轴。
- 生态居住环不再是绿色像素块，内部有层次与透光。
- “前进四”有材质级联动（尾焰、共振流光、档案状态）。
- 全部测试通过、构建无外部资源、四态截图与基线对比记录。

**Non-Goals**
- 不重写几何拓扑（保留纺锤轮廓与推进环比例）。
- 不改部件目录、档案文案与开关名称。
- 不抽取共享 `shared/finish.mjs`（属另一批次）。

## 关键决策

### 1. 剖切：z 平面 → 径向楔形
采用 `gravity/src/optics.mjs:107-120` 的公式。舰体是轴对称壳体，楔形掀盖能露出完整内件，比一刀切更符合“容器”语义。拾取端沿用 `gravity/src/model.mjs:126-137` 的 CPU 端同条件判定，保证点击只命中可见几何。

### 2. 拆解：外壳上下两瓣 + 内件轴排
保留六组部件。01 外壳由两个半壳组成，拆解时沿 ±y 抬起并绕 x 外翻；02–06 仍按各自 travel 方向抽出，但统一沿纵轴展开、轴线加虚线。往复拆合用同一插值函数，无累积漂移。

### 3. 材质与微结构
- 外壳：`lightField(r)` + 菲涅尔 + 窄高光；面板分缝（轴向 18 段 × 周向 24 段量级）、首尾饰带、hash 舷窗与舰廊灯带。
- 内衬：背面 `lining()` 画环肋、纵梁与发光导轨，避免剖视看到“空背面”。
- 生态环：分层农田色块改为多频噪声绿地 + 透光穹顶 + 暖色窗点，禁止大面积纯色绿。

### 4. 星空与构建
复制 `gravity/sky.mjs` 的做法生成 3072×1920 JPEG 天空板，可调整星带方向/色调；`build.mjs` 缓存 `.cache/sky.jpg`，以 `assets.SKY_PLATE` 内联。适配器中占位符用 `['SKY','PLATE'].join('_')` 拼接，避免贴图在脚本里被二次内联。

### 5. 机位与标注
`framing.mjs` 给每个 solo 舱段独立 yaw/tilt 与 `pivot`；外部标注锚点贴舰体轮廓；编号标注避开重叠（参考 `droplet/src/leaders.mjs` 的 35px 避让，如需要可在 `exhibit.mjs` 自定义）。

## Risks / Trade-offs

- 剖切与拆解行为变化会使既有规格与测试失效 → 在本变更中同步修改规格与测试，归档时更新 `openspec/specs/natural-selection-exhibit/spec.md`。
- 新增天空板使产物约增加 1 MB → 仍须 < 2 MB 且无外部请求。
- 保留六组部件意味着外壳两瓣仍算 01 一个部件 → 目录与档案不变，拾取两瓣都返回 01。

## Migration Plan

1. 截取基线到 `/tmp/museum-before/natural-selection-*.png`（已备好）。
2. 按上述决策改源码与测试，`npm run build` + `npm test`。
3. 截图到 `/tmp/museum-after/`，与基线逐张对比并记录。
4. `openspec validate optimize-natural-selection-exhibit --strict`，归档并同步规格。
5. 回滚：`git checkout -- exhibits/natural-selection` 即可恢复。

## 实施结果与截图对比

- 构建与测试：`npm run build` 成功，`index.html` 为 1,659,217 字节（约 1.58 MiB）；30 项测试全部通过。星空 JPEG 只内联一次，外部 `src/href` 数量为 0。
- 整体：`/tmp/museum-after/natural-selection-whole.png` 相比 `/tmp/museum-before/natural-selection-whole.png`，平涂灰蓝外壳变为有视角高光的冷白陶瓷合金，出现双尺度分缝与 hash 舷窗；CSS 星点换成 3072×1920 烘焙星云与行星边缘。
- 剖视：`natural-selection-cut.png` 由 z 平面一刀切变为径向楔形掀盖，显示发光刀口、环肋内衬和完整舱段；液舱观察开口内可直接读出浸没舱阵列，生态环不再是大面积像素绿。
- 拆解：`natural-selection-apart.png` 中 01 上下瓣分别抬起 0.68、绕 x 外翻 0.42 rad；02–04 上抽 1.28，05 下落 1.15，06 沿轴后退 0.75，中轴虚线贯穿；六组轮廓互不遮挡。
- 动效：`natural-selection-effect.png` 同时显示全功率尾焰、六级扩散环和舰体共振流光，档案推进状态同步为“前进四”。
- 单件与移动：`natural-selection-solo.png` 展示生态环的金属背板、三层农田、透光端穹顶、暖色灯带；`natural-selection-mobile.png`（390×844）中舰体完整斜置。六视口及六单件取景断言均通过。
- 未发现遗留功能问题；未修改共享代码、其他展品或部署配置，未执行部署与 git 提交。
