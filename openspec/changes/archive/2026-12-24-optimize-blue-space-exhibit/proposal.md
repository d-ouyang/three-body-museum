# Proposal

## Why

蓝色空间号（`exhibits/blue-space/`）的扁平箭形舰体、两翼散热板与六组部件完整，但外壳是硬边平涂蓝色、`N·L` 光照，缺少面板分缝、舷窗灯带与反射高光；剖视背面是空壳，solo 机位通用，背景没有烘焙星空。按 `docs/3d-exhibit-quality-playbook.md` 批次 A 第 2 项做视觉升级，使其接近万有引力号的质感，同时保留扁平箭形外形与现有剖视/拆解语义。

## What Changes

- `src/optics.mjs` 升级：反射向量驱动的 `lightField`、菲涅尔、窄高光；舰体程序化面板分缝、铆点/舷窗与散热板栅格微结构；剖切面刀口发光，背面画内衬肋条与发光导轨。
- `src/components.mjs`：增加材质角色（陶瓷/金属/发光/玻璃），为舰桥、生态循环舱、推进段、通讯阵列补充细节；避免大面积纯色蓝。
- `src/effects.mjs`：“进入四维空间”开启时增加透视/共振辉光与舱内结构高亮，档案状态同步。
- `src/framing.mjs`：每个部件 solo 专属 yaw/tilt 与 `pivot`。
- 新增 `sky.mjs` 烘焙星空板，`build.mjs` 缓存并以 `SKY_PLATE` 内联；`src/exhibit.css` 适配。
- 测试与规格增量只新增视觉品质要求，不改变既有剖视、拆解、拾取与外形比例要求。

不在本次范围内：
- 修改 `shared/`、其他展品、根目录配置或部署脚本。
- 改变扁平箭形比例、六组部件目录、剖视的 z 平面语义与拆解方向。
- 部署到线上域名。

## Capabilities

### New Capabilities
- 无（沿用 `blue-space-exhibit`，新增视觉品质要求）。

### Modified Capabilities
- `blue-space-exhibit`：新增材质光照、程序化微结构、剖面内衬、状态联动、单件机位与星空背景要求；既有行为要求不变。

## Impact

- `exhibits/blue-space/`：修改 `src/optics.mjs`、`src/components.mjs`、`src/effects.mjs`、`src/framing.mjs`、`src/exhibit.mjs`、`src/exhibit.css`；新增 `sky.mjs`；`build.mjs` 增加星空缓存；补充测试；重新生成 `index.html`。
- `openspec/specs/blue-space-exhibit/spec.md` 在归档时同步。
