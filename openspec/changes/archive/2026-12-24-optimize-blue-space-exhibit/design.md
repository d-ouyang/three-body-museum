# Design

## Context

- 改造基准：`docs/3d-exhibit-quality-playbook.md` 第 1、5、6 节。
- 参考实现：`exhibits/gravity/src/optics.mjs`（lightField/lining/刀口）、`exhibits/droplet/src/optics.mjs`（菲涅尔与窄高光）、`exhibits/gravity/sky.mjs`（天空板）。
- 蓝色空间号是扁平箭形而非轴对称壳体，**不采用**万有引力号的径向楔形剖切；保留现有 z 平面剖视与拆解方向，避免破坏既有规格与测试。

## Goals / Non-Goals

**Goals**
- 外壳从“蓝色平涂”升级为有反射高光、分缝、舷窗/散热栅格的陶瓷-金属复合质感。
- 剖视刀口发光、背面有内衬，不再看到空背面。
- “进入四维空间”有材质级联动，档案状态同步。
- 每个 solo 部件有专属机位；背景为烘焙星空；测试与构建全绿。

**Non-Goals**
- 不改变外形比例、部件目录、剖视/拆解行为与文案主旨。
- 不抽取共享 `shared/finish.mjs`。

## 关键决策

### 1. 光照与材质
复用 lightField 思路但按蓝色空间号调色：主色为低饱和蓝灰陶瓷，配暖色舷窗与冷色边缘光；至少一处窄高光 + 菲涅尔。材质角色 ≥4：壳体、金属饰件、发光体、玻璃/散热板。

### 2. 微结构
舰体加面板分缝（沿纵轴与横向）、hash 舷窗/检修灯；散热板加栅格与边框高光；生态舱加透光与内部层次，避免纯色块。

### 3. 剖视
保留 z 平面切口，补 `blade` 发光刀口与背面 `lining()`（肋条 + 发光导轨）。拾取逻辑不变。

### 4. 四维空间开关
开启时增加透视辉光、内部结构发光增强与必要的线框/边缘提示，档案状态同步；不改动开关名称与既有行为定义。

### 5. 星空与机位
新增 `sky.mjs` 烘焙星空板并缓存内联（占位符拼接避免二次内联）；`framing.mjs` 为六组部件分别给 solo yaw/tilt 与 pivot。

## Risks / Trade-offs

- 新增天空板使产物增大 → 控制在 2 MB 内。
- 更亮的高光可能掩盖散热板栅格 → 截图时逐张核对，必要时降低高光强度。

## Migration Plan

1. 使用 `/tmp/museum-before/blue-space-*.png` 基线。
2. 改源码与测试，`npm run build` + `npm test`。
3. 截图到 `/tmp/museum-after/` 对比并记录。
4. `openspec validate optimize-blue-space-exhibit --strict`，归档并同步规格。
5. 回滚：`git checkout -- exhibits/blue-space`。

## 实施结果与截图对比

- **整体**：`/tmp/museum-before/blue-space-whole.png` → `/tmp/museum-after/blue-space-whole.png`。高饱和蓝色平涂变为低饱和蓝灰陶瓷；反射向量光场、双窄高光和菲涅尔共同产生明暗层次，侧舷暖窗与冷色检修灯分离，散热翼显示粗/细两级栅格。扁平箭形比例和两翼拆解方向未变。
- **剖视**：`/tmp/museum-before/blue-space-cut.png` → `/tmp/museum-after/blue-space-cut.png`。保留 z=0 中线剖切与拾取规则；切口增加冰蓝刀口，背面增加肋条、纵梁和发光导轨，内部加速舱、生态舱、反应堆仍可见。
- **拆解**：`/tmp/museum-before/blue-space-apart.png` → `/tmp/museum-after/blue-space-apart.png`。六组部件相对位置与行程保持原样，各组材质差异在拆解后更容易辨认，往复拆合测试无漂移。
- **四维空间**：`/tmp/museum-before/blue-space-effect.png` → `/tmp/museum-after/blue-space-effect.png`。在原线框薄层和碎片光幕上新增三道共振环，所有内部材质均有发光增强，档案状态同步为“四维碎片中”；减少动态效果时共振与碎片姿态静止。
- **补充视角**：`/tmp/museum-after/blue-space-solo.png` 展示生态舱专属机位、玻璃透射和内部梯田；`/tmp/museum-after/blue-space-mobile.png` 验证 390×844 竖屏完整入镜且档案不换行挤压。六张截图工具均未报告脚本或着色器错误。
- **工程验收**：`npm test` 为 28/28 通过（基线 23，新增 5）；`index.html` 为 858944 字节，星空 JPEG 只内联一次，无外部 http 资源。天空板缓存于展品 `.cache/sky.jpg`，源码时间戳变化时才重建。
- **遗留问题**：无已知功能或验收阻塞；程序化灯窗与栅格在极远缩放下会按 `fwidth` 抗锯齿淡出，属于预期行为。
