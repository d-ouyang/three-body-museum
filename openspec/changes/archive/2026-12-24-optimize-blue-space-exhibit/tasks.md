# Tasks

## 1. 基线

- [x] 1.1 确认 `/tmp/museum-before/blue-space-{whole,cut,apart,effect}.png` 存在

## 2. 渲染链

- [x] 2.1 升级 `src/optics.mjs`：lightField、菲涅尔、窄高光、面板分缝、舷窗/散热栅格微结构、刀口发光与背面内衬
- [x] 2.2 `src/components.mjs` 增加材质角色与部件细节，避免大面积纯色蓝

## 3. 动效与机位

- [x] 3.1 `src/effects.mjs` 四维空间开关的辉光/透视联动与档案状态同步
- [x] 3.2 `src/framing.mjs` 六组部件 solo 专属机位与 pivot；`src/exhibit.mjs` 标注适配

## 4. 星空与构建

- [x] 4.1 新增 `sky.mjs` 并接入 `build.mjs` 缓存内联，产物 < 2 MB 且无外部 http 资源

## 5. 测试与验收

- [x] 5.1 补充视觉/行为测试，`npm test` 全绿；六视口不越界、拆合不漂移
- [x] 5.2 截取 `/tmp/museum-after/blue-space-{whole,cut,apart,effect}.png` 与基线对比并记录
- [x] 5.3 `openspec validate optimize-blue-space-exhibit --strict` 通过；归档并同步规格
- [x] 5.4 输出改造摘要：改动文件、测试结果、截图对比、遗留问题
