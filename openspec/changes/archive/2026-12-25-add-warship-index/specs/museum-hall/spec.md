# Delta: museum-hall

## ADDED Requirements

### Requirement: 百大战舰图鉴入口
大厅首页 SHALL 提供通往 `warships/index.html`「百大战舰 · 3D 共创图鉴」的入口：宽屏顶部导航 MUST 包含「百大战舰」链接；「外部链接」区块 MUST 包含同名入口卡片（对移动端同样可用）；`sitemap.xml` MUST 收录该页面，`deploy.sh` MUST 将其纳入同步范围。

#### Scenario: 从首页进入百大战舰图鉴
- **WHEN** 访客在首页点击「外部链接」区块的「百大战舰 · 3D 共创图鉴」卡片（或宽屏导航中的「百大战舰」）
- **THEN** 打开 `warships/index.html`

#### Scenario: 图鉴页可被检索发布
- **WHEN** 检查 `sitemap.xml` 与 `deploy.sh`
- **THEN** sitemap 含 `https://3body.nianan.site/warships/index.html`，部署脚本同步 `warships` 目录
