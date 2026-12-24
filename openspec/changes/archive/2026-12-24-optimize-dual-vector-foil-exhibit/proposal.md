# Proposal: optimize-dual-vector-foil-exhibit

## Why

双矢量箔的着色器已有 201 行、hash 点阵与 melt/sink 状态，是全项目最接近「动效改变结构」的展品；但监视太空艇仍是固定视线反射 + 平涂，力场与触角缺层次，导致它看起来不如结构更简单的墨子铜球。它处于品质卡 10~12 分档，补材质与微结构即可进参考级。

## What Changes

- 太空艇升级为反射向量光场 + 菲涅尔 + 窄高光，并补面板分缝、hash 舷窗与舱内设备细节。
- 封装力场与力场触角改为分层半透明 + 干涉色 + 能量流纹；二向箔保持原著的纯白自发光，不引入夸张色彩。
- 强化「降维打击」的材质与结构联动：发光水平切线、二维化部分转平面彩绘、亮度随进度衰减、溅痕取自艇身配色。
- 五组部件 solo 专属机位、拆解引导线、烘焙深空天幕。
- **不改变** z 平面剖视、8.5:5.2 纸条比例、五组部件目录、拆解位移方向与包围盒不重叠约束、原著/推演标注。

## Impact

- Affected specs: `dual-vector-foil-exhibit`（新增视觉品质要求）
- Affected code: `exhibits/dual-vector-foil/`（src、test、build.mjs、新增 sky.mjs、产物 index.html）
