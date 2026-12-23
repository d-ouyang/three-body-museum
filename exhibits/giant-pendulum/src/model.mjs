import { Box3, Group, Mesh, Vector3 } from 'three';
import {
  LEVER, bridge, lever, pendulum, plinth, stoneBob, stoneFrame, sweepBox, towers, winch
} from './components.mjs';
import { AMPLITUDE, PIVOT, STONE } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '全金属双塔', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '游戏第 192 号文明在联合国大厦后面重建了伏羲式的巨摆，但外形已经现代化：撑起天桥的两座高塔是全金属结构，每一座都有埃菲尔铁塔那么高。朝歌的巨摆则是架在两座细高石塔之间的。',
    note: '原著只给出“全金属”和“与埃菲尔铁塔等高”的对比。外凸的格构塔腿、塔脚拱券、观景平台和塔顶机房为同人推演。'
  },
  {
    title: '天桥与摆轴', tag: '原著 / 推演', digit: '02', travel: [0, 0.55, 0],
    detail: '原著中，巨摆的摆锤总是吊在两座高塔之间的天桥上——朝歌的石摆如此，纪念碑也是如此。天桥是整座单摆唯一的支点，摆锤的全部重量都经由它传给双塔。',
    note: '箱形桁架、桥面护栏，以及两块吊板夹住一根水平摆轴的支座构造，均为同人推演。'
  },
  {
    title: '镜面摆锤与悬缆', tag: '原著设定', digit: '03', travel: [0, 0.1, 1.05],
    detail: '摆锤是金属的，呈流线型，表面是光滑的电镀镜面，从地面看足有一艘潜水艇那么大。高强度材料让悬吊它的线缆只剩很细的一根，几乎看不见，摆锤仿佛空悬在两塔之间。它像一面变形的镜子映着周围的一切，巨月升起时，银色的月影在它表面蠕动。',
    note: '外形与镜面为原著设定；剖开后的配重核、隔框和中心拉杆为同人推演。可以开启左下角的「摆动」。'
  },
  {
    title: '高架绞车', tag: '原著 / 推演', digit: '04', travel: [0, 0, -0.65],
    detail: '启动仪式上，旁边一座高架绞车用一根细缆把摆锤斜拉向高处的释放位置，发出“轧轧”的声响。随着一声“单摆启动”，绞车松开细缆，摆锤沿平滑的弧线无声地滑落，在最低点冲破空气发出浑厚的风声，再升到另一侧同样的高度。',
    note: '原著只写到“高架绞车”和“细缆”。格构塔身、绞车房、卷筒、吊臂与吊钩的造型为同人推演。'
  },
  {
    title: '纪念碑基座与动力开关', tag: '原著 / 推演', digit: '05', travel: [0, -0.5, 0],
    detail: '巨摆纪念碑是游戏中少数在三体世界真实存在的事物。叶文洁的回复传来后，元首在乱纪元的寒冷中召集执政官会议，走上巨摆的基座扳下一个红色开关，关闭了巨摆的动力电源——它是用来给上帝催眠的，而现在上帝醒着反倒更有利。',
    note: '基座、红色开关与“动力电源”为原著设定；台阶、观测平台、刻度带，以及机房里在摆锤经过最低点时补充能量的电磁线圈和储能柜，均为同人推演。'
  },
  {
    title: '朝歌石摆对照模型', tag: '原著 / 推演', digit: '06', travel: [-0.35, 0, 0.55],
    detail: '汪淼第一次进入《三体》时，朝歌大地上竖立着一座座几十米高的石摆：巨石摆锤被一大束绳索吊在两座细高石塔间的天桥上，身穿盔甲的士兵合着号子拉动绳索维持摆动，所有巨摆同步摆动。这是伏羲的主意——他认为太阳神睡着时才是恒纪元，大摆能为它催眠。',
    note: '石塔、天桥、绳索与巨石为原著设定；把它做成缩比模型摆在纪念碑旁对照，以及石塔分层砌筑的样式，为同人推演。开启「摆动」时它与巨摆同步。'
  }
];

