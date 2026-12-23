# Tasks

## 1. 脚手架

- [x] 1.1 确认 `exhibits/pluto-monument/` 已有 `package.json`、`build.mjs` 与空目录，编写 `src/exhibit.mjs` 等源文件，不运行 `npm install`

## 2. 部件目录与几何

- [x] 2.1 在 `test/model.test.mjs` 编写部件目录测试（6 组、编号 01–06、来源标签、文案非空、不把尺寸当作原著事实），并在 `src/model.mjs` 写出 `catalog`
- [x] 2.2 在 `src/layout.mjs` 与 `src/components.mjs` 实现 01 黑色方碑、02 地表、03 过渡舱与坡道、04 刻字隧洞、05 十万年灯、06 守墓人的座位

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：剖面填充、`cutZ` 丢弃、地表冰原与地层、刻字、地下判定与长明灯照明
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()`、`pose()`（含方碑大门随开关滑动）与 `pick()`，并用 `assertRoundTrip`、拆解拾取、剖视拾取测试守住
- [x] 3.3 编写 `src/framing.mjs`，用 `assertFramed` 覆盖六视口下的整体、剖视、拆解与六个单件

## 4. 特效与文案

- [x] 4.1 编写 `src/effects.mjs`：灯晕、光池、门口光与冰晶；特效网格不可拾取；减少动态效果时静止且不请求续帧
- [x] 4.2 编写 `src/exhibit.mjs` 的 `text`、`anchors`、`sound` 与 `src/exhibit.css`
- [x] 4.3 运行 `npm run build` 生成 `index.html`，确认不含外部资源

## 5. 截图验证

- [x] 5.1 截取整体、剖视、拆解、单件、开关与手机竖屏，确认无页面错误并目视检查
- [x] 5.2 `npm test` 全部通过，`openspec validate add-pluto-monument-exhibit --strict` 通过
