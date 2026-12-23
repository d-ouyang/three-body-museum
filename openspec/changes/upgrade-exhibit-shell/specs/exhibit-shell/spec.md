## MODIFIED Requirements

### Requirement: 展品适配器接口
每件展品 SHALL 在 `src/exhibit.mjs` 默认导出一个适配器对象，包含：`text`（页面与运行时文案）、`catalog`（部件的编号、标题、来源标签、说明、注记）、`createProbe()`（返回 `root`、`parts`、`pose(state)`、`pick(ray)`）、`frame(area, mode, tall, solo, orientation, state)`（返回 `q`、`scale`、`cx`、`cy`、`pivot`）、`anchors`（编号标注锚点与整体视图外部标注）、可选的 `effects(probe, scene)` 特效工厂与 `sound` 环境音配方。共享外壳 MUST 只通过该接口访问展品。

#### Scenario: 新展品接入
- **WHEN** 新展品只提供 `src/exhibit.mjs`、模型文件、可选的 `src/exhibit.css` 与 `build.mjs`
- **THEN** 运行 `npm run build` 能得到具备整体、四维剖视、结构拆解、单件查看、专属开关、环境音、标注与键盘操作的完整观测台

#### Scenario: 特效按需续帧
- **WHEN** 展品的 `effects` 更新函数在非减少动态效果模式下返回 `true`
- **THEN** 共享场景安排下一帧渲染，即便专属开关未开启也能播放持续动画

### Requirement: 页面由配置生成
共享构建 SHALL 用展品 `text` 配置渲染页面模板，生成标题、描述、图标、档案标题、事实条目、目录标题、专属开关文案、观测说明与版权说明，并内联样式与脚本，产出不引用任何外部 `http` 资源的单文件 `index.html`。展品附加的二进制资源（如夜空贴图）MUST 以 data URL 内联，且 `assets` 占位符替换 MUST 只作用于页面 HTML 模板，不得重复替换进打包后的脚本正文。

#### Scenario: 离线打开
- **WHEN** 用 `file://` 直接打开构建出的 `index.html`
- **THEN** 页面完整显示且三维视图可交互，网络面板没有外部请求

#### Scenario: 资源不重复内联
- **WHEN** 展品 `text.sky` 与 `assets` 使用同一占位符，且 `exhibit.mjs` 中包含该占位符字符串
- **THEN** 构建产物中该 data URL 只出现在 HTML 标记内，不会重复出现在 `<script>` 中

## ADDED Requirements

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
