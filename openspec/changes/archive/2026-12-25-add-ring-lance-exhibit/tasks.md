# Tasks: add-ring-lance-exhibit

## 1. 建模与素材

- [x] 1.1 选定 NO.042（Anonymous1793155488，亚洲舰队，TOP 10）为参考，记录署名与边界
- [x] 1.2 编写 `layout.mjs` 与 `components.mjs`：环阵、核心舱、前矛、贮舱群、推进舱、稳定翼六组几何
- [x] 1.3 烘焙离线天幕 `sky.mjs`、构建脚本 `build.mjs`、样式 `exhibit.css`、包配置
- [x] 1.4 反射光场 / 菲涅尔 / 径向楔形剖切 / 内衬与刀口着色器 `optics.mjs`

## 2. 交互与特效

- [x] 2.1 六组拆解位移、五条引导虚线、单件隔离与拾取（与剖切窗口一致）
- [x] 2.2 光矛充能特效：尾焰、环光、脉冲环、矛尖光团、双层面光束；时序与减少动态效果
- [x] 2.3 六组专属 solo 机位与 pivot；六视口取景不越界

## 3. 接入与规格

- [x] 3.1 首页新增第 38 张卡片与「共创特展」时代分组；description / JSON-LD 更新
- [x] 3.2 `sitemap.xml` 新增展品 URL（42→43 条）
- [x] 3.3 新增 OpenSpec 展品规格与 museum-hall 入口增量，`--strict` 校验并归档
- [x] 3.4 更新 `docs/HANDOFF.md`

## 4. 验收

- [x] 4.1 `npm test --workspace=exhibits/ring-lance`：31 项全绿
- [x] 4.2 无头截图核对：整体、剖视、拆解、充能、剖视+充能、单件（环/矛/推进/翼）、手机整体/剖视
- [x] 4.3 无头 CDP 实测：标题/事实条、模式切换、目录详情、选择与单件、手机无横向溢出、零控制台错误
- [x] 4.4 首页 38 卡、共创特展筛选 1 件、JSON-LD 38 项、sitemap 43 条且 ring-lance 200
