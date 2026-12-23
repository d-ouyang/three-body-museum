## Context

原文为本地文件 `/Users/ouyangding/Desktop/蒸馏/md/三体全集.md`（26949 行），三部书的行号范围：

| 书 | 行号 |
|---|---|
| 1《三体》 | 1–5852 |
| 2《黑暗森林》 | 5853–16021 |
| 3《死神永生》 | 16022–26435 |

第 26436 行起是官方附录“地球往事系列时间线”，红色（`#E95464`）条目属于《球状闪电》，剔除。

## Goals / Non-Goals

- Goals：颗粒度约 250–300 个节点的剧情数据、人物表与关系表；可合并、可校验、可排序。
- Non-Goals：界面、壁纸、视频；对原文做完整收录。

## Decisions

### 分片与合并
四个分片并行产出，各写各的文件，最后由 `story/build.mjs` 合并：

| 分片 | 范围 |
|---|---|
| `fragments/book1.json` | 《三体》全书 |
| `fragments/book2.json` | 《黑暗森林》全书 |
| `fragments/book3a.json` | 《死神永生》序至第三部（16022–23047） |
| `fragments/book3b.json` | 《死神永生》第四部至第六部（23048–26435） |

分片格式：`{ "nodes": [...], "characters": [...], "relations": [...] }`。每个分片自成一体：分片内引用的人物都要在本分片的 `characters` 中定义，关系的起止节点只引用本分片的节点。人物按 id 合并（标量取先出现的值，列表取并集），关系按“双方 + 类型”去重。

### 节点字段

```json
{
  "id": "b1-red-coast-send",
  "era": "golden",
  "time": { "label": "1971年秋", "year": 1971, "month": 9, "approx": true },
  "seq": 0,
  "title": "向太阳发射信号",
  "summary": "自写剧情概述，40–260 字。",
  "weight": 3,
  "form": "both",
  "storylines": ["red-coast"],
  "characters": ["ye-wenjie"],
  "places": ["红岸基地"],
  "exhibits": ["red-coast"],
  "candidates": [],
  "source": { "book": 1, "chapter": "23. 红岸之六", "lines": [3982, 4091] },
  "quotes": [{ "text": "原文短句", "line": 4050 }],
  "appendix": true,
  "media": { "wallpaper": null, "video": null }
}
```

- `era`：`magic`、`golden`、`crisis`、`deterrence`、`post-deterrence`、`broadcast`、`bunker`、`galaxy`、`black-domain`、`universe-647`、`beyond`。`magic`/`golden` 的 `year` 用公元年，其余用纪元内年份；“危机纪元元年”记作 0；“威慑后第 N 天”记作 `year: 0, day: N`；无法确定时省略 `year` 并用 `seq` 排序。
- `time.clock` 形如 `16:17:34`，只在原文给出时填写。
- `weight`：3 = 全书转折级名场面，2 = 重要情节，1 = 补充细节。
- `form`：实物、舰船、装置为主的节点用 `3d` 或 `both`；情绪、思想、对白为主的节点用 `wallpaper`。
- `id`：按分片用 `b1-`、`b2-`、`b3a-`、`b3b-` 前缀，加小写拼音或英文短词，短横线连接。
- `appendix`：节点直接对应附录条目时为 `true`。

### 叙事线
`red-coast`、`present`、`game`、`trisolaris`、`eto`、`wallfacer`、`fleet`、`staircase`、`cheng-xin`、`deterrence`、`starships`、`bunker`、`cosmos`（名称见 `story/src/schema.mjs`）。

### 人物
```json
{ "id": "cheng-xin", "name": "程心", "aliases": [], "faction": "人类", "born": { "era": "golden", "year": 1986 },
  "died": null, "hibernations": [{ "from": { "era": "crisis", "year": 7 }, "to": { "era": "deterrence", "year": 61 } }],
  "summary": "一句话介绍" }
```
人物 id 统一用拼音（外国人用英文姓），以下为约定好的 id，分片中 MUST 沿用：
`ye-wenjie` 叶文洁、`ye-zhetai` 叶哲泰、`ye-wenxue` 叶文雪、`shao-lin` 绍琳、`yang-weining` 杨卫宁、`lei-zhicheng` 雷志成、`bai-mulin` 白沐霖、`yang-dong` 杨冬、`wang-miao` 汪淼、`shi-qiang` 史强、`ding-yi` 丁仪、`chang-weisi` 常伟思、`shen-yufei` 申玉菲、`wei-cheng` 魏成、`pan-han` 潘寒、`evans` 迈克·伊文斯、`trisolaris-monitor` 1379号监听员、`sophon` 智子、`luo-ji` 罗辑、`zhuang-yan` 庄颜、`zhang-beihai` 章北海、`wu-yue` 吴岳、`tyler` 泰勒、`rey-diaz` 雷迪亚兹、`hines` 希恩斯、`keiko-yamasuki` 山杉惠子、`say` 萨伊、`shi-xiaoming` 史晓明、`dongfang-yanxu` 东方延绪、`cheng-xin` 程心、`yun-tianming` 云天明、`thomas-wade` 托马斯·维德、`aa` 艾AA、`guan-yifan` 关一帆、`chu-yan` 褚岩、`bai-ice` 白Ice、`singer` 歌者、`dioenna` 狄奥伦娜。

### 关系
```json
{ "a": "ye-wenjie", "b": "yang-dong", "type": "family", "label": "母女",
  "since": { "node": "b1-..." }, "until": { "node": "b1-yang-dong-suicide" }, "note": "可选" }
```
`type` 取 `family`、`love`、`mentor`、`ally`、`rival`、`colleague`、`other`。

### 原文与版权
仓库公开。每个节点至多 2 条原句、每条不超过 60 字；完整段落按 `source.lines` 从本地全集读取，不入库。原句必须是该行原文中的连续子串（不含 HTML 标记）。

## Risks / Trade-offs

- 原著纪年本身有不一致（如危机纪元起点写作 201X 年），排序以“纪元 → 纪元内时间”为准，不换算公元。
- 跨分片的同年事件（如《黑暗森林》与《死神永生》第一部都写到危机纪元 3–8 年）靠 `month`/`seq` 排序，合并后人工复核。
