# 三体博物馆 · 项目 Handoff

> 更新：2026-12-25。给下一个接手的同学/AI：先读这份，再按需读 `docs/3d-exhibit-quality-playbook.md` 与本轮记录 `docs/optimization-round-2026-12-24.md`。

## 一、项目是什么

《三体》同人 3D 展厅（非官方，与三体宇宙无关联）。38 件可交互展品（旋转、四维剖视、结构拆解、单件查看、状态开关），其中 `ring-lance`（环矛级重巡）是据 Tripo 百大战舰 NO.042 官方三视图程序化重制的共创特展，外加剧情时间线与人物关系图，以及带 LineSpiral 螺旋光带背景的大厅首页。全部展品为**离线单 HTML 文件**（脚本、样式、three.js、烘焙天空板全部内联，无外部 http 资源）。

- 线上地址：**https://3body.nianan.site/**
- GitHub：`git@github.com:d-ouyang/three-body-museum.git`（分支 `main`）
- 技术栈：原生 JS/ESM + Three.js 0.180 + esbuild（构建）；首页与剧情页为手写静态 HTML；CSS 变量暗色主题（`--ink #05070b`、`--glow #7fd3ff`、`--accent #c4262e`）。

## 二、部署与运维

| 项 | 值 |
|---|---|
| 服务器 | `ubuntu@42.192.111.82`（腾讯云 Ubuntu 24.04，SSH 免密已配） |
| 站点目录 | `/var/www/3body` |
| 入口服务 | 宿主机 **Caddy v2.11.4**（不是 nginx），自动申请/续期 Let's Encrypt 证书；HTTP 308 → HTTPS |
| Caddyfile | `/etc/caddy/Caddyfile`，站点块 `3body.nianan.site { encode gzip; root * /var/www/3body; try_files {path} {path}/index.html {path}/ /index.html; file_server }`；改前备份 `/etc/caddy/Caddyfile.bak-3body-20261224` |
| 发布命令 | 项目根目录 `./deploy.sh`（= `npm run deploy`）。先改 `deploy.sh` 的 `ASSETS` 数组再发布新根目录文件；脚本做 SSH/目录预检、`rsync -az`、首页字节比对、HTTPS 200 校验；`--dry-run` / `--delete` 可选 |
| 当前 `ASSETS` | `index.html exhibits shared story favicon.ico favicon.svg apple-touch-icon.png og-cover.png robots.txt sitemap.xml` |
| 同服务器其他站点 | `nianan.site`、`admin.nianan.site` 等走同一个 Caddy；不要改别的站点块。服务器上另有旧副本 `/var/www/personal/museum`（历史遗留，不要动） |
| 部署前确认 | 用户要求：生产修改/部署前需明确确认；未经要求不要 commit/push |

## 三、仓库结构

```
index.html              大厅首页（单文件内联 CSS/JS；时代筛选；LineSpiral 背景容器；SEO meta + JSON-LD）
favicon.svg / .ico / apple-touch-icon.png / og-cover.png / robots.txt / sitemap.xml
deploy.sh               发布脚本（见上）
shared/
  page.html page.mjs build.mjs shell.css viewer.mjs scene.mjs framing.mjs markers.mjs
  line-spiral.js        首页背景：React Bits LineSpiral 的无框架原生 WebGL2 移植（LineSpiral.mount）
  shoot.mjs shot.html   无头截图助手（见下「截图」）
  test/                 shell 测试
exhibits/<slug>/        38 件展品：src/*.mjs + exhibit.css + test/*.test.mjs + build.mjs + 产物 index.html
story/
  index.html relations.html    剧情时间线与人物关系（手写静态页，含 SEO meta/JSON-LD）
  data/ fragments/ src/ build.mjs test/  时间线数据与构建（JSON 数据源）
openspec/
  specs/*/spec.md       各能力规格（museum-hall、exhibit-shell、38 件 *-exhibit、story-*）
  changes/archive/      已归档变更（按日期-名称）
docs/
  3d-exhibit-quality-playbook.md  3D 品质准则（16 分品质卡、剖视矩阵、反模式、六步配方）
  optimization-round-2026-12-24.md 本轮 SEO/布局/图标优化记录
  HANDOFF.md            本文件
```

## 四、常用命令

