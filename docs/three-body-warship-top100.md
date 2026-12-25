# 三体 · 全球 3D 战舰共创计划｜百大战舰 Top 100 速查

> 整理日期：2026-12-24。资料来源：Tripo 官方百强名册页及其 `data.js`。仅做资料索引，作品版权归各自创作者与三体宇宙所有。

## 一、三个入口

| 用途 | 地址 |
|---|---|
| 活动主页（规则 / 舰队设定 / All Submissions / Fleet Rankings） | https://studio.tripo3d.ai/event/three-body-warship |
| **百强名册（100 件，含每件三视图）** | https://studio.tripo3d.ai/sitehost-event/three-body-winner |
| **单件 3D 模型（可在线旋转、看面数/标签）** | 68 位创作者作品的详情页，见下表；格式 `https://studio.tripo3d.ai/3d-model/<uuid>` |

- `studio.tripo3d.ai` 在部分网络环境会触发 Cloudflare 人机验证；同站 `.com` 镜像可直连：把域名换成 `studio.tripo3d.com` 即可（名册页：https://studio.tripo3d.com/sitehost-event/three-body-winner ）。
- 名册页源码中的 `data.js`（https://tripo-prod-static-pages.cdn.tripo3d.com/sitehost/published/3852a632-34b4-4693-92f2-9e21df052a1b/data.js ）包含全部 100 条记录：`no / kind / user / fleet / link / glb / cover / views`。

## 二、关键结论

- **100 件 = 32 位 Tripo Ambassador + 68 位创作者优质投稿**；三支舰队：亚洲舰队 38、北美舰队 15、欧洲舰队 15（Ambassador 32 件在数据里未标舰队）。
- **只有 68 位创作者的投稿有公开的 3D 模型详情页链接**（`link` 非空）；点开是可交互旋转的在线 3D 预览（如 NO.033 实测：1,904,145 三角面 / 988,163 顶点，带「三体 · 全球 3D 战舰共创计划」徽标、标签、输入图与提示词，页面有导出/3D 打印/分享入口，浏览无需登录、导出需账号）。
- **32 位 Ambassador 的作品在名册页只有三视图图片**，`link` 与 `glb` 字段均为空，没有公开模型页。
- 名册页本身**不是**可旋转 3D：`app.js` 里虽写好了 `<model-viewer>` 读 `glb` 的交互，但 100 条数据的 `glb` 字段全为空，所以页面只呈现 100 件 × 3 视角共 300 张三视图（实测 `img` 元素 372 个，其余为 logo / 图标）。
- **Top 10 已确认**（来自官方获奖海报 `docs/three-body-warship/event/winner-list-top100.png` 的「TOP 10」栏）：**NO.033–NO.042** 共 10 位创作者——NO.033 Anonymous1787920617、NO.034 leao、NO.035 Anonymous1792215505、NO.036 riki.cahelex、NO.037 桜木の枝、NO.038 foxx4ich、NO.039 ozkmhsb、NO.040 Anonymous1795361101、NO.041 h9j544yt4f、NO.042 Anonymous1793155488（全部是创作者优质投稿）。
- **本地素材库**：`docs/three-body-warship/`（100 件三视图 300 张、三舰队标识、获奖海报、活动规则摘录、manifest、技术与版权调研）；**仅供本地参考，不要直接上线**。
- 每件作品的三视图（webp）在 CDN，路径为：`https://tripo-prod-static-pages.cdn.tripo3d.com/sitehost/published/3852a632-34b4-4693-92f2-9e21df052a1b/assets/models/<文件名>-v{1,2,3}.webp`，例如 NO.001 → `002-v1.webp`。

## 三、三支舰队的官方设定摘要（来自活动页）

- **亚洲舰队**：细长、沿纵轴对称，圆形/球形/流线为主；中央大环 + 球核心舱 + 后部球形模块 + 前伸长矛；镜面银灰为主，陶瓷白与深灰功能面，红白识别条。代表色：红 / 白。
- **北美舰队**：三角、锐利棱角、硬切面；前部巨大细长楔形武器结构，强调进攻性与杀伤力；深蓝为主色。
- **欧洲舰队**：方块厚重装甲，黄 / 浅蓝点缀（如 Citadel 堡垒母舰）。

## 四、完整名册

### Tripo Ambassador 投稿作品（32 件，仅三视图）

