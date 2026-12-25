# Delta: museum-hall

## ADDED Requirements

### Requirement: 环矛级重巡展品入口与计数同步
大厅首页 SHALL 在展厅列表中加入第 38 件展品「环矛级重巡」，所属分组 MUST 为新增的「共创特展」（`data-era="special"`），并新增同名筛选标签。全部展品数 MUST 为 38；选中「共创特展」时 MUST 只显示该 1 张卡片、总数徽标显示「1 件展品」且 URL 写入 `era=special`。页面 description 与 JSON-LD `CollectionPage/ItemList` MUST 更新为 38 件（position 1–38，末项为环矛级重巡）；`sitemap.xml` MUST 收录 `https://3body.nianan.site/exhibits/ring-lance/index.html` 且总条目为 43 条。既有五个分组名称与其它展品卡片 MUST NOT 被移除或改写。

#### Scenario: 首页计数与标签
- **WHEN** 读取首页展品卡片与时代标签
- **THEN** 共 38 张卡片，标签依次为 全部 38 / 地球时代 11 / 危机纪元 11 / 威慑纪元 7 / 掩体与银河纪元 8 / 共创特展 1，徽标显示「38 件展品」

#### Scenario: 筛选共创特展
- **WHEN** 点击「共创特展」标签
- **THEN** 仅显示「环矛级重巡」一张卡片，徽标显示「1 件展品」，地址为 `?era=special`，占位卡不显示

#### Scenario: JSON-LD 与 sitemap
- **WHEN** 解析首页 JSON-LD 与 `sitemap.xml`
- **THEN** `numberOfItems` 为 38 且第 38 项为环矛级重巡 URL；sitemap 共 43 条且包含该 URL

#### Scenario: 卡片进入展品
- **WHEN** 点击「环矛级重巡」卡片
- **THEN** 打开 `exhibits/ring-lance/index.html` 观测台页面