```bash
# 单件展品：构建 + 测试
cd exhibits/<slug> && npm run build && npm test

# 全仓库构建 / 测试（38 件，构建较慢）
npm run build
npm test

# 本地预览（首页/展品/剧情）
python3 -m http.server 8790   # http://127.0.0.1:8790/

# OpenSpec：校验并归档（node 22 路径）
/Users/ouyangding/.nvm/versions/node/v22.23.2/bin/openspec validate <change> --strict
/Users/ouyangding/.nvm/versions/node/v22.23.2/bin/openspec archive <change> --yes

# 截图（展品四态）
CHROME=/tmp/museum-chrome/chrome.sh node shared/shoot.mjs exhibits/<slug> /tmp/<name>.png --do 2 --wait 9000
# 说明：--do 2 剖视/拆解步进，#field 效果开关，--wait 毫秒；--motion 保留动画（默认强制 reduced-motion）
```

**截图/验证踩坑**

- 无头 Chrome 需要 `--no-sandbox`，`/tmp/museum-chrome/chrome.sh` 是现成包装（Chrome 在 `/Applications/Google Chrome.app`）。
- `--virtual-time-budget` 遇到持续 rAF 的 WebGL 页面（如首页 LineSpiral、`--motion`）会卡住不退出；要么用默认 reduced-motion 截静态帧，要么用 CDP 脚本（等固定秒数后 `Page.captureScreenshot`）。示例脚本曾在 `/tmp/cdp-shot.mjs`、`/tmp/cdp-mobile.mjs`（临时文件，可能已清）。
- 无头 Chrome `--window-size=W,H` 的**视口高度约 H−87**（标签栏占位）；要做精确 1200×630 封面需设窗口 1200×717。
- 无法连外部 CDN 时图标素材用本地生成：Python + PIL 可用（`PIL 12.3.0`），`rsvg-convert`/`magick` 没有。

## 五、关键约束（别破坏）

1. **展品离线单文件**：`shared/build.mjs` 守卫 + 各展品 `test` 断言产物不含 `(src|href)="https?://`；不要往展品 HTML 里塞 `href="https://…"` 的 canonical/字体/图片。天空板用 `sky.mjs` + `.cache/sky.jpg` 内联（`['SKY','PLATE'].join('_')` 占位避免二次内联）。
2. **展品规格**：每件展品有 `openspec/specs/<slug>-exhibit/spec.md`，改行为要按 OpenSpec 走（变更 → `--strict` → 归档合入）。四态（整体/剖视/拆解/单件）+ 六视口不越界、往复无漂移、特效不拾取是常见验收点。
3. **首页**：`museum-hall` 规格；导航四项（剧情时间线/人物关系图/展厅/三体官网），不再有 `#links` 的「外部链接」入口；页内 `#links` 区块保留三体官网 + 三体世界观两张卡（规格要求）。LineSpiral 背景通过 `<script src="shared/line-spiral.js">` 引入，WebGL2 不可用时回退到 `.sky` CSS 星空。
4. **样式**：暗色主题，颜色用已有 CSS 变量/色板；`.section-head` 为纵向居中布局，不要给内部元素加 `margin: 0 auto`（会破坏居中，见优化记录）。
5. **macOS bash 3.2**：`set -u` 下紧邻中文标点的变量必须写 `${VAR}`。
6. `.workbuddy/` 已加入 `.gitignore`：里面是会话记忆（含服务器路径等），不要提交。

## 六、当前状态（截至 2026-12-24 晚）

