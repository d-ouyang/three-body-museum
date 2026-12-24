# Design: optimize-hunter-ship-exhibit

## 技术决策

1. **保留 z 平面剖视，不用径向楔形**。四面体舰壳不是轴对称体，`longitudinal = p.z/len(p.yz)` 的楔形公式在其上不成立；原规格也只要求竖直剖面沿 z 推进。升级集中在材质、微结构、内衬与断面。
2. **复用参考实现**：`exhibits/natural-selection/src/optics.mjs`（舰体光场、分缝、hash 舷窗、内衬肋条）、`exhibits/blue-space/src/optics.mjs`（平面剖 + lining + 刀口）、`exhibits/gravity/src/framing.mjs`（solo 机位）、`exhibits/natural-selection/sky.mjs`（烘焙星空板）。
3. **材质表**：舰壳（低饱和金属/陶瓷）、金属饰件（喷管、对接环）、发光体（聚变尾焰、曲率场核、状态灯）、全景显示玻璃（自发光画面）。
4. **微结构**：分缝沿四面体棱边与面片布置，避免在曲面上套用圆柱分缝公式；叠加焊缝/铆接与 hash 舷窗；内衬画加强筋、管线与冷光导轨。
5. **光墓联动**：在既有变暗、星光蓝红、尾焰熄灭之上，让舰壳反射光场同步衰减、出现低光速黑域边缘辉光，全景显示系统画面切换为蓝红星点；特效不可拾取、不参与取景，减少动态效果静止。
6. **拆解**：舰壳拆成可外翻壳瓣，内部冬眠舱、推进与曲率引擎等沿轴/分层展开，加引导虚线；必须保证拆解 100% 时六组都能被射线选中、往复无漂移。
7. **背景**：新增 `sky.mjs`，`build.mjs` 缓存 `.cache/sky.jpg` 并以 `SKY_PLATE` 内联（占位符用 `['SKY','PLATE'].join('_')` 拼接）。产物 < 2MB，无外部 http 资源。

## 验收

- `npm test` 全绿（基线 17 个）；`npm run build` 成功。
- 六类截图与 `/tmp/museum-before/hunter-ship-*.png` 对比，舰壳金属感与剖视内部可读性明显提升。
- 拆解后六组全部可拾取、往复无漂移、六视口不越界。

## 实施结果与截图对比

- **构建与测试**：2026-12-24 执行 `npm run build && npm test`，23 项测试全部通过；`index.html` 为 960,298 字节，包含内联 JPEG 天空板，无外部 `http` 资源。新增测试覆盖四壳瓣复位、七种材质通道、光墓阶段顺序、六组 solo 机位、特效不进入取景、离线产物与天空板确定性。
- **整体 `/tmp/museum-after/hunter-ship-whole.png`**：相较 `/tmp/museum-before/hunter-ship-whole.png`，舰壳由暗色平涂变为低饱和金属/陶瓷反射光场，可见窄高光、菲涅尔、三角面片分缝、焊缝、铆接和稀疏 hash 舷窗；观察窗、铭牌与多层对接环保留并强化。
- **剖视 `/tmp/museum-after/hunter-ship-cut.png`**：50% z 平面剖切保持不变；后半壳可见加强筋、管线、冷光导轨和发光刀口。冬眠舱由封闭圆柱升级为开放床位，床垫、束缚带、场核约束环和空心喷管更易辨认，实心断面有材质分层。
- **拆解 `/tmp/museum-after/hunter-ship-apart.png`**：相较基线整壳平移，四片厚壁壳瓣分别绕棱边外翻约 68°，骨架留在原处，五组内件分层展开并显示虚线引导。取景使用展开后真实网格包围盒，100% 拆解射线扫描仍能选中 01–06。
- **光墓 `/tmp/museum-after/hunter-ship-effect.png`**：由单一变暗滤镜升级为反射衰减 → 黑域边缘辉光 → 全景蓝红星点 → 尾焰熄灭的四段联动；边缘更收紧，舰壳保持暗态。特效与引导线均不可拾取，也不进入取景。
- **补充截图**：`/tmp/museum-after/hunter-ship-solo.png` 展示冬眠舱独立机位与真实床位细节；`/tmp/museum-after/hunter-ship-mobile.png` 为 390×844 竖屏，模型完整可见。六类截图命令均无页面脚本或着色器错误；共享 `assertFramed` 另验证六种标准视口下整体、剖视、拆解和六组 solo 均不越界。
