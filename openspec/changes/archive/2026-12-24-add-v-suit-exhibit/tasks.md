# Tasks

## 1. 脚手架

- [x] 1.1 沿用 `exhibits/v-suit/` 已有的 `package.json`、`build.mjs` 与 `.gitignore`（不运行 `npm install`），编写最小 `src/exhibit.mjs` 与 `src/model.mjs`，验证 `node --test test/*.test.mjs` 能运行

## 2. 部件目录与几何

- [x] 2.1 先写 `test/model.test.mjs` 的部件目录测试（6 组、编号 01–06、标题顺序、来源标签、外形相关条目标注推演、不出现尺寸数字），再在 `src/model.mjs` 写出 `catalog`，验证通过
- [x] 2.2 实现 `src/layout.mjs` 与 `src/components.mjs`：01 头盔、02 感应服躯干、03 背包、04 手套、05 护腿与靴、06 人台与主机；补充 `test/geometry.test.mjs`（靴底落地、人台包在服内、面罩超过半圈且有内侧显示层、感应点从胸口向四肢递增、手套接在袖口下），验证通过

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：实心剖面填充、面罩程序化天空、感应点/液冷/线缆/指示灯随「进入游戏」着色、刀口与选中高亮；截图无着色器错误
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()`、`pose()` 与矢状 `cutFor()`，验证 `assertRoundTrip` 与拆解位移测试通过
- [x] 3.3 实现 `pick()`（跳过 `-x > cut` 的命中），验证拆解 100% 时 6 组可拾取、侧面射线未剖切选 01/剖切 50% 选 05、被切掉一侧不可拾取

## 4. 取景、特效与文案

- [x] 4.1 实现 `src/framing.mjs` 与 `test/framing.test.mjs`（`assertFramed` 六视口 × 整体 / 剖视 / 拆解 / 单件；单件放大且以部件中心为轴），验证通过
- [x] 4.2 编写 `src/effects.mjs`：背包风扇、感应波计时、特效网格不可拾取、减少动态效果时静止；补充测试「开启后拾取不变、特效 `raycast` 为空、减少动态效果时画面不随时间变化」
- [x] 4.3 编写 `src/exhibit.mjs` 的 `text`、`anchors`、`sound` 与 `src/exhibit.css` 荒原曙光背景；测试文案含全视角头盔、感应服、同人推演与非官方声明，开关名为「进入游戏」
- [x] 4.4 运行 `npm run build` 生成 `index.html`，确认构建成功且不含外部 `http` 资源

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、单件、开关（`--do "#field"`）、手机竖屏（`--size 390x844`），全部无页面错误，并目视检查入镜、剖面、拆解可辨、面罩三颗太阳、点阵点亮、竖屏可读
- [x] 5.2 根据截图修正问题后重新构建与截图，运行 `npm test` 全部通过与 `openspec validate add-v-suit-exhibit --strict` 通过
