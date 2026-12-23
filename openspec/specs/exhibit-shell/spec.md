# exhibit-shell Specification

## Purpose

共享观测台外壳（`@three-body/shell`）为三体博物馆的每件 3D 展品提供统一的页面、交互、场景、标注、取景与离线构建。展品只需实现展品适配器接口即可获得完整的观测台。

## Requirements

### Requirement: 单一依赖来源
仓库 SHALL 使用 npm workspaces 管理 `shared` 与 `exhibits/*`，并且 MUST 只安装一份 `three`。任何展品的构建产物中 MUST 只打包一份 Three.js。

#### Scenario: 根目录安装
- **WHEN** 在仓库根目录运行 `npm install`
- **THEN** `node_modules/three` 只出现在根目录，展品目录下没有独立的 `three` 副本

### Requirement: 展品适配器接口
每件展品 SHALL 在 `src/exhibit.mjs` 默认导出一个适配器对象，包含：`text`（页面与运行时文案）、`catalog`（部件的编号、标题、来源标签、说明、注记）、`createProbe()`（返回 `root`、`parts`、`pose(state)`、`pick(ray)`）、`frame(area, mode, tall, solo, orientation, state)`（返回 `q`、`scale`、`cx`、`cy`、`pivot`）、`anchors`（编号标注锚点与整体视图外部标注）、可选的 `effects(probe, scene)` 特效工厂与 `sound` 环境音配方。共享外壳 MUST 只通过该接口访问展品。

#### Scenario: 新展品接入
- **WHEN** 新展品只提供 `src/exhibit.mjs`、模型文件、可选的 `src/exhibit.css` 与 `build.mjs`
- **THEN** 运行 `npm run build` 能得到具备整体、四维剖视、结构拆解、单件查看、专属开关、环境音、标注与键盘操作的完整观测台

#### Scenario: 特效按需续帧
- **WHEN** 展品的 `effects` 更新函数在非减少动态效果模式下返回 `true`
- **THEN** 共享场景安排下一帧渲染，即便专属开关未开启也能播放持续动画

### Requirement: 统一 pose 参数
共享场景 SHALL 每帧以同一组参数调用 `probe.pose`：`spread`、`slice`、`effect`（专属开关 0–1 的插值）、`time`、`steady`（减少动态效果）、`selected`、`hover`、`isolated`、`isolation`。展品 MUST 用这些参数决定拆解、剖切、特效与高亮。

#### Scenario: 专属开关
- **WHEN** 访客打开专属开关
- **THEN** `effect` 平滑过渡到 1，状态文字切换为配置中的“开启”文案，并弹出配置中的提示

### Requirement: 页面由配置生成
共享构建 SHALL 用展品 `text` 配置渲染页面模板，生成标题、描述、图标、档案标题、事实条目、目录标题、专属开关文案、观测说明与版权说明，并内联样式与脚本，产出不引用任何外部 `http` 资源的单文件 `index.html`。展品附加的二进制资源（如夜空贴图）MUST 以 data URL 内联，且 `assets` 占位符替换 MUST 只作用于页面 HTML 模板，不得重复替换进打包后的脚本正文。

#### Scenario: 离线打开
- **WHEN** 用 `file://` 直接打开构建出的 `index.html`
- **THEN** 页面完整显示且三维视图可交互，网络面板没有外部请求

#### Scenario: 资源不重复内联
- **WHEN** 展品 `text.sky` 与 `assets` 使用同一占位符，且 `exhibit.mjs` 中包含该占位符字符串
- **THEN** 构建产物中该 data URL 只出现在 HTML 标记内，不会重复出现在 `<script>` 中

### Requirement: 取景工具
共享取景工具 SHALL 根据一组包围盒、朝向与旋转中心计算缩放和画面中心，使所有包围盒角点的投影落在可视区域内。共享测试工具 MUST 提供在 1440×900、1280×720、1024×768、768×1024、390×844、844×390 六种视口下检查越界的函数。

#### Scenario: 视口检查
- **WHEN** 展品测试调用共享的视口检查函数
- **THEN** 任一状态下模型越出可视区域时测试失败，并指出视口与状态

### Requirement: 截图工具
共享截图工具 SHALL 能在不依赖已运行服务的情况下，自动启动临时静态服务，用本机 Chrome 无头模式加载任一展品或大厅，依次执行点击、按键、滑杆与滚动步骤后截图，并输出页面内的脚本错误。

#### Scenario: 截取剖视状态
- **WHEN** 运行 `node shared/shoot.mjs exhibits/red-coast /tmp/cut.png --do 2`
- **THEN** 得到剖视状态截图，并在终端看到页面内的错误（如果有）

### Requirement: 红岸基地行为不变
红岸基地迁移到共享外壳后 SHALL 保持原有行为：全部测试通过，整体、剖视、拆解、单件查看、发射开启与手机竖屏截图与迁移前一致。

#### Scenario: 迁移回归
- **WHEN** 迁移完成后运行红岸基地测试并截图
- **THEN** 测试全部通过，截图中模型、标注、档案与开关状态与迁移前一致

### Requirement: 专属开关支持默认开启
共享页面模板与运行时 SHALL 支持 `text.effect.defaultOn` 配置。当其为 `true` 时，初始状态 MUST 为开启：页面渲染 `aria-checked="true"` 与 `stateOn` 文案，场景初始 `effect` 为 `1`。

#### Scenario: 默认开启的开关
- **WHEN** 展品配置 `text.effect.defaultOn = true`
- **THEN** 首屏渲染时开关处于开启状态，档案事实栏显示开启文案

### Requirement: 编号标注按状态隐藏与竖屏防遮挡
共享标注模块 SHALL 在调用 `anchors.part(id, groups, state)` 时传入当前视图状态（含 `mode`、`slice`、`spread`、`effect`）；当返回值为 `null` 或 `undefined` 时，MUST 隐藏该部件编号。竖屏下外部标注被边缘推回时，MUST 在垂直方向避让圆点，不覆盖圆点。

#### Scenario: 深剖时隐藏被切掉的部件编号
- **WHEN** `anchors.part` 在当前 `slice` 下返回 `null`
- **THEN** 该部件的编号按钮和引线隐藏

### Requirement: 竖屏长标题自适应
共享页面模板与样式 SHALL 针对 5 字及以上的展品名称在竖屏下自动缩小主标题字号，使右侧事实栏不被挤出视口。

#### Scenario: 五字展品名竖屏显示
- **WHEN** 展品 `text.name` 长度不少于 5 个字符且页面处于竖屏
- **THEN** 主标题带有长标题标记并应用较小字号，事实栏完整留在视口内

### Requirement: 往复测试校验节点可见性
共享测试工具 `assertRoundTrip` SHALL 在比较节点变换矩阵的同时比较每个节点的 `visible` 状态。

#### Scenario: 可见性未复原时失败
- **WHEN** 展品在开启特效后显示了辅助网格，但在恢复默认状态后未将其隐藏
- **THEN** `assertRoundTrip` 断言失败
