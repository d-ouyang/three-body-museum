## 1. 主时间线界面
- [x] 1.1 实现 `story/index.html`：可缩放纪元星图（Canvas）、叙事线并行视图、筛选与搜索、右侧节点详情抽屉（含 3D 展品直达与壁纸/视频预留位）

## 2. 人物关系与冬眠生命线
- [x] 2.1 实现 `story/relations.html`：底部时间轴滑块联动、动态关系网络、冬眠生命线视图与人物档案抽屉

## 3. 大厅接入与验证
- [x] 3.1 更新 `index.html` 加入剧情时间线与人物关系图入口
- [x] 3.2 用 `node shared/shoot.mjs` 截取新页面，目视检查无报错
- [x] 3.3 运行 `openspec validate add-story-timeline-ui --strict` 与根 `npm test`
