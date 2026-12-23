# 共享观测台外壳升级设计

## Context
共享外壳 `@three-body/shell` 已支撑 7 件展品。本次升级在不破坏任何现有展品适配器的前提下，补齐 6 项高频共性能力。

## Decisions

### 1. `build.mjs` 先替换 `assets` 再注入 `<style>` / `<script>`
```js
let html = renderPage(exhibit.text);
for (const [key, value] of Object.entries(assets)) html = html.split(key).join(value);
const page = html
  .replace('<!-- style -->', () => `<style>${shell}\n${css}</style>`)
  .replace('<!-- viewer -->', () => `<script>/* Three.js\n${licenseText} */\n${js.outputFiles[0].text}</script>`);
```
这样 `exhibit.mjs` 被打包进 `<script>` 后，里面的占位符不会被误替换，贴图只内联一次。

### 2. `page.mjs` 与 `shell.css`：默认开启与长标题
- `text.effect.defaultOn` 为真时：
  - `page.mjs` 在 `effect-state` 渲染 `stateOn` 并加 `style="color:var(--signal)"`；
  - `page.html` 的 `#field` 用 `{{effectChecked}}` 和 `{{effectTip}}` 占位符，默认分别输出 `false` / `tipOff`，开启时输出 `true` / `tipOn`。
  - `scene.mjs` 初始 `state.effect = Boolean(exhibit.text?.effect?.defaultOn)`，`v.effect = state.effect ? 1 : 0`。
- 长标题：`page.html` 的 `<h1>` 加 `{{nameAttrs}}`，当 `text.name.length >= 5` 时输出 ` class="long"`；`shell.css` 竖屏媒体查询里增加 `h1.long { font-size: clamp(32px, 8.6vw, 52px); }`。

### 3. `scene.mjs`：透传状态与续帧
- `frame(area, mode, tall, solo, q, { slice: state.slice, spread: state.spread, effect: state.effect })`：现有 5 参数的 `frame` 函数在 JS 中自动忽略第 6 参数，完全向后兼容。
- `const keep = updateEffects(v, { solo, mode, time, steady: reduced.matches, q, camera, request });`：若 `keep === true` 且 `!reduced.matches`，循环继续请求下一帧。

### 4. `markers.mjs`：允许返回 `null` 与竖屏避让
- `const raw = anchors.part(id, groups, { mode, slice, spread, effect }); if (!raw) { hide(true); return; }`
- 竖屏下外部标注计算 `end` 后，若圆点 `px` 落在 `[end - 8, end + w + 8]` 且 `Math.abs(base - py) < h + 8`，则将 `base` 推到 `py - reach - 8` 或 `py + h + reach + 8`（取不越界的一侧）。

### 5. `testing.mjs`：`assertRoundTrip` 检查 `visible`
`snapshot(probe)` 除了记录 `matrixWorld.elements`，再单独记录 `visible` 布尔数组；往复后逐项比对。
