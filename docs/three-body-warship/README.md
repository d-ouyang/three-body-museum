# 三体博物馆 × Tripo 百大战舰素材库

> 整理：2026-12-24。**仅供本地调研与设计参考，不要直接发布到线上站点**（版权归各创作者、三体宇宙、Tripo 所有，详见下方「版权」）。

## 目录结构

```
docs/three-body-warship/
├── README.md                 本文件
├── manifest.json             100 件战舰的结构化索引（编号/作者/身份/舰队/模型页链接/图片路径/top10 标记）
├── event-guidelines.md       活动页官方规则与三支舰队设定摘录（含版权相关原文）
├── web-3d-research.md        技术调研：网页「一键拆解」要什么数据、复杂模型怎么上网页、能否本站展示
├── ships/                    100 件作品的三视图（每件 3 张 webp，约 11 MB）
│   └── NO.001_Tony-Jensen/
│       ├── view-1.webp       侧下方
│       ├── view-2.webp       侧前方
│       └── view-3.webp       侧后方
├── fleets/                   三支舰队官方标识与装饰条
│   ├── asian-fleet.png
│   ├── european-fleet.png
│   ├── north-american-fleet.png
│   ├── three-fleets-logos.png     三舰队标识横版（3000×1200）
│   └── fleet-banner.webp
└── event/                    官方活动与获奖素材
    ├── winner-list-top100.png     官方获奖海报（TOP 10 + TOP 11–100 名单）
    ├── winner-hero.jpg            百强名册页主视觉（月球背景）
    ├── hero-background.jpg        活动页主视觉背景
    └── process-steps.jpg          活动流程 01–06
```

## 数据来源

| 内容 | 来源 |
|---|---|
| 名册数据（编号 / 作者 / 身份 / 舰队 / 模型页链接） | 官方名册页 `https://studio.tripo3d.ai/sitehost-event/three-body-winner` 的 `data.js`（`.com` 镜像同一数据） |
| 三视图 | `https://tripo-prod-static-pages.cdn.tripo3d.com/sitehost/published/3852a632-34b4-4693-92f2-9e21df052a1b/assets/models/*.webp` |
| 舰队标识 / 海报 / 主视觉 | 活动页 `https://studio.tripo3d.ai/event/three-body-warship` 与其静态素材（对象存储 `tripo-studio-public.bj.bcebos.com`） |
| Top 10 名单 | 官方获奖海报 `event/winner-list-top100.png` 的「TOP 10」栏：对应 NO.033–NO.042 共 10 位创作者 |

## 关键统计

- 100 件 = 32 位 Tripo Ambassador（NO.001–032，无舰队标注、无公开模型页链接）+ 68 位创作者优质投稿（NO.033–100）。
- 68 位创作者投稿：亚洲舰队 38、北美舰队 15、欧洲舰队 15。
- Top 10（来自官方海报）：NO.033–NO.042（全部为创作者优质投稿）。
- 站内图鉴页：方案 A 已落地为 `warships/index.html`（100 张文字卡片 + 官方外链，不展示图片）。
- 可发布图册：`warships/gallery/index.html` + `warships/gallery/ships/`（300 张原图站内副本）为公开版三视图图册，含逐件署名、官方模型页/名册外链与首屏「来源与免责声明（非商业同人展示）」，`sitemap.xml` 收录、`deploy.sh` 随 `warships` 目录同步；本目录下的 `gallery.html` 仍是仅本地版。
- 32 位 Ambassador 只有三视图，没有公开 3D 模型页；68 位创作者条目带 Studio 模型详情页链接，可在线旋转预览。

## 本地查看与排名绑定（2026-12-25 复核）

- 远端校验：名册页 `studio.tripo3d.com/sitehost-event/three-body-winner` 200，`data.js` 100 条；与本地 `manifest.json` 的 100 条元数据、300 个图片来源逐项一致（mismatch 0）。
- 本地校验：`ships/` 共 100 个目录 / 300 张 `view-{1,2,3}.webp`，全部 1200×900、可解码、无缺失（10.16 MB）。
- 排名绑定：`manifest.json` 每条新增 `rankNo`（1–100，对应 NO.001–100）、`tier`（`TOP 10` / `TOP 11-100`）、`top10`、`views[].path`（相对 `docs/three-body-warship/` 的本地路径）；`ranking.csv` 是同一份绑定的表格版（rankNo, tier, top10, user, kind, fleet, modelLink, no, localDir, view1, view2, view3）。
- 本地画廊：`gallery.html`（仅本地，已通过本地 8790 实测：100 卡、TOP 10 筛选、点击切换三视图、无报错/404）。按名次排序、缩略图懒加载、卡片点图切 view-1/2/3。
- 说明：官方海报 TOP 10 栏为字母序，没有 1–10 内部名次，因此只绑定「档位 + 名册编号」，不臆造具体名次。
- `.gitignore` 已忽略 `ships/ fleets/ event/` 三个版权素材目录（只留本地，避免误推送到 GitHub）；`manifest.json`、`ranking.csv`、`gallery.html` 与 md 文档仍在工作区未跟踪。

## 版权（重要）

- 活动页原文：**「受版权约定约束，投稿作品不支持被二次创作。」**
- Tripo 条款禁止批量抓取、将平台内容嵌入/镜像到其他站点、未明确标注时下载。
- 三体宇宙《三体同人创作指引》：三体元素版权归三体宇宙，非商业分享可行，商业化须书面授权（fandom@3body.com）。
- 因此本目录只放在 `docs/` 下作本地资料；**仅标注出处不等于可以公开发布**。上线前必须另做授权评估，详见 `web-3d-research.md` 第 4 节。
