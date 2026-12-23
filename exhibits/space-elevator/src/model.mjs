import { Group, Mesh, Vector3 } from 'three';
import { car, counterweight, island, rail, terminal } from './components.mjs';
import { CAR, CLIMB } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '海上基点 · 凡尔纳岛', tag: '原著 / 推演', digit: '01', travel: [0, -0.42, 0],
    detail: '天梯三号是唯一一部基点设在海上的太空电梯：基点是太平洋赤道上的一座人工浮岛，靠自身核动力航行，能沿赤道挪动整部电梯的位置，因此被命名为“凡尔纳岛”。电视画面里看不到海，只看见被钢铁城市环绕的金字塔形基座，运载舱就从基座顶端出发。',
    note: '浮岛的圆盘形状、环岛楼群与核动力舱的排布、基座内部楼层均为同人推演。原著没有说明程心所乘的第一部电梯基点在哪里，本馆把天梯三号的海上基点与其他细节合成一座示意电梯。'
  },
  {
    title: '导轨（截取段）', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '太空电梯的“缆绳”在原著里叫导轨：一条从地面伸到同步轨道的光滑扁带。造它的材料来自纳米技术——边角料灰色、半透明、轻得像指甲盖，成千上万吨地射上太空，在轨道上做成导轨再垂下来。危机纪元12年，各部天梯都只铺了一条初级导轨，设计中是四条。叶文洁说三体世界要扑灭纳米技术，正因为它能造出太空电梯。',
    note: '真实导轨长达三万多千米、宽不到一米，无法按比例展示；这里只截取几段，白色半环标出被省略的长度。导轨两面成列的信号灯为同人推演，可开启「上升」观看。'
  },
  {
    title: '运载舱', tag: '原著 / 推演', digit: '03', travel: [0.72, 0, 0],
    detail: '程心乘坐的运载舱呈胶囊形，共四层，她在最上层的豪华商务舱，有床和沐浴间，大小像一间大学宿舍。运载舱几乎全程匀速上升，没有超重，重力逐渐减小，到终端站才完全失重；全程约二十小时。抵达后，运载舱脱离导轨，由夹具固定住中部，随终端站一起旋转。',
    note: '侧挂在导轨上的夹轮行走机构、舱内陈设与舱侧绿黄红三盏指示灯为同人推演（三盏灯借自原著里程心与云天明会面时太空艇上的信号灯）。本展品中红灯永远不亮。'
  },
  {
    title: '同步轨道终端站', tag: '原著 / 推演', digit: '04', travel: [0, 0.4, 0],
    detail: '终端站由多个同心圆环组成，五根辐条把它们连为一体，整体缓缓旋转，靠离心力产生重力：中心大厅失重，一环约 0.15G，到最外的第八环已是标准重力，像一条繁华的步行街。圆环由内向外分时代扩建，越靠外越新；最初的中心部分建于危机纪元15年，大厅用不锈钢和铅合金建成，像一座旧火车站。运载舱进站前，要先穿过一个巨大的框架结构。',
    note: '圆环间距与管径、各环由冷灰到暖白的配色（象征“时代地层”）、大厅栏杆与进站框架的形状均为同人推演。'
  },
  {
    title: '配重站 · 黄河站', tag: '原著 / 推演', digit: '05', travel: [0, 0.78, 0],
    detail: '太空电梯其实相当于一颗运行在同步轨道上的人造卫星，要在轨道外侧加上配重才能平衡。车轮形的黄河空间站就是作为配重建造的，位于电梯终点上方，曾是太空中规模最大的人造物体，可常驻上千人；章北海就是在它附近的太空里执行了那次秘密行动。杨晋文则说，天梯尽头有电磁发射器，可以把骨灰盒射出太阳系——所谓“宇宙葬”。',
    note: '轮辐数量与比例、顶部电磁发射导轨的造型为同人推演。黄河站出自危机纪元初期的描写，与程心所见的终端站并非同一时期，本馆把两者放在同一座示意电梯上。'
  }
];

const builders = [island, rail, car, terminal, counterweight];
export const CAR_INDEX = 2;
// Terminal and counterweight turn slowly about the rail, as in the novel.
export const SPIN = [0, 0, 0, 0.06, 0.1];

// The section plane sweeps from in front (z = 0.99) to behind and passes the
// rail exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.99 - slice * 1.98;
}

const ease = u => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
// One round trip of the car: wait at the base, climb, brake into the docking
// frame, wait, descend. Returns the car centre and the green / yellow lamps.
export function climb(time = 0, steady = false) {
  const { bottom, top, cycle } = CLIMB, span = top - bottom;
  if (steady) return { y: bottom + span * 0.62, green: 1, yellow: 0 };
  const t = ((time % cycle) + cycle) % cycle;
  if (t < 1.5) return { y: bottom, green: 0, yellow: 1 };
  if (t < 10.5) {
    const u = (t - 1.5) / 9;
    const braking = Math.min(1, Math.max(0, (u - 0.8) / 0.08));
    return { y: bottom + span * ease(u), green: 1 - braking, yellow: braking };
  }
  if (t < 12.5) return { y: top, green: 0, yellow: 1 };
  return { y: top - span * ease((t - 12.5) / 3.5), green: 1, yellow: 0 };
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const geometry = build();
    geometry.computeBoundingBox();
    return geometry.boundingBox.clone();
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const look = finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    part.userData.body = body;
    part.userData.looks = [look];
    part.userData.center = geometry.boundingBox.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    part.userData.lift = new Vector3();
    boxes.push(geometry.boundingBox.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const local = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const cut = finishes.cutZ.value = cutFor(slice);
    const run = climb(time, steady);
    let lift = (run.y - CAR.rest) * effect;
    if (isolated === CAR_INDEX) lift *= 1 - isolation;
    finishes.lamp.value = effect;
    finishes.litY.value = CAR.rest + lift + 0.02;
    finishes.signal.value.set(run.green * effect, run.yellow * effect, 0);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.userData.lift.set(0, i === CAR_INDEX ? lift : 0, 0);
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread).add(part.userData.lift);
      part.visible = !(other && isolation > 0.997);
      const angle = steady ? 0 : SPIN[i] * time;
      part.userData.body.rotation.y = angle;
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) {
        look.uniforms.chosen.value = glow;
        look.uniforms.spin.value = angle;
      }
    }
  }

  // Only part bodies carry userData.index; effect meshes are skipped, as are
  // hits in front of the section plane (tested in the part's group frame, the
  // same frame the shader cuts in).
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        parts[index].worldToLocal(local.copy(hit.point));
        if (local.z > cut + 1e-5) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}
