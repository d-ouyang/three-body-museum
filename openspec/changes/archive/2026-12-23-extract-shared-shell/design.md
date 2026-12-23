# Design

## Context

- 三件展品的 `viewer.mjs`、`markers.mjs`、`scene.mjs`、`exhibit.html`、`exhibit.css` 逻辑基本一致，差别集中在：文案、开关名称与状态、环境音音色、外部标注的位置、编号标注的锚点、取景方式、专属特效。
- 红岸基地是最新的一份，已经采用“按包围盒投影取景”“旋转中心为 `Vector3`”“特效挂在部件上”的通用写法，适合作为共享外壳的蓝本。
- 下一步要让多个并行任务各自开发一件展品，它们只能依赖一份稳定、写清楚的接口。

## Goals / Non-Goals

**Goals**
- 共享外壳只通过“展品适配器”访问展品；新展品不需要复制任何外壳代码。
- 红岸基地迁移后行为不变。
- 给并行开发提供测试与截图工具。

**Non-Goals**
- 不在本次迁移水滴与万有引力号。
- 不改变视觉风格。

## Decisions

### 1. npm workspaces
根目录 `package.json` 声明 `"workspaces": ["shared", "exhibits/*"]`，`three` 与 `esbuild` 只在根目录安装。展品通过包名 `@three-body/shell/<模块>.mjs` 引用共享模块。展品的 `npm run build` / `npm test` 在其目录内照常运行。
- 备选：相对路径 `../../shared/...`。否决原因：共享模块里的 `import 'three'` 会从 `shared/` 向上解析，和展品自己的 `node_modules/three` 不是同一份，打包会出现两份 Three.js。

### 2. 展品适配器（`src/exhibit.mjs` 默认导出）

```js
export default {
  text,            // 见决策 3
  catalog,         // [{ digit:'01', title, tag:'原著设定'|'原著 / 推演'|'同人推演', detail, note }]
  createProbe,     // () => { root: Group, parts: Group[], pose(state), pick(raycaster) -> index|-1 }
  frame,           // (area, mode, tall, solo, orientation?) -> { q, scale, cx, cy, pivot: Vector3 }
  anchors: {
    part(id, groups, state) -> Vector3,   // 模型坐标中的编号锚点（会被加上部件组的位移）
    exterior: [{ id, label, labelOn?, point: Vector3, side: 'left'|'right' }]  // 整体视图外部标注，最多 2 个
  },
  effects?,        // (probe) -> (v, { solo, time, steady }) => void ；v 含 spread/slice/effect/isolation
  sound?,          // { tones: [[hz, amp]...], wind?: { freq, q, gain }, chime: [6 个频率] }
  enterPart?: 2    // 剖视/拆解中按回车默认选中的部件
}
```

- `pose(state)` 参数：`spread`、`slice`（0–1）、`effect`（0–1）、`time`（秒，减少动态时不增长）、`steady`（布尔）、`selected`、`hover`、`isolated`、`isolation`（0–1）。
- `pick` MUST 与画面一致（剖切掉的部分不可拾取）。
- `frame` 可以直接调用共享的 `fitBoxes`。

### 3. 文案配置 `text`

```js
{
  title, description, icon,               // <title>、meta description、favicon（data URL 或 SVG 字符串）
  eyebrow, name, english,                 // 整体视图档案标题
  facts: [{ icon: 'length'|'clock'|'wave'|'pin', label, value, unit?, id? }],  // 3–4 条
  archive,                                // 目录与详情页的小标题，如“红岸基地”
  directoryNote,                          // 如“设备布局含同人推演”
  partWord,                               // “部件”“舱段”
  canvas: { whole, inside, solo },        // 画布无障碍标签；solo 可用 {title}
  hint: { whole, inside },                // 底部提示，“点击峰顶拆解”/“点击部件查看”
  effect: { label, tipOn, tipOff, stateId, stateOn, stateOff, notifyOn, notifyOff },
  about: { paragraphs: [...], credit },
  sky: '<div id="sky" aria-hidden="true"></div>'   // 可替换为 <img id="sky" src="SKY_PLATE">
}
```

### 4. 模块划分
- `shared/page.html` + `page.mjs`：模板中使用 `{{key}}` 占位，`renderPage(text)` 负责转义与拼装列表。
- `shared/shell.css`：取自红岸基地的样式，去掉夜空背景与红色强调色（放到展品的 `src/exhibit.css`）。
- `shared/scene.mjs`：取自红岸基地，特效改为调用适配器 `effects`；状态字段 `emission` 改名为 `effect`。
- `shared/markers.mjs`：外部标注与编号锚点改由适配器提供；外部标注文字在开关开启时可切换为 `labelOn`。
- `shared/viewer.mjs`：`start(exhibit)`，所有文案取自 `text`。
- `shared/framing.mjs`：`fitBoxes(area, boxes, q, pivot, fit)`。
- `shared/build.mjs`：`buildExhibit({ dir, assets })`，读取展品的 `src/exhibit.mjs` 的 `text`（在 Node 中导入，因此 `exhibit.mjs` 的顶层代码不能访问 DOM），渲染页面，拼接 `shell.css` 与 `src/exhibit.css`，用 esbuild 打包入口 `shared/entry.mjs` 的同构入口（入口导入展品适配器并调用 `start`）。
- `shared/testing.mjs`：`VIEWPORTS`、`assertFramed(frame, extents, states)`、`assertRoundTrip(createProbe)`。
- `shared/shoot.mjs` + `shared/shot.html`：截图工具。

### 5. 打包入口
esbuild 以虚拟入口打包：`import exhibit from '<展品>/src/exhibit.mjs'; import { start } from '@three-body/shell/viewer.mjs'; start(exhibit);`，通过 `stdin` 选项传入，`resolveDir` 设为展品目录。

## Risks / Trade-offs

- [适配器接口一旦被多件展品依赖就难以修改] → 接口只覆盖现有三件展品已经用到的差异点；并行任务期间冻结 `shared/`，需要扩展时先记录到各自的变更里，由汇总阶段统一处理。
- [`exhibit.mjs` 同时在 Node（构建读文案）和浏览器中执行] → 约定顶层不访问 DOM，几何在 `createProbe` 内部按需生成。
- [workspaces 改变了安装方式] → 根目录 `npm install` 一次即可；展品目录的 `npm run build`、`npm test` 用法不变。

## Migration Plan

1. 根目录启用 workspaces，删除各展品的 lock 文件与 `node_modules`，重新安装。
2. 建立 `shared/`，从红岸基地提取并参数化。
3. 红岸基地改用共享模块，跑测试与截图对比。
4. 水滴、万有引力号仍保留各自外壳，照常构建；之后另开变更迁移。
