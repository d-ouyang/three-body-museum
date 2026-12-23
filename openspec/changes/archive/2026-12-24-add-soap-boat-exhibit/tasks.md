# Tasks

## 1. 原著资料与脚手架

- [x] 1.1 用 `story/data/timeline.json` 查到 `b3a-tale-deep-water-prince`、`b3a-soap-boat`、`b3a-curvature-confirmed` 的原文行号，阅读香皂过海、浴缸纸船与曲率驱动确认的原文，列出原著没有给出的外形与尺寸
- [x] 1.2 确认 `exhibits/soap-boat/` 的 `package.json`、`build.mjs` 与 `.gitignore` 就绪（不运行 `npm install`）

## 2. 几何与部件目录

- [x] 2.1 编写 `src/layout.mjs` 与 `src/components.mjs`，实现 01–06 六组部件
- [x] 2.2 在 `src/model.mjs` 写出 `catalog`，并写 `test/model.test.mjs` 的目录与“无尺寸数字”测试

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：剖切丢弃、水面涟漪、实心剖面斜线、薄壳内侧、选中高亮
- [x] 3.2 实现 `createProbe()` 与 `pose()`（拆解、隔离、航程、香皂溶化、`cutZ`），验证 `assertRoundTrip`
- [x] 3.3 实现 `pick()`，验证拆解全部可拾取、剖切后命中剖面之后、隔离隐藏其余部件

## 4. 取景、特效与文案

- [x] 4.1 编写 `src/framing.mjs` 与 `test/framing.test.mjs`，六视口全部入镜；开启开关时包围盒覆盖航程
- [x] 4.2 编写 `src/effects.mjs`：涟漪与航迹，特效网格不可拾取；减少动态效果时画面静止
- [x] 4.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`，补充文案测试
- [x] 4.4 运行 `npm test` 与 `npm run build` 生成 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏与单件，目视检查并修正
- [x] 5.2 `openspec validate add-soap-boat-exhibit --strict` 通过
