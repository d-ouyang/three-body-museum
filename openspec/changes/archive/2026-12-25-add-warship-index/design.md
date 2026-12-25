# Design: add-warship-index

## 技术决策

1. **纯索引页，不转载素材**：版权边界依据活动规则「投稿作品不支持被二次创作」、Tripo 条款（禁止批量抓取/嵌入/未授权下载）与三体宇宙同人指引（非商业分享、商业化需书面申请）。页面只展示事实元数据（编号、作者名、身份、舰队、TOP 10 归属）并跳转官方页面；不使用已下载到 `docs/three-body-warship/` 的三视图/海报/官方 Logo。
2. **数据来源**：生成时读取 `docs/three-body-warship/manifest.json`（官方名册 `data.js` 整理）；TOP 10（NO.033–NO.042）来自官方获奖海报。100 条卡片在构建时预渲染进 HTML（利于 SEO 与无 JS 场景），筛选/搜索由内联脚本对 `[hidden]` 切换完成，无外部脚本/样式/图片请求。
3. **链接策略**：68 位创作者用各自 `link`（`studio.tripo3d.com` / `studio.tripo3d.ai` 官方模型页）；32 位 Ambassador 的 `link` 为空，统一指向官方百强名册页（`studio.tripo3d.com/sitehost-event/three-body-winner`，实测可直连）；顶部官方活动页/名册也使用 `.com` 镜像以避开 `.ai` 的 Cloudflare 验证。外链均 `target="_blank" rel="noopener noreferrer"`。
4. **原创视觉**：配色沿用站点色板（`#05070b`、`#7fd3ff`）；舰队色取自官方公开设定文字的印象色（亚洲红白、北美深蓝、欧洲黄/浅蓝）作为语义色；图标为原创几何线稿（亚洲环+核、北美楔形、欧洲方块+核、Ambassador 星形），不使用官方徽标。
5. **交互与 URL**：纯数字查询（含 `no.042` 写法）只按编号精确匹配，避免作者名中的数字串误命中；其余查询匹配作者名（忽略大小写/空白）。筛选状态 `fleet` / `top` / `q` 写入地址查询参数，可分享/刷新保留；标签设 `role="tab"`、`aria-selected`、方向键切换；结果区 `aria-live="polite"`。
6. **响应式**：`grid-template-columns: repeat(auto-fill, minmax(230px, 1fr))`，桌面 1440 下 4 列；≤560px 单列，标题字号下限 28px 避免「图/鉴」折行；无横向滚动。
7. **发布**：`deploy.sh` 的 `ASSETS` 加入 `warships`；`sitemap.xml` 追加页面（priority 0.7）。

## 验收

- 卡片 100；外链 68 个模型页 + 32 个名册页；TOP 10 徽标 10 个（NO.033–NO.042）。
- 筛选：全部 100 / 亚洲 38 / 北美 15 / 欧洲 15 / Ambassador 32；仅 TOP 10 显示 10 件；搜索 `leao`→NO.034、`033`→仅 NO.033、`no.042`→NO.042、无匹配时显示空态。
- 页面无 `<img>`、无外链脚本/样式；无头 Chrome 控制台零报错、零 ≥400 请求。
- 真实 390px 视口：单列、无横向溢出、标题单行；1440 视口 4 列。首页导航与外部链接卡片入口存在。
