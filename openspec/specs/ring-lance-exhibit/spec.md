# ring-lance-exhibit Specification

## Purpose

TBD - created by archiving change add-ring-lance-exhibit. Update Purpose after archive.

## Requirements

### Requirement: 参考来源、署名与非官方声明
站点 SHALL 提供 `exhibits/ring-lance/index.html` 作为《三体 · 全球 3D 战舰共创计划》百大战舰 NO.042（创作者 Anonymous1793155488，亚洲舰队，TOP 10）三视图的程序化简化重制展品。页面 MUST 在正文与 `about.credit` 中写明参考编号、创作者、所属舰队、TOP 10 档位，并声明：非原作者资产、为简化重制与同人推演、非官方同人作品、与三体宇宙/Tripo 无关联、仅非商业展示。六组部件的 tag MUST 为「同人重制」，各 note MUST 说明为简化推演与官方未说明之处。页面 MUST 自包含（内联样式与脚本、无外部脚本/样式/图片资源），单 HTML MUST 小于 2 MB。

#### Scenario: 打开展品页
- **WHEN** 访客打开 `exhibits/ring-lance/index.html`
- **THEN** 页面标题含「环矛级重巡」、头部显示「亚洲舰队 · 百大战舰 NO.042」、事实条含 亚洲舰队 / TOP 10 / NO.042 / 充能状态

#### Scenario: 来源与免责声明
- **WHEN** 阅读页面说明（关于）与部件目录
- **THEN** 可见 NO.042、Anonymous1793155488、亚洲舰队、同人推演、非官方同人作品、非原作者资产等声明，且没有任何 `(src|href)="https?://"` 外部资源

#### Scenario: 离线交付
- **WHEN** 检查构建产物 `index.html`
- **THEN** 文件小于 2 MB，仅内联一张 `data:image/jpeg;base64` 天幕图片，且不存在未替换的 `SKY_PLATE` 占位符

### Requirement: 六组部件目录、拆解与单件查看
展品 SHALL 包含六组部件：`01 中央环阵`、`02 球形核心舱`、`03 前矛主炮组`、`04 球形贮舱群`、`05 聚合推进舱`、`06 散热稳定翼`，编号 01–06 依序且各自有档案 detail/note 与拆解位移。拆解（apart）时每个部件组的位置 MUST 等于 `travel × spread`，中央环阵 MUST 保持原位，并显示五条不可拾取的引导虚线；六组部件在 100% 拆解时 MUST 都能被射线选中。单件（solo）模式 MUST 使用各部件包围盒中心为 pivot 与六套不同的 yaw/tilt 机位。

#### Scenario: 目录与拆解位移
- **WHEN** 读取部件目录并以 `spread = 1` 摆姿势
- **THEN** 六组编号依次为 01–06，02 核心 +y 0.52、03 前矛 +x 0.62、04 贮舱 −x 0.34、05 推进 −x 0.78、06 稳定翼 −y 0.50，环阵位移为零

#### Scenario: 六组都可拾取
- **WHEN** 拆解 100% 后分别向六组部件发射拾取射线
- **THEN** 依次返回所属部件编号 0–5，无遗漏

#### Scenario: 拆合往复无漂移
- **WHEN** 反复进行拆解、剖切、隔离 4 轮后回到复位状态
- **THEN** 所有节点世界矩阵与可见性回到初始状态

#### Scenario: 单件机位互不相同
- **WHEN** 分别为六组部件计算 solo 机位
- **THEN** 得到 6 个不同的旋转四元数与 6 个不同的 pivot，且单件视图比整体视图放得更大

### Requirement: 径向楔形剖视与内衬
展品 MUST 采用径向楔形剖视：`cut = cos(π·slice)`，对带有 `HULL` 的网格按 `longitude = p.z / |p.yz|` 执行 `cut < 1 && longitude > cut` 的裁剪；50% 时 MUST 掀掉朝向观察者的 +z 前半壳，100% 时 MUST 移除全部壳体而保留内部实心件。壳体背面 MUST 渲染带肋条与冷光导轨的 `lining` 内衬，切口 MUST 有随充能增强的发光刀口。拾取 MUST 忽略被楔形剖切删除的壳体命中，使观察者能点进内部；编号锚点在 50% 剖切时 MUST 全部可见，深度剖切后已被删位置的锚点 MUST 隐藏。

#### Scenario: 50% 剖切拾取后半壳
- **WHEN** 把剖切滑块调到 50% 后向核心球正前方发射拾取射线
- **THEN** 未剖切时首个原始命中位于前半球（z > 0），剖切后 `pick()` 跳过它并把命中落到后半球

#### Scenario: 100% 全开
- **WHEN** 把剖切滑块调到 100%
- **THEN** 环带等壳体全部被删除，穿过环阵原位置的射线不再命中任何部件