// 每组部件由若干网格组成；swing 给出摆动轴的 (y, z)，lever 为开关拨杆。
const builders = [
  () => [{ geometry: towers() }],
  () => [{ geometry: bridge() }],
  () => [{ geometry: pendulum(), swing: [PIVOT.y, 0] }],
  () => [{ geometry: winch() }],
  () => [{ geometry: plinth() }, { geometry: lever(), lever: true }],
  () => [{ geometry: stoneFrame() }, { geometry: stoneBob(), swing: [STONE.pivot, STONE.z] }]
];

// 剖切面沿 x 轴自右塔外侧推向左塔外侧，50% 时恰好经过摆动平面。
export const CUT_SPAN = 1.55;
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : CUT_SPAN - slice * CUT_SPAN * 2;
}

// 物理单摆：周期随巨月引力缓慢起伏；减少动态效果时停在绞车一侧的释放位置。
const OMEGA = Math.PI * 2 / 6.4, MOON = Math.PI * 2 / 48, PULL = 0.35;
export function swing(effect = 0, time = 0, steady = false) {
  if (effect < 1e-4) return { angle: 0, velocity: 0 };
  if (steady) return { angle: AMPLITUDE * effect, velocity: 0 };
  const phase = OMEGA * (time + PULL / (2 * MOON) * Math.sin(MOON * time));
  const rate = OMEGA * (1 + PULL / 2 * Math.cos(MOON * time));
  return { angle: AMPLITUDE * effect * Math.cos(phase), velocity: -AMPLITUDE * effect * rate * Math.sin(phase) };
}

// 摆锤经过最低点时线圈最亮。
export function driveFor(effect, angle, steady) {
  if (effect < 1e-4) return 0;
  return effect * (steady ? 0.35 : 0.22 + 0.78 * Math.exp(-Math.pow(angle / 0.16, 2)));
}

function measure(build) {
  const rest = new Box3(), swept = new Box3();
  for (const piece of build()) {
    piece.geometry.computeBoundingBox();
    const box = piece.geometry.boundingBox;
    rest.union(box);
    swept.union(piece.swing ? sweepBox(box, piece.swing[0], piece.swing[1]) : box);
    piece.geometry.dispose();
  }
  return { rest, swept };
}

// 静止与摆动两种状态下的部件包围盒，只构建一次，供取景使用。
let assembled;
export function bounds(moving = false) {
  assembled ??= builders.map(measure);
  return assembled.map(b => (moving ? b.swept : b.rest));
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const swingers = [];
  let switchArm;
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const look = finishes.material();
    const box = new Box3();
    for (const piece of build()) {
      const body = new Mesh(piece.geometry, look);
      body.userData.index = i;
      piece.geometry.computeBoundingBox();
      box.union(piece.geometry.boundingBox);
      if (piece.swing || piece.lever) {
        const holder = new Group();
        const at = piece.lever ? new Vector3(...LEVER.at) : new Vector3(0, piece.swing[0], piece.swing[1]);
        holder.position.copy(at);
        body.position.copy(at).negate();
        holder.add(body);
        part.add(holder);
        if (piece.swing) swingers.push(holder);
        else switchArm = holder;
        if (i === 2) part.userData.swing = holder;
      } else {
        part.add(body);
      }
    }
    part.userData.looks = [look];
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  const test = new Vector3();
  let angle = 0, velocity = 0;

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const calm = isolated === -1 ? 1 : 1 - isolation;
    ({ angle, velocity } = swing(effect, time, steady));
    angle *= calm;
    velocity *= calm;
    for (const holder of swingers) holder.rotation.x = angle;
    switchArm.rotation.x = effect > 0.5 ? LEVER.on : LEVER.off;
    finishes.drive.value = driveFor(effect, angle, steady) * calm;
    finishes.steady.value = steady ? 1 : 0;
    finishes.clock.value = steady ? 0 : time;
    const cut = finishes.cutX.value = cutFor(slice);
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

  // 只有部件网格带 userData.index；挂在部件组上的特效网格被跳过，
  // 剖切面之前（物体空间 x > cut）的命中也被跳过。
  function pick(ray) {
    const cut = finishes.cutX.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.x > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return {
    root, parts, boxes, pose, pick, section: finishes.cutX,
    get angle() { return angle; },
    get velocity() { return velocity; }
  };
}
