# Spec Delta

## ADDED Requirements

### Requirement: 离线单文件交付
观测台 SHALL 以单个 HTML 文件 `exhibits/hunter-ship/index.html` 交付，所有脚本、样式与三维库都内嵌在文件中；该文件 MUST 能通过 `file://` 直接打开，且 MUST NOT 引用任何外部 `http`/`https` 资源。

#### Scenario: 构建产物不含外部资源
- **WHEN** 在 `exhibits/hunter-ship/` 运行 `npm run build`
- **THEN** 生成 `index.html`，文件中不存在 `src="http…"` 或 `href="http…"` 形式的外部资源引用

### Requirement: 六组可识别部件
模型 SHALL 由 6 组部件组成，按编号依次为：01 四面体舰壳、02 四人冬眠舱、03 聚变与低光速推进、04 曲率引擎、05 穿梭机对接口、06 监视与全景系统。每组 MUST 具备标题、来源标签、说明、注记与拆解位移。

#### Scenario: 部件目录完整
- **WHEN** 访客打开部件目录
- **THEN** 目录按 01 到 06 列出上述 6 组部件

### Requirement: 原著设定与同人推演分明
展品文案 SHALL 区分原著设定与同人推演：四面体外形、狭窄无装饰的内部、四人冬眠舱、曲率与聚变双动力、蓝色火焰、穿梭机对接、全景显示属于原著；喷管、对接环、传感器与曲率场核的外形 MUST 标注为同人推演。文案 MUST NOT 出现原著以外的尺寸数字，并 MUST 注明非官方同人作品。

#### Scenario: 非官方声明
- **WHEN** 访客打开观测说明
- **THEN** 说明列出原著依据与推演范围，并写明“非官方同人作品”

### Requirement: 四维剖视与结构拆解
四维剖视 SHALL 用竖直剖面沿 z 推进，50% 时穿过质心。被剖开的薄壳 MUST 露出内部冬眠舱等结构，实心切口 MUST 显示斜线剖面。剖面前方 MUST NOT 可拾取。拆解 100% 时 6 组部件 MUST 都能被射线选中。往复拆合剖切隔离后 MUST 无漂移。

#### Scenario: 剖开舰壳
- **WHEN** 剖切深度为 50%，一条射线正对质心
- **THEN** 未剖切时选中舰壳，剖切后不再被前半舰壳拦截

#### Scenario: 拆解后全部可拾取
- **WHEN** 拆解间距为 100%，用射线网格扫过画面
- **THEN** 01 至 06 每一组都至少被选中一次

### Requirement: 光墓开关
观测台 SHALL 提供专属开关「光墓」。开启后周围光线变暗，星光呈蓝红色调，聚变尾焰熄灭。特效网格 MUST NOT 可拾取。“减少动态效果”时画面 MUST 静止。

#### Scenario: 减少动态效果
- **WHEN** 系统开启“减少动态效果”且光墓处于开启状态
- **THEN** 不同时间点的特效状态完全相同

### Requirement: 多视口取景
在六种标准视口下，整体、剖视、拆解与单件视图中的模型 MUST 完整落在可视区域内。

#### Scenario: 手机竖屏
- **WHEN** 在 390×844 视口打开观测台
- **THEN** 模型完整可见