#### Scenario: 锚点随剖切隐藏
- **WHEN** 读取六个部件锚点并分别在 slice=0.5 与 slice=0.8 求值
- **THEN** 0.5 时六个锚点均在画面内（未移出），0.8 时有部分锚点被移出画面

#### Scenario: 查看内置结构
- **WHEN** 在 50% 剖切下点选核心舱或前矛
- **THEN** 可以看到并拾取球壳内的核心与控制台、以及主梁内的带电导轨，不出现「点到已被剖掉的前壳」的情况

### Requirement: 光矛充能特效
展品 SHALL 提供「光矛充能」效果开关：待机（effect=0）时显示四台主喷口与两台游标推进器的蓝色尾焰，MUST 不显示环光与光束；开启过程 MUST 按阶段出现：① 环节点按环绕角度依次点亮（`sequential`）；② 环面光环（与剖切同经度裁剪）与 4 个沿 +x 推进的脉冲环；③ 矛尖光团；④ 双层面光束，同时尾焰渐熄、喷口转待机。所有特效网格 MUST 不可拾取且 MUST NOT 改变未开启特效时的拾取结果；`prefers-reduced-motion` 下 MUST 呈现不随时间变化的静态终态。

#### Scenario: 待机与充满对照
- **WHEN** 分别以 `effect=0` 与 `effect=1` 更新特效（整体视图）
- **THEN** 待机时尾焰可见且光环不可见；充满时尾焰不可见、环光与光束可见

#### Scenario: 阶段时序
- **WHEN** 分别在 effect = 0.05 / 0.3 / 0.62 / 1.0 更新特效
- **THEN** 0.05 仅尾焰可见；0.3 环光已亮但光束未出；0.62 矛尖光团与光束已出现；1.0 尾焰熄灭且光束强度为 1

#### Scenario: 单件隐藏特效
- **WHEN** 单件查看球形贮舱群（solo=3）
- **THEN** 画面不显示任何特效覆盖网格

#### Scenario: 减少动态效果
- **WHEN** 在 `steady=true` 下分别以 time=1 与 time=7.3 更新同一效果状态
- **THEN** 全部特效网格的位置、缩放、时钟与强度值完全一致

### Requirement: 材质、微结构与几何质量
展品 SHALL 使用反射向量驱动的光场着色：材质通道 MUST 覆盖通用金属、外壳、环节点、推进焰、陶瓷、玻璃、识别红带、内部发光、带电导轨与引擎金属（0–9）。着色器 MUST 包含 `lightField`、`fresnel`、`hull(`、`lining(`、`sequential`、`#ifdef HULL`、`distanceToCut`、`emission`；主环周向 MUST ≥128 段（实现 256 段）、24 组节点各 24 顶点、48 块外缘面板、6 根辐条；全部几何三角形绕序 MUST 与顶点法线一致（反向比例 ≤0.2%）。

#### Scenario: 材质通道齐全
- **WHEN** 读取 `paint` 表与着色器源码
- **THEN** 通道 0–9 全部存在，自发光材质 ≥5 种，着色器包含上述全部关键函数/标识

#### Scenario: 环阵分段与节点
- **WHEN** 统计主环「中央环阵」几何
- **THEN** 环带分段 256，finish 通道 2 的自发光顶点数恰好为 24×24=576

#### Scenario: 全网格绕序
- **WHEN** 遍历环阵、核心内外、前矛内外、贮舱群、推进内外、稳定翼全部几何三角形
- **THEN** 绕序与法线相反的比例不超过 0.2%

### Requirement: 取景、响应式与移动端
六组 solo 机位 MUST 拥有各自 yaw/tilt 与 pivot；整体、剖视、拆解与全部单件视图 MUST 在 1440×900、1280×720、1024×768、768×1024、390×844、844×390 六种视口内完整落入可视区域。竖屏 MUST 使用滚动 1.05 rad 的对角构图；390×844 下页面 MUST 无横向溢出且可打开四维剖视。

#### Scenario: 六视口取景
- **WHEN** 对整体、剖视、拆解与六组单件（及部分额外组合）运行 `assertFramed`
- **THEN** 所有包围盒顶点均落在各自视口的可视区域内

#### Scenario: 手机视口
- **WHEN** 在 390×844 模拟视口打开展品页并切到四维剖视
- **THEN** 页面无横向滚动、三维视图不显示失败浮层、首屏标题与事实条可读、剖视可见六组编号

### Requirement: 交付与验证
展品交付 MUST 包含构建脚本、离线天幕生成脚本、`package.json`（build/test 脚本）和覆盖模型、几何、取景、特效、交付的自动化测试；测试 MUST 全部通过。

#### Scenario: 运行测试
- **WHEN** 运行 `npm test --workspace=exhibits/ring-lance`
- **THEN** 全部测试通过（31 项，0 失败），其中交付测试断言产物小于 2 MB、内联天幕 JPEG 头尾合法、仅一处 data URI、无外部 `http(s)` 资源
