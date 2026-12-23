# Tasks

## 1. 依赖与工作区

- [x] 1.1 根目录 `package.json` 启用 workspaces（`shared`、`exhibits/*`），删除各展品的 `package-lock.json` 与 `node_modules`，根目录 `npm install`，验证 `node_modules/three` 只在根目录存在，三件展品 `npm test` 仍通过

## 2. 共享模块

- [x] 2.1 新建 `shared/package.json`（包名 `@three-body/shell`）与 `shared/framing.mjs`（`fitBoxes`），验证红岸基地的取景测试改用 `fitBoxes` 后通过
- [x] 2.2 编写 `shared/page.html`、`shared/page.mjs`（`renderPage(text)`）与 `shared/shell.css`，验证用红岸基地文案渲染出的页面与现有 `exhibit.html` 文本一致
- [x] 2.3 编写 `shared/scene.mjs`、`shared/markers.mjs`、`shared/viewer.mjs`，全部文案、标注、特效、音色通过适配器获取，验证代码中不再出现展品专属文字
- [x] 2.4 编写 `shared/build.mjs`（`buildExhibit`）与 `shared/testing.mjs`（`VIEWPORTS`、`assertFramed`、`assertRoundTrip`），验证有对应的单元测试并通过
- [x] 2.5 编写 `shared/shoot.mjs` 与 `shared/shot.html`，验证能在未启动服务时截取红岸基地剖视状态并输出页面错误

## 3. 红岸基地迁移

- [x] 3.1 新增 `exhibits/red-coast/src/exhibit.mjs` 适配器（文案、目录、`createProbe`、`frame`、`anchors`、发射特效、音色），删除被替代的 `viewer.mjs`、`markers.mjs`、`scene.mjs`、`exhibit.html`，`build.mjs` 改为调用 `buildExhibit`，验证 `npm run build` 成功且产物不含外部 `http` 资源
- [x] 3.2 运行红岸基地全部测试，并用 `shared/shoot.mjs` 截取整体、剖视、拆解、单件、发射、手机竖屏，验证与迁移前一致

## 4. 收尾

- [x] 4.1 根目录 `npm test` 与 `npm run build` 对三件展品全部成功；编写 `shared/README.md` 说明适配器接口与新展品接入步骤
- [x] 4.2 运行 `openspec validate extract-shared-shell --strict`
