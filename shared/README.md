# @three-body/shell · 共享观测台外壳

每件展品只需实现一个**展品适配器**，就能得到完整的观测台：整体、四维剖视、结构拆解、单件查看、专属开关、环境音、引线标注、键盘与触屏操作、离线单文件构建。参考实现：`exhibits/red-coast/`。

## 新展品接入步骤

1. 建目录 `exhibits/<名称>/`，`package.json`：

   ```json
   {
     "name": "<名称>-observatory", "version": "1.0.0", "private": true, "type": "module",
     "scripts": { "build": "node build.mjs", "test": "node --test test/*.test.mjs" },
     "dependencies": { "@three-body/shell": "1.0.0", "three": "0.180.0" }
   }
   ```

   然后在**仓库根目录**运行一次 `npm install`（workspaces，只装一份 three）。
2. `build.mjs`：

   ```js
   import { buildExhibit } from '@three-body/shell/build.mjs';
   await buildExhibit();                       // 有贴图时：buildExhibit({ assets: { SKY_PLATE: dataUrl } })
   ```

3. `src/exhibit.mjs` 默认导出适配器（见下）。顶层代码会在 Node 中执行（构建时读取文案），**不能访问 DOM**。
4. 可选 `src/exhibit.css`：追加在共享样式之后，用来定义夜空背景 `#sky` 与强调色 `--signal`。
5. `.gitignore` 写 `node_modules/`、`.cache/`、`.DS_Store`；构建产物 `index.html` 需要入库。

## 适配器接口

```js
export default {
  text,          // 页面与运行时文案，见下
  catalog,       // [{ digit: '01', title, tag: '原著设定' | '原著 / 推演' | '同人推演', detail, note }]
  createProbe,   // () => ({ root: Group, parts: Group[], pose(state), pick(raycaster) })
  frame,         // (area, mode, tall, solo, orientation?, { slice, spread, effect }?) => ({ q, scale, cx, cy, pivot })
  anchors: {
    center,      // Vector3，编号标注从这个点向外放射
    part: (id, groups, { mode, slice, spread, effect }) => Vector3 | null,  // 模型坐标中的编号锚点，外壳会加上 groups[id].position；返回 null 隐藏该编号
    exterior: [{ id, label, labelOn?, side: 'left' | 'right', point: Vector3 }]  // 整体视图外部标注，最多 2 个
  },
  effects,       // 可选：(probe, scene) => (v, { solo, mode, time, steady, q, camera, request }) => boolean | void；返回 true 时外壳续帧
  sound,         // 可选：{ tones: [[hz, amp], ...], wind?: { freq, q, gain }, chime: [6 个频率] }
  enterPart      // 可选：剖视/拆解中按回车默认选中的部件序号，默认 2
};
```

- `parts[i]` 与 `catalog[i]` 一一对应；部件网格的 `userData.index = i`。
- `pose(state)` 每帧调用，参数：`spread`、`slice`（0–1）、`effect`（专属开关 0–1 插值）、`time`（秒）、`steady`（减少动态效果）、`selected`、`hover`、`isolated`、`isolation`（0–1）。
  - 拆解：部件组只承载位移；单件隔离时其余部件缩小，`isolation > 0.997` 时隐藏。
  - `pose({})` 必须把所有节点恢复原位（用 `assertRoundTrip` 测试）。
- `pick(raycaster)` 返回部件序号或 -1，并且必须与画面一致：剖切掉的部分不可拾取。three 的 `Raycaster` 会递归命中部件组下的所有子网格，包括不可见的网格和挂在部件上的特效网格；特效网格请把 `raycast` 置空，并按 `visible` 过滤命中结果。
- `frame` 推荐直接返回 `fitBoxes(area, boxes, q, pivot, fit)`：`boxes` 为当前状态需要完整入镜的包围盒（拆解时加上位移），单件查看时 `pivot` 为该部件中心。

### `text`

```js
{
  title, description, icon,                  // icon 为 data URL
  dossier,                                   // 档案区无障碍名称，默认“<name>档案”
  eyebrow, name, english,                    // 整体视图的档案标题
  facts: [{ icon: 'length'|'clock'|'wave'|'pin', label, value, unit? }, { icon, label, effect: true }],
  archive, directoryNote, partWord,          // 目录小标题、副注、“部件”/“舱段”
  canvas: { whole, inside },                 // 画布无障碍标签
  hint: { whole, inside },                   // 底部提示，如“点击舰体拆解”“点击舱段查看”
  effect: { label, tipOff, tipOn, stateOff, stateOn, notifyOn, notifyOff, defaultOn? },  // defaultOn: true 时首屏开启
  about: { paragraphs: [...], credit },      // 观测说明弹窗；credit 需注明“非官方同人作品”
  sky                                        // 可选，夜空元素的原始 HTML，默认 <div id="sky" aria-hidden="true"></div>
}
```

## 工具

- 测试：`import { assertFramed, assertRoundTrip, VIEWPORTS } from '@three-body/shell/testing.mjs'`
  - `assertFramed(frame, extents, states)`：六种视口下检查模型不越界。
  - `assertRoundTrip(createProbe)`：往复拆合、剖切、隔离 4 次无漂移，节点可见性也须复原。
- 截图（在仓库根目录运行，自动起临时服务，默认模拟“减少动态效果”让过渡立即完成）：

  ```sh
  node shared/shoot.mjs exhibits/<名称> /tmp/whole.png
  node shared/shoot.mjs exhibits/<名称> /tmp/cut.png --do 2               # 按键 1/2/3 切换视图
  node shared/shoot.mjs exhibits/<名称> /tmp/fx.png --do "#field"         # 点击专属开关
  node shared/shoot.mjs exhibits/<名称> /tmp/solo.png --do "3,#part-list .row:nth-child(2),#solo"
  node shared/shoot.mjs exhibits/<名称> /tmp/phone.png --size 390x844
  node shared/shoot.mjs exhibits/<名称> /tmp/cut80.png --do "2,@80"       # 滑杆 80%
  ```

  页面有脚本或着色器错误时会打印出来并以退出码 1 结束。
