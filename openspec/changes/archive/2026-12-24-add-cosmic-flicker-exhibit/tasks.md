# Tasks

## 1. 脚手架

- [x] 1.1 沿用已有的 `exhibits/cosmic-flicker/package.json`、`build.mjs` 与 `.gitignore`，不运行 `npm install`，不改 `package-lock.json`

## 2. 部件目录与几何

- [x] 2.1 在 `src/model.mjs` 写出 6 组部件目录（编号 01–06、来源标签、说明与推演注记），并用测试守住顺序与标签
- [x] 2.2 在 `src/layout.mjs` 与 `src/components.mjs` 实现 01 3K 眼镜、02 镜片与波长转换模块、06 天文馆展台与眼镜箱
- [x] 2.3 实现 03 九米天线阵列、04 五十米射电望远镜、05 卫星数据实验室（含独立屋顶与三台终端屏幕）

## 3. 着色、剖切、拆解与拾取

- [x] 3.1 编写 `src/optics.mjs`：薄壳 / 实心剖面填充 / 3K 镜片 / 终端屏幕四类着色，`cutZ` 丢弃、刀口高亮、选中高亮，闪烁时镜片与天光联动
- [x] 3.2 实现 `createProbe()` 与 `pose()`：拆解位移、实验室屋顶抬升、单件隔离、剖切深度；用 `assertRoundTrip` 验证往复无漂移
- [x] 3.3 实现 `pick()`（跳过特效网格与 `z > cutZ` 的命中），测试拆解后 6 组均可拾取，以及剖视前后拾取与画面一致

## 4. 取景、特效与文案

- [x] 4.1 实现 `src/framing.mjs` 与 `assertFramed` 六视口测试；开启特效时把天幕纳入取景
- [x] 4.2 编写 `src/morse.mjs` 与 `src/effects.mjs`：莫尔斯节奏、半球天幕、镜片光晕；特效网格不可拾取；`steady` 时静止
- [x] 4.3 编写 `src/exhibit.mjs` 与 `src/exhibit.css`：文案区分原著与推演、声明非官方同人作品；编号锚点随剖切隐藏

## 5. 验证

- [x] 5.1 运行 `npm test` 与 `npm run build`，构建产物无外部资源引用
- [x] 5.2 截图整体、剖视、拆解、开关、手机竖屏与单件，逐张目视检查并修正后复拍
- [x] 5.3 运行 `openspec validate add-cosmic-flicker-exhibit --strict` 并通过；不归档
