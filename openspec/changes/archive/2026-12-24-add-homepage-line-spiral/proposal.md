# Proposal: add-homepage-line-spiral

## Why

三体博物馆首页目前只有纯 CSS 的静态星空渐变，首屏缺少「活」的空间感。React Bits 的 LineSpiral（WebGL2 螺旋光带）与博物馆的深空主题契合，适合作为首页背景，把大厅入口做成一个有纵深感的观测窗。

## What Changes

- 新增 `shared/line-spiral.js`：React Bits LineSpiral（TypeScript + CSS 变体）的无框架原生 WebGL2 移植，保留原着色器、渲染管线、指针交互与 `prefers-reduced-motion` 处理。
- 首页 `index.html` 以全屏固定层挂载 LineSpiral 作为背景，使用站点色板（`#e8f2ff` / `#7fd3ff` / `#2a5fd0`），低亮度、边缘渐隐；首屏文字下加一层柔和径向暗幕保证可读性。
- 原 `.sky` CSS 星空保留并降为底层：WebGL2 不可用时作为降级背景。
- 顶部导航去掉指向 `#links` 的「外部链接」入口，保留「三体官网」外链；页内「外部链接」区块（三体官网、三体世界观）不变。

## Impact

- Affected specs: `museum-hall`（新增背景动效与导航入口要求）
- Affected code: `index.html`、`shared/line-spiral.js`（新增）
