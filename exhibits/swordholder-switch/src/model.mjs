import { Box3, Group, Matrix4, Mesh, Vector3 } from 'three';
import { door, grip, hall, holo, lid, pedestal, wall } from './components.mjs';
import { optics } from './optics.mjs';
import { COVER } from './layout.mjs';

export const catalog = [
  {
    title: '红色开关', tag: '原著 / 推演', digit: '01', travel: [0, 0.4, 0],
    detail: '引力波宇宙广播的启动开关，被视为执剑人手中的剑柄：一根红色的条状物，形状也确实像剑柄，身上有四个按钮，其中一个位于顶端。为防止误触，按钮要用很大的力气按下，还必须按一定顺序按动才会生效。罗辑握着它坚守了五十四年，交接时用双手递给程心；接手的执剑人即使睡觉也要把它放在枕边。',
    note: '颜色、条状外形、四个按钮（一个在顶端）与防误触设计出自原著；八棱握把、护手凸缘与内部的按键柱、电路板为同人推演。为便于观看，开关在展台中被大幅放大。'
  },
  {
    title: '开关座与护盖', tag: '同人推演', digit: '02', travel: [0, 0, 0],
    detail: '原著中的开关是手持的，并没有固定的底座。这里设想在罗辑盘坐的大厅正中立一座八棱立柱，开关不在手中时卧在托架的夹轨里，上方罩一只带铰链的透明护盖。开启「最后十分钟」后，护盖会缓缓掀起。',
    note: '整件为同人推演，用来表现“为防止意外启动”的保护机构；原著写的防护措施只有按键力度与按动顺序。'
  },
  {
    title: '全息按钮 1–5', tag: '原著 / 推演', digit: '03', travel: [-0.18, 0.2, 0.1],
    detail: '最高警报响起时，程心身边浮现出 1 到 5 五个悬浮数字，发着幽幽的绿光。点击任何一个，空中都会弹出相应的情报窗口，信息来自监视地球周围太空的预警系统，经舰队总参谋部分析后转给执剑人。程心一个也没有点开——她已经不需要更多信息了。',
    note: '五个绿色悬浮数字出自原著；七段数码字形、弧形排列与地面投影台为同人推演。'
  },
  {
    title: '弧形白墙', tag: '原著 / 推演', digit: '04', travel: [0, 0, -0.38],
    detail: '半圆形大厅迎面是一堵半弧形的白墙，表面有些半透明，像冰做的。罗辑面对它盘坐了五十四年，逼视着四光年外的世界；最高警报时整面墙变成红色，白色大字一行行报出水滴的距离与到达时间。原著写道：如果面壁十年可以破壁，那这堵白墙已经破了五次。',
    note: '弧形、白色、半透明如冰与警报时变红出自原著；墙面的时钟与倒计时版式、墙顶警示灯和墙外冷却管为同人推演（原著提到中心有一套强大的冷却系统，但未描写其形态）。'
  },
  {
    title: '黑色钢门', tag: '原著 / 推演', digit: '05', travel: [0, 0, 0.42],
    detail: '走出电梯迎面是一扇黑色钢门，门上用白色大字写着控制中心的正式名称“引力波宇宙广播系统零号控制站”，并镶嵌联合国与太阳系舰队的徽标。这道门有一米多厚，开合时发出低沉的隆隆声；钢门在程心身后合拢的那一刻，她以前的人生被关在了门外。',
    note: '黑色、白字门额、两枚徽标与“一米多厚”出自原著；横向滑开的轨道、门框、门顶警示灯以及抽象化的字块与徽标图案为同人推演。'
  },
  {
    title: '半圆大厅与岩基', tag: '原著 / 推演', digit: '06', travel: [0, 0, 0],
    detail: '威慑控制中心位于地下四十五千米，已经穿过地壳进入地幔，周围是坚固的橄榄岩。半圆形大厅的地板与顶板都是洁净的白色，空旷得像一只缺了瞳仁的眼球。设计时罗辑只留下一句话：像坟墓一样简洁。地板正中的细环标出他盘坐的位置。',
    note: '地下深度、地幔橄榄岩、半圆形白色大厅出自原著；为看清厅内，模型揭去了顶板；岩基分层、细环标记与整体比例为同人推演。'
  }
];

const builders = [grip, pedestal, holo, wall, door, hall];
export const PEDESTAL_INDEX = 1;

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.12 - slice * 2.24;
}

function hinge(angle) {
  return new Matrix4().makeRotationZ(angle).setPosition(COVER.hingeX, COVER.hingeY, COVER.hingeZ);
}

// Assembled bounding boxes, built once and shared by framing. The cradle box
// includes the lid both closed and fully open.
let assembled;
export function bounds() {
  if (!assembled) {
    const { glass, frame } = lid();
    assembled = builders.map((build, i) => {
      const geometry = build();
      geometry.computeBoundingBox();
      const box = geometry.boundingBox.clone();
      if (i === PEDESTAL_INDEX) {
        for (const g of [glass, frame]) {
          g.computeBoundingBox();
          for (const angle of [0, COVER.open]) box.union(g.boundingBox.clone().applyMatrix4(hinge(angle)));
        }
      }
      return box;
    });
  }
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = bounds().map(box => box.clone());
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const look = finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    part.userData.looks = [look];
    part.userData.center = boxes[i].getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    root.add(part);
    return part;
  });

  const cradle = parts[PEDESTAL_INDEX];
  const lidGroup = new Group();
  lidGroup.name = '护盖';
  lidGroup.position.set(COVER.hingeX, COVER.hingeY, COVER.hingeZ);
  lidGroup.updateMatrix();
  const { glass, frame } = lid();
  const frameLook = finishes.material({ place: lidGroup.matrix });
  const glassLook = finishes.material({ alpha: 0.22, place: lidGroup.matrix });
  const frameMesh = new Mesh(frame, frameLook);
  const glassMesh = new Mesh(glass, glassLook);
  glassMesh.renderOrder = 3;
  for (const mesh of [frameMesh, glassMesh]) {
    mesh.userData.index = PEDESTAL_INDEX;
    lidGroup.add(mesh);
  }
  cradle.add(lidGroup);
  cradle.userData.looks.push(frameLook, glassLook);

  let onset = null;
  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.alarm.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutX.value = cutFor(slice);
    if (effect > 0.001) onset ??= time;
    else onset = null;
    const lift = steady ? effect : effect * Math.min(1, Math.max(0, (time - (onset ?? time)) / 2.6));
    const eased = lift * lift * (3 - 2 * lift);
    lidGroup.rotation.z = eased > 0 ? COVER.open * eased : 0;
    lidGroup.updateMatrix();
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  // Only part meshes carry userData.index; effect meshes are skipped, as are
  // hits beyond the section plane measured in the part's own coordinates.
  const local = new Vector3();
  function pick(ray) {
    const cut = finishes.cutX.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (cut < 8 && parts[index].worldToLocal(local.copy(hit.point)).x > cut + 1e-5) continue;
      return index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutX, lid: lidGroup, finishes };
}
