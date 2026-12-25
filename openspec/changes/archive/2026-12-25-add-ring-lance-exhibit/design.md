# Design: add-ring-lance-exhibit

## 参考与原创边界

- 参考对象：百大战舰 NO.042（Anonymous1793155488，亚洲舰队，TOP 10）的 3 张官方三视图，存放在 `docs/three-body-warship/ships/NO.042_Anonymous1793155488/`（本地参考、不随部署）。
- 本展品所有几何均为 Three.js 程序化生成：不加载官方 glb/贴图/模型文件；`index.html` 内无任何外部图片或脚本。
- 署名：页面 credit 与目录注记均写明官方出处、原作者、亚洲舰队与 TOP 10；所有部件 tag 为「同人重制」，note 均说明简化推演；视觉风格沿用官方亚洲舰队公开设定（细长轴对称、环阵 + 球核心 + 后部球罐 + 前伸长矛、镜面银灰与红白识别条）。

## 模型与布局（`src/layout.mjs`）

- 单位：全舰 x∈[-1.45, 2.05]（约 3.5），主环外径 1.196（R=.598，环宽 .105），核心球 R=.205；主轴 +x，+y 背侧，+z 朝观察者。
- 部件与拆解向量：01 环阵不动；02 核心 `[0,.52,0]`；03 前矛 `[.62,0,0]`；04 贮舱 `[-.34,0,0]`；05 推进 `[-.78,0,0]`；06 稳定翼 `[0,-.50,0]`。
- 网格预算：约 7 万顶点（环阵 3.3 万），全部烘焙为每部件 1–2 个 BufferGeometry（外壳 / 内部），顶点属性 position/normal/alloy/finish，索引绘制。

## 径向楔形剖切（`src/optics.mjs` + `src/model.mjs`）

- `cutFor(slice) = slice < 1e-4 ? 1 : cos(π·slice)`；shader 对带有 `HULL` define 的网格（环阵、核心外壳、前矛外壳、推进外壳、稳定翼）按 `longitude = p.z / |p.yz|` 执行 `discard`：`cut < 1 && longitude > cut`。
- 50% 时 cut=0 → 掀掉 +z 前半；100% 时 cut=-1 → 外壳全部打开，内部实心件保留。`pick()` 对 `cutShell` 命中做同一经度判定，忽略被删壳体前方的交点。
- HULL 背面渲染 `lining()`（34/36 分格肋条 + 冷光导轨 + 红警示线）；切口边缘按 `distanceToCut/fwidth` 生成发光刀口，随 emission 增强。
- 专用通道：0 通用金属、1 壳体、2 环节点、3 推进焰、4 白陶瓷、5 玻璃、6 识别红带、7 内部发光、8 带电导轨、9 引擎金属。
- 反射向量在片元中由视空间法线计算（`reflect(vec3(0,0,-1), normal)`），`lightField()` 提供钢蓝柔光箱、暖红地平线与移动高光；`fresnel` 叠加。

## 特效（`src/effects.mjs`）

- 充能进度阈值：`charge = smooth(.08,.55,e)` → 环节点（shader 顺序点亮 + 环行波）；`ready = smooth(.32,.72,e)` → 矛尖光团；`firing = smooth(.55,.94,e)` → 双层面光束（1.35 倍舰长前半段长度）；`idle = 1 - smooth(.42,.88,e)` → 四主喷口与两游标尾焰渐熄；三推进器内焰 shader 通道 3 同步降功率。
- 覆盖网格：6 尾焰锥、环面光环（与剖切同经度 discard）、4 个脉冲环（沿 +x 从环推到矛尖、随之放大衰减）、矛尖光团、光束外层与核心层。全部 `raycast = () => {}`、`userData.overlay = true`，不参与拾取与取景；`steady` 时全部时间项固定。
- 拆解引导：5 条虚线（除环阵外每部件一条），由静止中心指向 `part.position` 实时重算，不累积漂移。

## 取证与测试

- `test/model.test.mjs`：目录/文案、往复无漂移、拆解位移、六部件射线拾取、50% 剖切后半壳拾取与 100% 移除、隔离。
- `test/geometry.test.mjs`：比例、分段/节点计数、内部机构存在性、材质通道、全网格绕序一致性。
- `test/exhibit.test.mjs`：署名/免责声明文案、锚点在 50%/80% 剖切的显隐、特效不可拾取与拾取等价、时序阈值、减少动态效果静态、solo 机位唯一性、虚线、离线天幕与 <2 MB/无外链。
- `test/framing.test.mjs`：六视口 × 整体/剖视/拆解/全部单件取景不越界、拆解包围盒、单件放大与 pivot。

## 首页与发布

- `index.html`：新增第 38 张卡片（`data-era="special"`，pill「共创特展 · 百大战舰」）与新 tab「共创特展」；description 与 JSON-LD 更新为 38 件；其它时代标签计数由脚本自动计算。
- `sitemap.xml` 追加 `exhibits/ring-lance/index.html`（42→43 条）；`deploy.sh` 的 `exhibits` 目录自动同步，无需额外配置。
