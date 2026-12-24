import { Box3, Group, Mesh, Vector3 } from 'three';
import { HULL_HINGES, curvature, dock, fusion, hull, hullPieces, pods, sensors } from './components.mjs';
import { faceCenter, faceNormal, tetraVertices } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '四面体舰壳', tag: '原著 / 推演', digit: '01', travel: [0, 0.1, 0],
    detail: '关一帆把这艘停在蓝星同步轨道上的小飞船叫作亨特号，用来纪念四百多年前万有引力号上的一位朋友。它原本没有名字，只有序列编号。飞船外形是四面体，看上去像一座小金字塔；舱内狭窄，没有任何装饰。',
    note: '四面体与金字塔般的外形出自原著。棱梁、观察缝、铭牌、加速座椅和舱内隔板都是同人推演。原著没有给出尺寸。'
  },
  {
    title: '四人冬眠舱', tag: '原著 / 推演', digit: '02', travel: [1.05, 0.1, 0.22],
    detail: '亨特号没有生态循环系统。若要做长期航行，乘员只能进入冬眠。供四人使用的冬眠舱占去了舱内大部分空间。前往灰星的四天航程里，程心和关一帆也是在睡眠器的强制睡眠中度过的。',
    note: '四人冬眠与“占去大部分空间”依原著。四具胶囊舱的外形、并排布局和冷光观察窗为同人推演。'
  },
  {
    title: '聚变与低光速推进', tag: '原著 / 推演', digit: '03', travel: [0, -0.95, 0],
    detail: '亨特号和星环号一样，同时配备曲率驱动与聚变发动机。行星际航行只能用聚变推进，因为曲率引擎一启动就会越过目标行星。关一帆把过载提到 3G 时，推进器的蓝色火焰加长了一倍。跌入低光速后，核聚变功率过低，远程飞行器改用专为慢光速设计的反物质发动机减速。',
    note: '双动力、蓝色火焰和后来启用的反物质发动机均见原著。喷管数量、舱底布局与散热环为同人推演。'
  },
  {
    title: '曲率引擎', tag: '原著 / 推演', digit: '04', travel: [0.12, 0.86, -0.32],
    detail: '虽然体积只有星环号的几十分之一，亨特号仍是一艘曲率驱动的光速飞船。新世界在此之前一个世纪已经造出光速飞船。曲率航行会在身后留下光速被降低的航迹；因此接近死线所在的星系时，必须先用聚变推进远离，再启动曲率引擎。',
    note: '曲率驱动本身是原著设定。原著没有描写亨特号曲率引擎的外形，场核、约束环与通向顶点的发射杆均为同人推演。'
  },
  {
    title: '穿梭机对接口', tag: '原著 / 推演', digit: '05', travel: [-1.05, 0.14, 0.72],
    detail: '程心与关一帆从蓝星乘穿梭机起飞，约一小时后在同步轨道与亨特号对接。考察灰星时，他们再乘穿梭机离开飞船、降落到死线附近。返回蓝星后，穿梭机与船体分离准备着陆，监视画面里金字塔形的船体渐渐远去。',
    note: '穿梭机对接、脱离与金字塔形船体均见原著。对接环的位置、锁扣和舱门机构为同人推演。本展品不单独建模那架穿梭机。'
  },
  {
    title: '监视与全景系统', tag: '原著 / 推演', digit: '06', travel: [0.88, 0.72, -0.82],
    detail: '亨特号曾转发灰星监视卫星的警报：五架来历不明的飞行器降落后又迅速离去。航行中关一帆切换到全景显示，飞船从周围隐去。船上还有慢光速检测，跌入黑域后会自动启动能在低光速下运行的神经元计算机。多年以后，亨特号又在轨道上对行星表面做遥感，并按指令进行地层深度探测。',
    note: '转发卫星信息、全景显示、慢光速检测、神经元计算机与遥感探测均见原著。桅杆、碟形天线、投映带和顶点传感器的外形为同人推演。'
  }
];

const builders = [hull, pods, fusion, curvature, dock, sensors];

// Section plane sweeps from in front of the ship (z = 1.2) to behind it
// and passes the centroid exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.2 - slice * 2.4;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const geometry = build();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox.clone();
    geometry.dispose();
    return box;
  });
  return assembled;
}

let openedHull;
export function openedHullBounds() {
  if (!openedHull) {
    const probe = createProbe();
    probe.pose({ spread: 1 });
    probe.root.updateMatrixWorld(true);
    openedHull = new Box3().setFromObject(probe.parts[0]);
  }
  return openedHull.clone();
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
    part.userData.looks = [look];
    if (i === 0) {
      const pieces = hullPieces(), verts = tetraVertices(1).map(v => new Vector3(...v));
      part.userData.petals = pieces.panels.map((panel, face) => {
        const [ia, ib] = HULL_HINGES[face];
        const pivot = verts[ia].clone().add(verts[ib]).multiplyScalar(.5);
        const axis = verts[ib].clone().sub(verts[ia]).normalize();
        const hinge = new Group();
        hinge.name = `壳瓣 ${face + 1}`;
        hinge.position.copy(pivot);
        const body = new Mesh(panel, look);
        body.position.copy(pivot).negate();
        body.userData.index = 0;
        hinge.add(body);
        part.add(hinge);
        const center = new Vector3(...faceCenter(tetraVertices(1), face)).sub(pivot);
        const normal = new Vector3(...faceNormal(tetraVertices(1), face));
        const turned = center.clone().applyAxisAngle(axis, 1.18);
        return { hinge, axis, sign: turned.dot(normal) > center.dot(normal) ? 1 : -1 };
      });
      const frame = new Mesh(pieces.frame, look);
      frame.userData.index = 0;
      part.add(frame);
      geometry.dispose();
    } else {
      const body = new Mesh(geometry, look);
      body.userData.index = i;
      part.add(body);
    }
    part.userData.center = geometry.boundingBox.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(geometry.boundingBox.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.tomb.value = effect;
    const flameFade = Math.max(0, Math.min(1, (effect - .62) / .34));
    finishes.lights.value = 1 - flameFade * flameFade * (3 - 2 * flameFade);
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      if (i === 0) {
        const open = spread * spread * (3 - 2 * spread);
        for (const { hinge, axis, sign } of part.userData.petals) {
          hinge.quaternion.setFromAxisAngle(axis, sign * open * 1.18);
        }
      }
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}
