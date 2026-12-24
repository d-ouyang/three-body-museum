# Design

## Context

- 改造基准：`docs/3d-exhibit-quality-playbook.md` 第 1、5、6 节；墨子铜球属于“实体机械/紧凑设备”，**保留 z 平面剖视**。
- 参考实现：`exhibits/droplet/src/optics.mjs` 的 `weathered()`（多频噪声铜绿 + 凹坑 + 高光）、`lightField()`、`lining()`；`exhibits/gravity/src/optics.mjs` 的刀口与内衬。
- 本展品已有黎明前夜空与地平线曙光背景，不强制替换为星空板；若增强背景，必须保持“观星台黎明前”的叙事。

## Goals / Non-Goals

**Goals**
- 铜壳呈现氧化铜/青铜的反射与斑驳层次，齿轮有金属高光。
- 剖视断面有金属浮雕感与结构信息，不再只是斜线。
- “点燃太阳”有内部冷光分层、星孔透光与内壁反光联动，档案状态同步。
- 六组部件 solo 有专属机位；测试与构建全绿。

**Non-Goals**
- 不改变部件目录、结构、剖视/拆解行为与文案主旨。
- 不新增大尺寸贴图（本展品保持 < 1 MB 量级更佳）。

## 关键决策

### 1. 铜壳材质
用 3~4 个频率的噪声叠加氧化/铜绿与凹坑，叠加反射向量高光与菲涅尔；保留铜的暖色基调，避免变成纯金色塑料。

### 2. 断面与内衬
z 平面剖切保留；断面用带明暗层次的金属/石膏断面（可按材质区分），切口保留发光刀口；内壁画加强筋与冷光带。

### 3. 点燃太阳
冷光源（萤火）分层点亮：内壁光带 → 星孔透光 → 内壁反光；齿轮与滑轮架被冷光照亮；档案光源状态同步。原著光源是冷光，禁止写成火焰。

### 4. 机位
六组部件分别给 solo yaw/tilt 与 pivot：铜壳、石膏内壳与星孔、冷光源、齿轮托架、滑轮架、方坑转盘。

## Risks / Trade-offs

- 噪声过强会显得“脏” → 以截图为准控制氧化强度。
- 断面过亮会盖住内部结构 → 断面亮度低于内部冷光。

## Migration Plan

1. 使用 `/tmp/museum-before/mozi-sphere-*.png` 基线。
2. 改源码与测试，`npm run build` + `npm test`。
3. 截图到 `/tmp/museum-after/` 对比并记录。
4. `openspec validate optimize-mozi-sphere-exhibit --strict`，归档并同步规格。
5. 回滚：`git checkout -- exhibits/mozi-sphere`。

## 实施结果与截图对比

- 铜壳由 `weatheredCopper()` 叠加 3.8 / 11 / 34 / 97 四个空间频率的噪声，氧化、铜绿与细凹坑共同打断反射；`lightField(reflect(...))`、窄高光和菲涅尔随视角变化。首轮截图中暗斑偏重，最终降低氧化覆盖与凹坑压暗强度，保留暖铜底材和金属高光。
- `sectionSurface()` 保留 z 平面剖视，以车削细纹表现铜/铁断面，以颗粒、孔隙和矿物层理表现石膏断面；发光刀口、铜壳内经纬加强筋及两条冷光带均在剖视截图中可见。
- `coldLightStages()` 按内壁光带（0–0.42）→ 星孔透光（0.22–0.75）→ 内壁与机构反光（0.5–1）分层点亮。星孔、光束、光锥、壳缝和齿轮/滑轮架共享冷光状态；档案事实仍由既有 `effect: true` 同步为“太阳点燃”。太阳及光锥均使用冷色，火焰只保留在方坑火盆。最终降低夹层雾、光束与光锥强度，避免叠成无层次的白色。
- 六组 solo 使用独立 yaw/tilt，pivot 均为自身包围盒中心。六种参考视口的整体/剖视/拆解/单件取景测试通过，拆合、剖切、点燃与隔离往复无漂移。
- `npm run build && npm test`：30/30 通过（基线 25 项，新增 5 项视觉与行为测试）；`index.html` 为 0.59 MB，无外部 http 资源。全部最终截图命令退出码为 0，无脚本或着色器错误。
- `/tmp/museum-after/mozi-sphere-whole.png`：相较 before 的均匀铜色，出现克制的铜绿斑驳、反射高光与齿轮金属层次；模型与标注位置保持稳定。
- `/tmp/museum-after/mozi-sphere-cut.png`：相较 before 的平涂/斜线感，金属与石膏断面分明，内壁加强筋和暗态冷光带可读，内部结构未被切面盖住。
- `/tmp/museum-after/mozi-sphere-apart.png`：六组部件拆解关系与基线一致，铜壳、石膏、光源、齿轮和木石材质区分增强，无拆合漂移。
- `/tmp/museum-after/mozi-sphere-effect.png`：壳缝冷光与机构受光同步出现，档案显示“太阳点燃”；`/tmp/museum-after/mozi-sphere-cut-effect.png` 进一步确认光带、星孔光束与内壁反光的分层。
- `/tmp/museum-after/mozi-sphere-solo.png`：内壳与星孔以专属机位居中放大；`/tmp/museum-after/mozi-sphere-mobile.png`：390×844 下模型、标注和控制区完整，无越界。
- 遗留问题：无已知阻断项。