| 编号 | 创作者 | 舰队 | 模型页 |
|---|---|---|---|
| NO.001 | Tony Jensen | — | —（仅名册三视图） |
| NO.002 | 墨龙道 | — | —（仅名册三视图） |
| NO.003 | Qi Zhang | — | —（仅名册三视图） |
| NO.004 | Team_Time Fragments | — | —（仅名册三视图） |
| NO.005 | YE233 | — | —（仅名册三视图） |
| NO.006 | Benjamin John Natividad | — | —（仅名册三视图） |
| NO.007 | Hassan Zayed | — | —（仅名册三视图） |
| NO.008 | KAT | — | —（仅名册三视图） |
| NO.009 | Krishna | — | —（仅名册三视图） |
| NO.010 | Gorgeousblox | — | —（仅名册三视图） |
| NO.011 | Naufaldi Rafif | — | —（仅名册三视图） |
| NO.012 | Rishua | — | —（仅名册三视图） |
| NO.013 | Ali Can Meydan | — | —（仅名册三视图） |
| NO.014 | Alex | — | —（仅名册三视图） |
| NO.015 | Sayuri Artsy | — | —（仅名册三视图） |
| NO.016 | Patrick Tian | — | —（仅名册三视图） |
| NO.017 | 沐阳 | — | —（仅名册三视图） |
| NO.018 | Chong-U | — | —（仅名册三视图） |
| NO.019 | Vedant W | — | —（仅名册三视图） |
| NO.020 | Ahmad Waqar | — | —（仅名册三视图） |
| NO.021 | 谢Bro | — | —（仅名册三视图） |
| NO.022 | Sujata | — | —（仅名册三视图） |
| NO.023 | 磨太太的w（秦天翼） | — | —（仅名册三视图） |
| NO.024 | george | — | —（仅名册三视图） |
| NO.025 | Albi - BigStepsMedia | — | —（仅名册三视图） |
| NO.026 | lifcc | — | —（仅名册三视图） |
| NO.027 | WEIJHIH CHENG | — | —（仅名册三视图） |
| NO.028 | 赤道逆流 | — | —（仅名册三视图） |
| NO.029 | aeonsparadise | — | —（仅名册三视图） |
| NO.030 | Unreal Sensei | — | —（仅名册三视图） |
| NO.031 | Andrew Perry | — | —（仅名册三视图） |
| NO.032 | @chazz_gold | — | —（仅名册三视图） |

### 创作者优质投稿（68 件，含 3D 模型页）

