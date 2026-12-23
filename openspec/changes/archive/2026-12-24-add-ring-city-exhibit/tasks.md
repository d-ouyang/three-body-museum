# Tasks

## 1. 脚手架

- [x] 1.1 确认 `exhibits/ring-city/` 的 `package.json`、`build.mjs` 与 `.gitignore` 就绪（不运行 `npm install`），验证 `npm run build` 能调用共享构建

## 2. 部件目录与几何

- [x] 2.1 先写 `test/model.test.mjs` 的部件目录测试，再在 `src/model.mjs` 写出 `catalog`
- [x] 2.2 在 `src/layout.mjs` 与 `src/components.mjs` 实现 01–06 六组几何
- [x] 2.3 确认各部件包围盒位于设计范围，造型能与星环号区分

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：剖切丢弃、防御灯、实心剖面填充、刀口与选中高亮
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()` 与 `pose()`，验证 `assertRoundTrip`
- [x] 3.3 实现 `pick()`，验证拆解可拾取全部 6 组、剖切后拾取与画面一致

## 4. 取景、特效与文案

- [x] 4.1 实现 `src/framing.mjs` 并通过 `assertFramed`
- [x] 4.2 编写 `src/effects.mjs` 封锁光点，网格不可拾取
- [x] 4.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`
- [x] 4.4 运行 `npm run build` 生成 `index.html`

## 5. 截图验证

- [x] 5.1 截图整体、剖视、拆解、开关、手机竖屏与单件并目视检查
- [x] 5.2 `npm test` 全部通过，`openspec validate add-ring-city-exhibit --strict` 通过
