# Tasks: add-warship-gallery

## 1. 图册页面与素材

- [x] 1.1 复制 100 件 × 3 视角共 300 张官方三视图到 `warships/gallery/ships/NO.xxx_<作者>/`
- [x] 1.2 由 `manifest.json` 生成 `warships/gallery/index.html`：100 张卡片按 NO.001–100 排列，绑定编号、创作者、身份、舰队/Ambassador、TOP 10、官方外链
- [x] 1.3 首屏加入「来源与免责声明（非商业同人展示）」四段，每卡署名 + 官方链接 + 来源标注
- [x] 1.4 SEO：独立 title/description/keywords/canonical/OG/Twitter、favicon、JSON-LD（ImageGallery + BreadcrumbList）

## 2. 交互

- [x] 2.1 筛选：全部 100 / TOP 10 10 / 亚洲 38 / 北美 15 / 欧洲 15 / Ambassador 32，实时计数与空状态
- [x] 2.2 搜索：纯数字按编号精确匹配（033 → 仅 NO.033），其余按创作者名
- [x] 2.3 点击图片在 view-1/2/3 间循环，更新 alt 与 1/3 标签；键盘可操作
- [x] 2.4 `aria-live`、`prefers-reduced-motion`、390 宽两行顶栏与单列卡片

## 3. 入口与发布配置

- [x] 3.1 `warships/index.html`：导航与提示区通往图册；把「不转载任何图片」声明改为文字索引 + 图册说明
- [x] 3.2 `sitemap.xml` 新增图册 URL（41 → 42 条）
- [x] 3.3 确认 `deploy.sh` 的 `warships` 同步范围包含 `gallery/` 与 300 张图，`docs/` 不上线
- [x] 3.4 OpenSpec 变更通过 `--strict` 校验并归档；更新 HANDOFF 与 README

## 4. 验证

- [x] 4.1 无头 Chrome：100 卡、68 模型外链 + 32 名册外链、0 download 属性、免责声明文本、TOP 10 筛选、033/leao/不存在 三种搜索、三视图切换与图片加载
- [x] 4.2 桌面 1440 与真实 390×844 截图检查（无横向溢出、零控制台错误、零 4xx）
- [x] 4.3 本地 8790 访问图册页与图片 URL 均为 200；索引页到图册链接存在
