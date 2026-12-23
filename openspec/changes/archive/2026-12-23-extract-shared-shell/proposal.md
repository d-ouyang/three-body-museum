# Proposal

## Why

水滴、万有引力号、红岸基地三件展品各自复制了一份几乎相同的观测台外壳：页面结构、样式、交互状态机、正交相机场景、SVG 引线标注、构建脚本，合计每件约 1300 行，差别主要是文案、模型和专属特效。接下来要并行开发审判日号、自然选择号、蓝色空间号、星环号四件展品，如果继续复制，任何外壳改动都要改七遍，而且各展品会逐渐走样。需要先把公共部分抽成一个共享模块，并约定每件展品只提供的“展品适配器”接口。

## What Changes

- 仓库根目录改为 npm workspaces（`shared`、`exhibits/*`），所有展品与共享模块共用同一份 `three 0.180.0` 和 `esbuild 0.25.10`，保证打包时只有一份 Three.js。
- 新增共享包 `shared/`（包名 `@three-body/shell`）：
  - `page.html` 页面模板 + `page.mjs` 渲染函数：由展品文案配置生成页眉、档案、事实条目、开关、观测说明、目录等。
  - `shell.css`：通用样式；展品可再提供 `src/exhibit.css` 追加覆盖（夜空背景、强调色等）。
  - `viewer.mjs`：通用交互状态机（视图切换、选择、单件查看、滑杆、按键、指针、缩放、全屏、环境音、专属开关）。
  - `scene.mjs`：通用正交相机场景（插值动画、旋转、旋转中心、拾取、特效钩子）。
  - `markers.mjs`：通用 SVG 引线标注（整体视图的外部标注、剖视/拆解的编号标注、坐标轴小部件）。
  - `framing.mjs`：按包围盒角点投影计算缩放与中心的取景工具。
  - `build.mjs`：把模板、样式、脚本和附加资源内联成离线单文件。
  - `testing.mjs`：通用测试工具（六种视口的取景越界检查、往复无漂移检查）。
  - `shoot.mjs` + `shot.html`：本机 Chrome 无头截图工具，自动起临时静态服务，可按步骤点击、按键、拖动滑杆后截图。
- 约定“展品适配器”接口（`src/exhibit.mjs` 默认导出），新展品只需实现它。
- 红岸基地改为使用共享模块，作为第一件接入的参考展品；行为与截图结果保持不变。

不在本次范围内：
- 水滴与万有引力号迁移到共享模块（各自另开变更，由并行任务完成）。
- 四件新展品本身。
- 大厅改动。

## Capabilities

### New Capabilities
- `exhibit-shell`: 共享观测台外壳的能力边界——展品适配器接口、页面生成、交互行为、取景工具、离线构建与验证工具。

### Modified Capabilities
- 无（红岸基地的对外行为不变）。

## Impact

- 根目录 `package.json`、`package-lock.json`；各展品的 `package.json`（去掉独立 lock 文件，改为 workspace 成员）。
- 新目录 `shared/`。
- `exhibits/red-coast/`：删除 `src/viewer.mjs`、`src/markers.mjs`、`src/scene.mjs`、`src/exhibit.html`，新增 `src/exhibit.mjs` 适配器与文案配置，`build.mjs` 改为调用共享构建。
