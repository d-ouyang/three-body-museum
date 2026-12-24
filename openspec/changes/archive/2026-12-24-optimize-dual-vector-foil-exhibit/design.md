# Design: optimize-dual-vector-foil-exhibit

## 技术决策

1. **保留 z 平面剖视与全部既有行为**。原规格明确剖面沿 z 推进、50% 穿纸条与太空艇中线、纸条始终完整、剖面前方不可拾取，本次只提升表现层。
2. **复用参考实现**：`exhibits/blue-space/src/optics.mjs`（平面剖 + lining + 分缝/hash 舷窗）、`exhibits/mozi-sphere/src/optics.mjs`（断面材质分层、发光刀口）、`exhibits/droplet/src/optics.mjs`（光场与窄高光）、`exhibits/gravity/src/framing.mjs`（solo 机位）。
3. **材质分工**：太空艇金属（反射光场 + 分缝 + hash 舷窗）；封装力场（薄壳干涉色 + 菲涅尔 + 能量流纹，半透明）；力场触角（分层半透明 + 流动纹理）；二向箔（纯白自发光，符合「自身发白光」，不加彩色）；二维跌落面（平面彩绘，颜色取自艇身材质）。
4. **动效联动**：在既有黯淡、粒子、逐层下沉、溅痕扩大之上，增加下沉处的发光水平切线、已二维化部分的平面化着色、力场与纸条亮度随进度衰减；沉入平面以下仍不可拾取，特效不可拾取、不参与取景。
5. **拆解**：保留「纸条移出力场、力场/触角/太空艇向上、平面向下沉」与上方部件包围盒两两不重叠，新增引导虚线，不改变位移向量。
6. **背景**：新增 `sky.mjs` 烘焙深空天幕，`build.mjs` 缓存 `.cache/sky.jpg` 并以 `SKY_PLATE` 内联（占位符用 `['SKY','PLATE'].join('_')` 拼接）。产物 < 2MB，无外部 http 资源。

## 验收

- `npm test` 全绿（基线 22 个）；`npm run build` 成功。
- 六类截图与 `/tmp/museum-before/dual-vector-foil-*.png` 对比，太空艇金属感与力场层次明显提升。
- 纸条比例不变、拆解包围盒不重叠、往复无漂移、六视口不越界。

## 实施结果与截图对比

- 构建与测试：`npm run build && npm test` 通过，28/28 测试成功；`index.html` 为 1,065,268 字节，小于 2 MB。新增材质、几何密度、联动衰减、拆解虚线、专属机位与天空板交付测试。
- 模型：太空艇由 22,375 个顶点组成，艇体 lathe 为 96 段；补充双座椅、安全带、操纵台、舱门框、甲板肋与三组嵌套喷口。力场膜为 96×64 分段，内外双层；触角为内核加独立流动薄膜。
- 材质与动效：反射向量光场、菲涅尔与 145/620 次幂窄高光共同驱动金属表面；面板分缝、hash 舷窗和检修灯使用不同频率。切线随下沉移动，交界带转为平面化艇身配色，力场、触角与纸条按实际深度衰减；六道切片、1,500 个分层粒子与扩大溅痕形成先后层次。
- 整体 `/tmp/museum-after/dual-vector-foil-whole.png`：相较 `/tmp/museum-before/dual-vector-foil-whole.png`，十二棱平涂艇身变为连续银灰反射，舷窗、分缝与舱门结构可读；CSS 点星背景换成内联烘焙深空天幕。
- 剖视 `/tmp/museum-after/dual-vector-foil-cut.png`：保留 z=0 中线剖视与完整纸条，艇壳内衬肋条、分材质断面、座椅和操纵台较基线更清晰，发光刀口保留。
- 拆解 `/tmp/museum-after/dual-vector-foil-apart.png`：新增五组引导虚线；喷口加长后仅同向增加太空艇右向间距，上方部件包围盒两两不重叠，位移方向未改变。
- 降维打击 `/tmp/museum-after/dual-vector-foil-effect.png`：原先高饱和 RGB 彩虹溅痕改为银灰、救援橙、仪表青和枪金属色，新增水平切线与多层切片，纸条和力场随下沉明显黯淡。
- 补充验收：`/tmp/museum-after/dual-vector-foil-solo.png` 展示专属太空艇机位与近景细节；`/tmp/museum-after/dual-vector-foil-portrait.png` 为 390×844 竖屏，模型完整且不与档案、底部控件重叠。六张截图均无脚本或着色器错误。
