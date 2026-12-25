# Tasks: add-warship-index

## 1. 页面与数据

- [x] 1.1 从 `docs/three-body-warship/manifest.json` 生成 `warships/index.html`，预渲染 100 张卡片与 68/32 外链
- [x] 1.2 原创舰队/身份几何图标与站点色板样式；来源与版权声明、非官方声明
- [x] 1.3 统计条（100 / 32 / 68 / 3 / 10）与 SEO meta（title、description、keywords、canonical、OG/Twitter、JSON-LD、favicon）

## 2. 交互

- [x] 2.1 舰队/Ambassador 筛选（全部/亚洲/北美/欧洲/Ambassador）与结果计数
- [x] 2.2 搜索：纯数字按编号精确匹配，其余按作者名；空状态提示
- [x] 2.3 仅看 TOP 10（NO.033–NO.042）；筛选状态写入 URL 查询参数
- [x] 2.4 标签键盘左右切换、aria-selected、结果 aria-live、焦点样式、reduced-motion

## 3. 入口与发布

- [x] 3.1 首页宽屏导航与「外部链接」卡片加入口；移动端由卡片入口兜底
- [x] 3.2 `sitemap.xml` 新增页面；`deploy.sh` 的 `ASSETS` 增加 `warships`
- [x] 3.3 OpenSpec 变更 `--strict` 校验并归档

## 4. 验证

- [x] 4.1 无头 Chrome 实测：卡片 100、外链 68+32、TOP 10 10 件、筛选/搜索/空态/URL 同步、零报错零 4xx
- [x] 4.2 1440 桌面 4 列与真实 390 手机单列无横向溢出截图检查
- [x] 4.3 首页入口、导航、链接卡片与 sitemap 校验