| 编号 | 创作者 | 舰队 | 3D 模型详情页 |
|---|---|---|---|
| NO.033 | Anonymous1787920617 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/cc6e1034-bf80-4074-b5ab-eb5d9a54e289) |
| NO.034 | leao | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/3d02a989-7564-4f7d-87fc-548942d6abbc) |
| NO.035 | Anonymous1792215505 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/19eb8421-e9e7-41f5-8dd9-191e83891d08) |
| NO.036 | riki.cahelex | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/b0c64dbb-1bea-4b2b-8d42-a5c10d36cc4c) |
| NO.037 | 桜木の枝 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/83da25e9-87cb-4eb7-93a2-8736327163b2) |
| NO.038 | foxx4ich | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/ffdd795b-a653-4b5f-be12-a06c87a664a8) |
| NO.039 | ozkmhsb | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/3ce2788b-f052-4dd0-ab08-355b4208c737) |
| NO.040 | Anonymous1795361101 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/bab2ea98-287f-43e2-b2a6-98730d27e520) |
| NO.041 | h9j544yt4f | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/b506b72d-fe1e-4f0a-8ec4-90cece3e8e8f) |
| NO.042 | Anonymous1793155488 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/2d8a0eaf-2967-44f6-b1b6-5e997d88a877) |
| NO.043 | tumblefatboy | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/fc281ef6-df24-496d-8433-5d2c4e336d05) |
| NO.044 | D_Fate | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/a95cf889-be92-4ed1-946b-723d877c8d2a) |
| NO.045 | Anonymous1782979740 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/af6d9aaa-f78d-44de-830b-19f2feb84244) |
| NO.046 | Kaesar3d | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/404fa5b1-117c-44cb-890b-2b9ec8756c46) |
| NO.047 | Klaus | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/efca285f-2452-4d68-bcec-6a372d6d01e4) |
| NO.048 | rene78634 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/e76b8a72-4a1d-48dd-b6f8-df119284522f) |
| NO.049 | SESCA508 | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/2a53d40c-fa38-4783-8c35-64f804e0100a) |
| NO.050 | Wolf_15 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/180bc7d9-5752-416e-878f-6496614fd1c2) |
| NO.051 | Anonymous1776469508 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/0c61d8c5-f0f5-44a0-b613-4e31d4536088) |
| NO.052 | ahmed14456 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/3b6d3914-0dbc-4c65-8da6-7bf97c4737f3) |
| NO.053 | 猪哥握龙 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/2ee7035e-9b10-43a1-a2f0-16e4ff2092d4) |
| NO.054 | zzzzyyyy | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/c3e97f48-0172-414d-a483-9ccce327c1c6) |
| NO.055 | tahi4 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/a0aeceee-81d8-4803-817b-1c438bb2bb81) |
| NO.056 | mitchelq | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/403a3f4c-1d96-4e05-a1d4-5683aabd0468) |
| NO.057 | cpt.james.tiberious.kirk | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/efc27828-3e20-4f6c-9fc8-c441454e5893) |
| NO.058 | mindatitsbig | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/a6f162cb-ef8a-42cd-a27b-5cd9f4b3d48d) |
| NO.059 | fransicfxus | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/692261d6-d387-43fb-b67d-dbe548e0938b) |
| NO.060 | Zeedney | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/fed9c935-7e73-4029-b661-61507bdade2a) |
| NO.061 | ICE | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/16481580-d2ce-4aa8-9e29-8673d7d6b35a) |
| NO.062 | steve.idealcs | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/563e3b1e-a5ff-44ba-95e7-4405cc1f1b58) |
| NO.063 | benji.mcdaniel | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/2e16a94b-0f09-4862-87f7-0694775671e0) |
| NO.064 | Anonymous1789958911 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/ab28fb79-db49-418d-9315-15bbb2dd9006) |
| NO.065 | RMG143 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/cc0ddf7a-5644-49e4-9a7e-5f1b06379d4f) |
| NO.066 | Anonymous1775101504 | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/222396b1-e171-4956-b57b-c73b92b9fb4c) |
| NO.067 | Dopersurf | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/c98352de-68e0-4da1-bb3c-3d631555cf0f) |
| NO.068 | Anonymous1776669678 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/c3774d20-7439-4eb0-b671-7e6353ca999d) |
| NO.069 | チビクロ | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/6de752a8-b92f-4501-89cb-9e4688f1c0ec) |
| NO.070 | ohhhhhhh | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/e0e776da-b037-46a6-ac72-30b41667c139) |
| NO.071 | Cadavrex | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/6296de7b-bbba-40cc-8f18-44938e9196de) |
| NO.072 | Khitan. | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/75ad9e92-72f9-4817-a9b6-bdb6b3fc6f87) |
| NO.073 | Anonymous1785489695 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/a3b25c1e-bddc-4a3f-8366-42b5c109ec1c) |
| NO.074 | oaklandstudios4fun | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/b130796c-a7d8-4a37-a977-29d0d852d384) |
| NO.075 | MONOxID | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/e220677c-c96d-4543-99d3-919d2dca3fb4) |
| NO.076 | Saiya_Saiya | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/e7a41f4e-800e-4a11-97fb-6c708881ca61) |
| NO.077 | 疯狂的制帽匠 | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/96e83333-9909-459b-831c-b1b675cc995e) |
| NO.078 | 夜染苒 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/ec59365c-62d6-42f9-af06-6e10a636275d) |
| NO.079 | Anonymous1795339820 | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/7c9da1e8-7b96-4d05-9b0b-c8c1c6a473c7) |
| NO.080 | Anonymous1787925389 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/2f8a46e0-f7be-47ce-b83f-e6512982015f) |
| NO.081 | Anonymous1794639119 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/9b586557-1515-4568-8b87-01b1aaad4aee) |
| NO.082 | cgicalligraphy | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/72a54cfa-ad54-4164-95fe-116c82b790f5) |
| NO.083 | macrodose.ai | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/bca2a347-ac86-4c08-b3fb-6ec5c1edcbd4) |
| NO.084 | Nekrishi | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/0ef7f3dd-49be-4f92-81ef-e7086bbd9a49) |
| NO.085 | josh.jstm | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/1ff7ed61-6781-47e5-bd98-ef31f4263821) |
| NO.086 | madhatter8108 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/845d31f9-3bfd-48cc-9841-b7d803073922) |
| NO.087 | MONSTER MAKER | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/64910e14-c092-47dc-9e14-9550f90317fc) |
| NO.088 | Anonymous1794036659 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/9da5148c-0af5-4ca6-8bca-011526a4a6bf) |
| NO.089 | Dxtech909 | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/dc1161d0-88c9-4599-a000-e4ed04419952) |
| NO.090 | Happy Accident | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/cf56a973-ba0d-48ca-953f-b36698a03b1f) |
| NO.091 | Banana | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/4cd5b274-f24d-4245-98ee-48ca96f40683) |
| NO.092 | njosi82 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/6bd9ba10-c5bc-460d-bf77-6417efd2dc4b) |
| NO.093 | Nicnameという者 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/8ea59580-53a1-40db-be5c-a4c1de3b8246) |
| NO.094 | 空猫猫 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/ca95e7b1-233d-4a3f-a0d8-9e374b81e71c) |
| NO.095 | 김김김 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/36338c01-8c37-4625-8c13-7ad949cc5fa6) |
| NO.096 | courtdad04 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/f512dab1-e14c-438e-bc4e-fd259a9cd3be) |
| NO.097 | Sr_Unreal_Studio | 欧洲舰队 | [打开 3D 模型](https://studio.tripo3d.ai/3d-model/42b2ecd1-3a11-405e-a2a9-27a9bfa8d690) |
| NO.098 | DnD | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/f2729ad7-d3f6-4936-8b05-014879c5e50d) |
| NO.099 | Anonymous1793033702 | 亚洲舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/9139bfae-252f-4405-b1e1-e327b50f861e) |
| NO.100 | Anonymous1792991030 | 北美舰队 | [打开 3D 模型](https://studio.tripo3d.com/3d-model/cc70a6c3-8512-4349-819f-f2b249dca7eb) |

## 五、实拍对照

- 名册页截图：`/tmp/tripo-winner-com.png`（2026-12-24，`studio.tripo3d.com` 镜像）。
- 单件模型页截图：`/tmp/tripo-model-com.png`（NO.033，`/3d-model/cc6e1034-bf80-4074-b5ab-eb5d9a54e289`）。
