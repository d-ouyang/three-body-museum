## 1. 工程骨架

- [x] 1.1 新建 `story/` 工作区：`src/schema.mjs`（纪元、叙事线、校验、排序）、`src/merge.mjs`、`build.mjs`、`test/story.test.mjs`
- [x] 1.2 根 `package.json` workspaces 增加 `story`

## 2. 分片数据

- [x] 2.1 `fragments/book1.json`：《三体》全书节点、人物、关系
- [x] 2.2 `fragments/book2.json`：《黑暗森林》全书节点、人物、关系
- [x] 2.3 `fragments/book3a.json`：《死神永生》序至第三部
- [x] 2.4 `fragments/book3b.json`：《死神永生》第四部至第六部

## 3. 合并与复核

- [x] 3.1 合并四个分片，校验通过（含 `SANTI_SOURCE` 原句逐字核对）
- [x] 3.2 复核跨分片的人物信息与同年事件顺序，附录条目全部覆盖（《球状闪电》除外）
- [x] 3.3 根目录 `npm test`、`npm run build` 通过，`openspec validate add-story-timeline-data --strict` 通过
