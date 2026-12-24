# Proposal

## Why

自然选择号（`exhibits/natural-selection/`）的纺锤舰体、六组舱段与尾部推进环结构完整，但视觉品质明显落后于水滴与万有引力号：外壳是平涂色 + `N·L` 漫反射，生态居住环呈“绿色像素块”，剖视是 z 平面一刀切，拆解时外壳不动、舱段四散，没有专属机位与星空背景。按 `docs/3d-exhibit-quality-playbook.md` 批次 A 第 1 项，把它改造成与万有引力号同一渲染链的参考级展品。

## What Changes

- `src/optics.mjs` 重写为万有引力号同款渲染链：反射向量驱动的 `lightField`、菲涅尔、窄高光；舰体程序化面板分缝、hash 点亮舷窗与舰廊灯带、内衬肋条与发光导轨；**径向楔形剖切**（`longitudinal = p.z / len(p.yz)`，`cut = cos(π·slice)`）+ 发光刀口 + 剖瓣边界光。
- `src/model.mjs`：主舰体外壳拆为上下两瓣；拆解时两瓣沿法向抬起并外翻，内部舱段沿纵轴/上方抽出，主轴线出现虚线参考；六组部件目录、编号与档案文案保持不变。
- `src/components.mjs`：生态与居住环去掉大块像素绿，改为分层农田、透光穹顶与亮窗灯带；舰桥、深海加速液舱、武器系统、聚变推进段补足金属/发光材质通道与细节。
- `src/effects.mjs`：拆解轴虚线 + “前进四”推进辉光与扩散环；开关开启时外壳共振流光、尾焰增强，档案事实同步变化。
- `src/framing.mjs`：每个舱段 solo 有专属 yaw/tilt 与 `pivot`，取景改为按投影轮廓而非包围盒中点。
- 新增 `sky.mjs`（参考 `exhibits/gravity/sky.mjs`）烘焙星空板，`build.mjs` 缓存 `.cache/sky.jpg` 并以 `SKY_PLATE` 内联。
- 测试随行为变化同步更新；规格增量修改「四维剖视」「结构拆解」，新增材质光照、程序化微结构、单件机位与星空背景等要求。

不在本次范围内：
- 修改 `shared/`、其他展品、根目录配置或部署脚本。
- 改变六组部件的数量、编号、标题、来源标签与档案主旨，或“前进四”开关的名称与交互。
- 部署到线上域名。

## Capabilities

### New Capabilities
- 无（沿用 `natural-selection-exhibit`，在其上增加视觉品质要求）。

### Modified Capabilities
- `natural-selection-exhibit`：「四维剖视」由 z 平面剖切改为径向楔形掀盖；「结构拆解」由外壳不动改为上下半壳开盖 + 内件沿轴展开；新增材质光照、程序化微结构、状态联动与机位背景要求。

## Impact

- `exhibits/natural-selection/`：重写 `src/optics.mjs`；修改 `src/model.mjs`、`src/components.mjs`、`src/effects.mjs`、`src/framing.mjs`、`src/exhibit.mjs`、`src/exhibit.css`；新增 `sky.mjs`；`build.mjs` 增加星空缓存；更新 `test/*`；重新生成 `index.html`。
- `openspec/specs/natural-selection-exhibit/spec.md` 在本变更归档时同步。
