# Tasks: add-homepage-line-spiral

## 1. 组件移植

- [x] 1.1 新增 `shared/line-spiral.js`，移植 LineSpiral 的 WebGL2 管线（scene / bloom down / blur / up / composite）与全部 props
- [x] 1.2 提供 `mount(container, props)` / `destroy()`，保留指针移动、点击脉冲、可见性暂停、减少动态效果静态帧与上下文恢复

## 2. 首页接入

- [x] 2.1 `index.html` 增加 `.spiral-bg` 固定层并挂载 LineSpiral，采用站点色板与低亮度参数
- [x] 2.2 `.sky` CSS 星空降为 `z-index:-2` 作为降级底图；`.hero` 增加径向暗幕保证文字可读
- [x] 2.3 顶部导航移除 `#links`「外部链接」，保留「三体官网」外链

## 3. 验证

- [x] 3.1 无头 Chrome 截取 1440×900、390×844 与滚动到展厅区的画面，确认光带正常渲染且无页面异常
- [x] 3.2 模拟指针移动与点击，无脚本异常
- [x] 3.3 `prefers-reduced-motion` 下为静态帧，WebGL2 不可用时回退为 CSS 星空
