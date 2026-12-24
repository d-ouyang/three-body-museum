# Delta: museum-hall

## ADDED Requirements

### Requirement: 首页螺旋光带背景
大厅首页 SHALL 以全屏 WebGL2 螺旋光带（LineSpiral）作为背景，光带配色取自站点色板（浅蓝、青色与深蓝），并在首屏文字下方提供柔和暗幕以保证可读性。背景 MUST NOT 拦截页面点击，MUST 在全屏范围内展示且不产生横向滚动。

#### Scenario: 首屏背景渲染
- **WHEN** 访客在支持 WebGL2 的浏览器打开大厅首页
- **THEN** 能看到围绕首屏中心旋转推进的蓝色螺旋光带，标题与说明文字清晰可读

#### Scenario: 背景不遮挡交互
- **WHEN** 访客点击导航、展厅卡片或时代筛选标签
- **THEN** 点击照常生效，背景不拦截事件

#### Scenario: WebGL2 不可用时降级
- **WHEN** 浏览器不支持 WebGL2 或创建上下文失败
- **THEN** 页面保留原有 CSS 星空渐变作为背景，页面其余功能正常

#### Scenario: 减少动态效果
- **WHEN** 系统开启“减少动态效果”偏好
- **THEN** 背景只呈现一帧静态螺旋光带，不持续运动

### Requirement: 顶部导航入口
顶部导航 SHALL 提供剧情时间线、人物关系图、展厅与三体官网四个入口，且 MUST NOT 再包含“外部链接”锚点入口。三体官网入口 MUST 在新窗口打开。

#### Scenario: 导航入口清单
- **WHEN** 访客查看顶部导航
- **THEN** 依次看到剧情时间线、人物关系图、展厅与三体官网，不再出现“外部链接”

#### Scenario: 打开官网
- **WHEN** 访客点击导航中的“三体官网”
- **THEN** 在新窗口打开 `https://www.3body.com/`
