# Proposal: add-ring-lance-exhibit

## Why

用户希望从 Tripo《三体 · 全球 3D 战舰共创计划》百大战舰里挑一艘复杂战舰，用本馆已有的程序化 3D 展品管线重制为可旋转、可楔形剖视、可拆解、可播放特效的观测台。百强名册 NO.042（创作者 Anonymous1793155488，亚洲舰队，TOP 10）轮形环阵、球形核心与贮舱群、前伸长矛和四喷口推进舱层次最丰富，与官方公开的亚洲舰队「修长、轴对称、镜面银灰 + 红白识别条」设定吻合，适合做径向楔形剖视与六组拆解。

## What Changes

- 新增 `exhibits/ring-lance/` 展品：自包含单文件 `index.html`（< 2 MB，无外部资源，内联烘焙天幕）及 `src/`（layout / components / optics / model / framing / effects / exhibit）。
- 六组部件：01 中央环阵（256 段主环、24 组节点、48 面板、6 辐条）、02 球形核心舱（镜面核心、内衬、指挥台、聚变火炬）、03 前矛主炮组（白陶瓷分段主梁、三条带电导轨、双探针）、04 球形贮舱群（6 只镜面球罐 + 红环）、05 聚合推进舱（切面舱体、四主喷口、两游标、陶瓷背罩、内部聚变环）、06 散热稳定翼（四片后掠翼）。
- 径向楔形剖视（`cut = cos(π·slice)`）：前半球壳按经度掀开，壳体背面显示内衬肋条/冷光导轨，切口发光刀口；内部实心部件保持完整。
- 光矛充能特效：环节点逐次点亮 → 环光与脉冲环 → 矛尖光团 → 双层面光束 + 尾焰渐熄；减少动态效果下静态；覆盖网格不可拾取。
- 六组独立 solo 机位与 pivot；拆解带五条虚线引导；完整响应式与 a11y 继承自共享壳。
- 首页接入第 38 张卡片与「共创特展」时代分组，更新 description、JSON-LD ItemList（38 项）与 sitemap（43 条）。
- OpenSpec：新增 `ring-lance-exhibit` 规格并追加 `museum-hall` 入口/计数需求。

## Impact

- 新增：`exhibits/ring-lance/**`、`openspec/specs/ring-lance-exhibit/spec.md`、变更归档与 `museum-hall` 需求增量。
- 修改：`index.html`（卡片、tab、meta、JSON-LD）、`sitemap.xml`、`docs/HANDOFF.md`。
- 版权：官方三视图与原作者资产不复制进本展品，模型为程序化简化重制，页面与目录文案明确署名 NO.042 / Anonymous1793155488 / 亚洲舰队并声明非原作者资产；沿用 `docs/` 的官方素材只做本地参考，不上线。
