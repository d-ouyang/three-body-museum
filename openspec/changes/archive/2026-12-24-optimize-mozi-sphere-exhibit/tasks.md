# Tasks

## 1. 基线

- [x] 1.1 确认 `/tmp/museum-before/mozi-sphere-{whole,cut,apart,effect}.png` 存在

## 2. 渲染链

- [x] 2.1 升级 `src/optics.mjs`：铜壳多频氧化/铜绿 + 反射高光 + 菲涅尔；齿轮金属高光；断面金属/石膏层次与刀口
- [x] 2.2 `src/components.mjs` 补充材质角色与星孔/齿轮/滑轮架发光通道

## 3. 动效与机位

- [x] 3.1 `src/effects.mjs` 点燃太阳的冷光分层、星孔透光与内壁反光，档案状态同步
- [x] 3.2 `src/framing.mjs` 六组部件 solo 专属机位与 pivot；`src/exhibit.mjs` 标注适配

## 4. 测试与验收

- [x] 4.1 补充视觉/行为测试，`npm test` 全绿；多视口不越界、拆合不漂移
- [x] 4.2 `npm run build` 成功且无外部 http 资源；截取 `/tmp/museum-after/mozi-sphere-{whole,cut,apart,effect}.png` 与基线对比并记录
- [x] 4.3 `openspec validate optimize-mozi-sphere-exhibit --strict` 通过；归档并同步规格
- [x] 4.4 输出改造摘要：改动文件、测试结果、截图对比、遗留问题
