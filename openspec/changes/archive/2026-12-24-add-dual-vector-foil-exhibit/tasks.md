# Tasks

## 1. 资料与布局

- [x] 1.1 依据时间线节点查阅原著：歌者申请与掷出二向箔、“启示”号探测小纸条、封装力场蒸发、监视太空艇跌落、逃逸速度、二维太阳系与《星空》，整理“原著设定 / 同人推演”清单
- [x] 1.2 编写 `src/layout.mjs`：纸条（8.5 : 5.2）、力场、触角、太空艇、平面的布局常量与 `spillRadius()`

## 2. 几何与着色

- [x] 2.1 编写 `src/components.mjs`：`workshop()` 合并几何，实现纸条、力场晶格与薄膜、力场触角（渐细管）、监视太空艇（含舱内设备）、平面
- [x] 2.2 编写 `src/optics.mjs`：`kit` 材质（剖切丢弃、剖面斜线、刀口高亮、太空艇下沉丢弃与熔化辉光）、纸条自发光材质（不参与剖切）、力场加色薄膜、平面画面材质（网格、旋涡、年轮行星、彩色溅痕、渐隐外缘）

## 3. 模型、拆解与拾取

- [x] 3.1 编写 `src/model.mjs`：`catalog`（5 组部件文案与来源标签）、`cutFor()`、`sinkFor()`、`bounds()`、`createProbe()` 与 `pose()`
- [x] 3.2 实现 `pick()`：跳过剖面前方（纸条除外）、平面以下的艇身、平面渐隐外缘与特效网格
- [x] 3.3 编写 `test/model.test.mjs`：目录、尺寸文字、`assertRoundTrip`、拆解位移、下沉深度、拆解全部可拾取、剖切前后拾取变化、下沉后拾取、外缘不可拾取、单件隔离，全部通过

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`：六视口 `assertFramed`、拆解包围盒、拆解后互不重叠、单件放大，全部通过
- [x] 4.2 编写 `src/effects.mjs`：空间流粒子与逐层切片，特效不可拾取、遵守剖面、`steady` 静止
- [x] 4.3 编写 `src/exhibit.mjs`（`text`、`anchors`、`sound`）与 `src/exhibit.css`，编写 `test/exhibit.test.mjs`：文案完整性、适配器接口、锚点隐藏与跟随、特效不改变拾取、特效显隐、减少动态效果时静止，全部通过

## 5. 构建与截图验证

- [x] 5.1 运行 `npm test` 与 `npm run build`，构建成功且不含外部资源
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏、单件，全部无页面错误；用 Read 逐张检查并据此调整触角粗细、力场晶格亮度、纸条星点、太空艇比例与剖视俯仰
- [x] 5.3 运行 `openspec validate add-dual-vector-foil-exhibit --strict` 通过
