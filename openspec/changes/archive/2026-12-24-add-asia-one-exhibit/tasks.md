# Tasks

## 1. 脚手架

- [x] 1.1 确认 `exhibits/asia-one/` 的 `package.json`、`build.mjs` 与 `.gitignore` 就绪（不运行 `npm install`），验证 `npm run build` 能调用共享构建

## 2. 部件目录与几何

- [x] 2.1 先写 `test/model.test.mjs` 的部件目录测试（6 组、编号 01–06、标题顺序、来源标签有效、注记含“推演”、不编造额外尺寸），再在 `src/model.mjs` 写出 `catalog`，验证测试通过
- [x] 2.2 在 `src/layout.mjs` 定下圆筒尺寸、太阳位置与两端结构，在 `src/components.mjs` 实现 01 舱壁与 02 内壁城市，截图确认
- [x] 2.3 实现 03 人造太阳、04 北端圆盘与轴心电梯、05 太空港、06 城市推进器，验证模型无报错且各部件包围盒位于设计范围

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：部件坐标系下的剖切丢弃、内部人造太阳照明、昼夜窗灯、舷窗、实心剖面填充、刀口与选中高亮，验证截图无着色器错误
- [x] 3.2 在 `src/model.mjs` 实现 `createProbe()` 与 `pose()`（拆解位移、圆筒旋转、昼夜、单件隔离、城市单件剖开、各部件独立 `cutZ`），验证 `assertRoundTrip` 与拆解位移测试通过
- [x] 3.3 实现 `pick()`（跳过被剖掉的命中与隐藏部件），验证“拆解可拾取全部 6 组”“剖切后拾取与画面一致”“旋转后剖切仍成立”“单件隔离”测试通过

## 4. 取景、特效与文案

- [x] 4.1 先写 `test/framing.test.mjs`（`assertFramed` 六视口 × 各模式；拆解包围盒；单件放大并以部件中心为轴；竖屏长轴竖立），再实现 `src/framing.mjs`，验证通过
- [x] 4.2 编写 `src/effects.mjs`：日冕、云轴与位置维持尾焰，特效网格不可拾取；补充测试“特效创建后拾取结果不变”“开启时出现日冕”“减少动态效果时时钟停在 0”
- [x] 4.3 编写 `src/exhibit.mjs` 的 `text`、`anchors`、`sound` 与 `src/exhibit.css` 木星阴影星野，补充文案测试，验证通过
- [x] 4.4 运行 `npm run build` 生成 `index.html`，验证构建成功

## 5. 截图验证

- [x] 5.1 截图整体、剖视（`--do 2`）、拆解（`--do 3`）、开关（`--do "#field"`）、剖视加开关、手机竖屏（`--size 390x844`）与单件 02–06，全部无页面错误，并逐张目视检查
- [x] 5.2 根据截图修正问题（舱壁过暗、太阳过小、太空港标线过亮、推进器尾焰包围盒等）后重新构建、重新截图并复查，最后运行 `npm test` 全部通过与 `openspec validate add-asia-one-exhibit --strict` 通过