- **37 件原有展品全部在线**，另新增共创特展 `ring-lance`（见下）；其中 9 件做过「参考级质感」优化：标杆 `droplet`（水滴）、`gravity`（万有引力号）；批次 A `natural-selection`、`blue-space`、`mozi-sphere`；方案 A `hibernation-pod`、`dual-vector-foil`、`hunter-ship`、`halo`。测试分别 30/28/30/26/28/23/30 全绿，产物均 < 2 MB。
- **首页**：LineSpiral 螺旋光带背景 + `shared/line-spiral.js` 移植；导航精简为 4 项；首屏径向暗幕保证文字可读。
- **本轮（SEO/布局/图标）**：首页与两个剧情页 SEO meta + JSON-LD + OG/Twitter；`robots.txt`、`sitemap.xml`（40 条）；水滴 favicon（svg/ico/180）；`og-cover.png`；展厅/外部链接标题居中；`deploy.sh` 已含新根目录文件。线上部署后均 200。
- 最近提交：`2392cc7`（首页 LineSpiral）、`223405b`（SEO/布局/图标）、`6da95ee`（百大战舰索引与三视图图册）；后续 ring-lance 提交见 `git log`。
- **2026-12-25 新增**：`warships/index.html`「百大战舰 · 3D 共创图鉴」——按调研方案 A 做的官方外链索引：100 张卡片（编号/作者/身份/舰队/TOP 10），68 位创作者外链 Tripo 官方 3D 模型页、32 位 Ambassador 外链官方名册页，文字索引不展示图片；支持舰队/身份筛选（100/38/15/15/32）、作者搜索、纯数字编号精确搜索、仅看 TOP 10（NO.033–042）、URL 查询参数同步、键盘切换。首页宽屏导航与 `#links` 卡片加入口；`sitemap.xml` 41 条；`deploy.sh` 的 `ASSETS` 已加 `warships`。素材归档与版权/技术调研在 `docs/three-body-warship/`（`docs/` 不随 deploy 发布）。
- **2026-12-25 新增·三视图图册**：`warships/gallery/index.html` + `warships/gallery/ships/`（100 作品 × 3 视角 = 300 张官方公开名册三视图，约 10.2 MB），按 NO.001–100 绑定编号/创作者/舰队/TOP 10 与官方模型页或名册外链；首屏含「来源与免责声明（非商业同人展示）」四段（不商用、不打包下载、不二次创作/裁切改绘、版权归创作者与三体宇宙 / Tripo、无隶属、经 GitHub Issues 可联系下架或更正）；68 模型外链 + 32 名册外链；筛选（含 TOP 10 10 件）、编号精确搜索、点图切三视图；`warships/index.html` 导航与提示加入口并改为「文字索引 + 图册」口径；`sitemap.xml` 42 条；`docs/three-body-warship/{ships,fleets,event}` 已 gitignore（版权素材只留本地）。OpenSpec 变更 `add-warship-gallery` 已归档（新规格 `warship-gallery` 4 条 + `warship-index` 1 条修改）。已随后提交 `6da95ee` 并推送、部署上线（`/warships/index.html` 与 `/warships/gallery/index.html` 均 200）。

- **2026-12-25 新增·环矛级重巡（共创特展）**：`exhibits/ring-lance/` 参考百大战舰 NO.042（Anonymous1793155488，亚洲舰队，TOP 10）官方三视图，程序化简化重制。六组部件（01 中央环阵 / 02 球形核心舱 / 03 前矛主炮组 / 04 球形贮舱群 / 05 聚合推进舱 / 06 散热稳定翼）；径向楔形剖视（`cut = cos(π·slice)`，HULL 网格按经度裁剪，内衬肋条 + 冷光导轨 + 刀口）；光矛充能（环节点/环光/脉冲环 → 矛尖光团 → 双层面光束，尾焰渐熄）；六套 solo 机位、五条拆解虚线、无外部资源 1.03 MB 单文件 + 内联天幕；31 项测试全绿。首页新增第 38 张卡片与「共创特展」标签（38 件、1 特展），JSON-LD 38 项、`sitemap.xml` 43 条。OpenSpec 变更 `add-ring-lance-exhibit` 已归档（新规格 `ring-lance-exhibit` 7 条 + `museum-hall` 1 条）。署名/免责：非原作者资产、非官方同人、非商业；`docs/` 官方三视图仅本地参考不上线。

## 七、待办与可继续方向

1. **搜索引擎收录**（离线已完成代码侧）：到 Google Search Console / Bing Webmaster / 百度搜索资源平台验证 `3body.nianan.site` 并提交 `https://3body.nianan.site/sitemap.xml`；如需 HTML 验证按平台给 `<meta name="…-site-verification">` 加到首页 `<head>`。
2. **方案 B**：抽 `shared/finish.mjs`（`lightField` / 菲涅尔 / `panelSeams` / `hashWindows` / 剖切宏 / `lining` 共享底座），现已有 9 件优化展品样本；可让剩余 28 件只换材质层。
3. **方案 C**：建筑/场景类改剖视语义——`tree-building`（分层展开）、`ring-city`（扇段开口）、`red-coast`（地质剖面增强）、`judgment-day`；可允许展品声明第二视图类型。
4. 其余候选（品质卡 10–12 分档）：`thought-stamp`（已有 `lining`，最接近达标）；场/天体类（`trisolar-system`、`cosmic-flicker`、`sophon`）效果开关当主角是合理设计，优先级低。
5. 可选：给 `deploy.sh` 增加 `robots.txt`/`sitemap.xml` 的线上 200 校验；补 `site.webmanifest` + 192/512 图标；为每件展品生成专属 OG 图（当前统一用首页封面）。

## 八、关键链接与文件速查

- 服务器入口配置：`/etc/caddy/Caddyfile`（改前先 `cp` 备份；`sudo -n caddy validate --config /etc/caddy/Caddyfile` → `sudo -n systemctl reload caddy`）
- 日期记录：`.workbuddy/memory/2026-12-24.md`（本地，不推送）
- 浏览器验证截图目录：`/tmp/museum-before/`、`/tmp/museum-after/`（临时，重跑 `shared/shoot.mjs` 可复现）
