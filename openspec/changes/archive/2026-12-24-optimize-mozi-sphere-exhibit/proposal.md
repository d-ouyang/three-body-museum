# Proposal

## Why

墨子的宇宙铜球（`exhibits/mozi-sphere/`）是后 30 件中结构最丰富的展品：双层球壳、星孔、齿轮托架、滑轮架与方坑都已建模。短板在质感：铜壳缺少氧化层次与反射高光，剖视断面只是斜线 hatch，内部冷光层次弱，solo 机位通用。按 `docs/3d-exhibit-quality-playbook.md` 批次 A 第 3 项做材质与光照升级，保留平面剖视（实体机械适用）与全部既有结构。

## What Changes

- `src/optics.mjs` 升级：铜壳加入多频噪声氧化/铜绿、反射向量高光与菲涅尔；齿轮与金属件增加反射与边缘光；剖视断面改为金属浮雕式断面（保留剖面可读性，不再只是斜线）。
- `src/components.mjs`：补充材质角色（铜/氧化铜/铁/石膏/萤火冷光），为星孔、齿轮、滑轮架补充高光与发光通道。
- `src/effects.mjs`：“点燃太阳”开启时内部冷光源分层点亮、星孔透光与外壳内壁反光增强，档案光源状态同步。
- `src/framing.mjs`：六组部件 solo 专属 yaw/tilt 与 `pivot`。
- 测试与规格增量只新增视觉品质要求，不改既有结构、剖视与拆解行为。

不在本次范围内：
- 修改 `shared/`、其他展品、根目录配置或部署脚本。
- 改变六组部件目录、双层球壳结构、平面剖视语义与“点燃太阳”的交互。
- 部署到线上域名。

## Capabilities

### New Capabilities
- 无（沿用 `mozi-sphere-exhibit`，新增视觉品质要求）。

### Modified Capabilities
- `mozi-sphere-exhibit`：新增铜壳材质、内部冷光层次、断面表现、状态联动与单件机位要求；既有行为要求不变。

## Impact

- `exhibits/mozi-sphere/`：修改 `src/optics.mjs`、`src/components.mjs`、`src/effects.mjs`、`src/framing.mjs`、`src/exhibit.mjs`、`src/exhibit.css`；补充测试；重新生成 `index.html`。
- `openspec/specs/mozi-sphere-exhibit/spec.md` 在归档时同步。
