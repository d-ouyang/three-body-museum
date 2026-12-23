import {
  Box3, BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh,
  Matrix4, Mesh, Quaternion, Vector3
} from 'three';
import { builders } from './components.mjs';
import { cutFor } from './layout.mjs';
import { optics } from './optics.mjs';
import { rider, scribe, soldier } from './workshop.mjs';

export { cutFor };

export const catalog = [
  {
    title: '金字塔观礼台', tag: '原著 / 推演', digit: '01', travel: [0, 0, -0.5],
    detail: '秦始皇、牛顿、冯·诺伊曼与汪淼站在金字塔顶的平台上俯瞰方阵，平台上架着天文仪器。秦始皇举剑下令“成计算机队列”，塔顶四角的青铜大鼎同时燃起，坡墙上的士兵用合唱把号令传下去。觐见秦始皇的大殿也在这座金字塔里。',
    note: '金字塔、四尊大鼎、天文仪器与传令士兵出自原著；阶梯形制、正面大台阶、殿内陈设与人物造型为同人推演。'
  },
  {
    title: '显示阵列', tag: '原著 / 推演', digit: '02', travel: [0, 0.12, -0.3],
    detail: '冯·诺伊曼介绍说，离观礼台最近的是显示阵列，用来显示计算机运行的主要状态参数。系统自检时，一条由无数面绿色大旗构成的进度条在其中延伸；系统锁死时，这里出现了闪动的红色。',
    note: '位置与绿旗进度条出自原著；五排旗手的排布、两端的红色标旗为同人推演。'
  },
  {
    title: 'CPU 核心区', tag: '原著 / 推演', digit: '03', travel: [0, 0.34, -0.04],
    detail: '阵列中心是 CPU，由秦始皇最精锐的五个军团构成，里面有加法器、寄存器和堆栈存储器。每三名士兵组成一个门部件：两人输入、一人输出，白旗代表 0，黑旗代表 1。启动时这里的黑白旗浪潮“像一片燃烧的火药”。',
    note: '五个军团、门部件与黑白旗出自原著；六块方阵的划分、三角阵与位线排布为同人推演。状态寄存器在原著中因一个门电路出错导致系统锁死。'
  },
  {
    title: '系统总线与主板', tag: '原著 / 推演', digit: '04', travel: [0, 0, 0],
    detail: '一条通道贯穿整个阵列，通道上待命的轻骑兵就是系统总线，负责在整个系统间传递信息。运行时总线像一条湍急的河流，又分成无数细小的支流渗入各个模块。三千万人飘离大地之后，地面上留下了整块主板电路的印痕。',
    note: '总线、轻骑兵与地面印痕出自原著；夯土地基、外围土垣、支线与细回路的走向为同人推演。'
  },
  {
    title: '内存阵列', tag: '原著 / 推演', digit: '05', travel: [0, 0.2, 0],
    detail: 'CPU 外围整齐的部分是内存。组建时人手不够，于是训练每个士兵手持多种颜色的旗帜，让一个人能完成最初二十个人的操作，内存容量才达到运行“秦1.0”操作系统的最低要求。',
    note: '位置与多色旗出自原著；分成十六个方块单元的排布与旗色配色为同人推演。'
  },
  {
    title: '外存“硬盘”', tag: '原著 / 推演', digit: '06', travel: [0, 0.08, 0.36],
    detail: '在方阵最远处，要用望远镜才能看清。它由三百万名文化程度较高的人构成，每人一个记录本、一支笔，负责记录运算结果，更多时候充当虚拟内存存放中间结果——运算速度的瓶颈就在这里。',
    note: '位置、人数与纸笔出自原著；三排长案与书卷堆的布置为同人推演。'
  }
];

const crowdGeometry = { soldier, scribe, rider };
const crowdShapes = {};
function shape(kind) {
  return crowdShapes[kind] ??= crowdGeometry[kind]();
}

function proxyGeometry(boxes) {
  const pos = [], index = [];
  for (const [x0, x1, y0, y1, z0, z1] of boxes) {
    const box = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const offset = pos.length / 3;
    pos.push(...box.attributes.position.array);
    for (const i of box.index.array) index.push(offset + i);
    box.dispose();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

let built;
function parts() {
  return built ??= builders.map(build => build());
}

// 组装状态下每组部件的包围盒（静态几何 ∪ 人群拾取盒），供取景共享。
let assembled;
export function bounds() {
  return assembled ??= parts().map(({ body, proxies }) => {
    const box = body.boundingBox.clone();
    for (const [x0, x1, y0, y1, z0, z1] of proxies) box.union(new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1)));
    return box;
  });
}

const unpickable = () => {};
const UP = new Vector3(0, 1, 0);

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = bounds().map(box => box.clone());
  const matrix = new Matrix4(), turn = new Quaternion(), place = new Vector3(), size = new Vector3();
  const groups = parts().map((spec, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const look = finishes.material();
    const body = new Mesh(spec.body, look);
    body.userData.index = i;
    part.add(body);
    if (spec.proxies.length) {
      const proxy = new Mesh(proxyGeometry(spec.proxies), finishes.proxy);
      proxy.userData.index = i;
      proxy.userData.proxy = true;
      part.add(proxy);
    }
    const looks = [look];
    for (const { kind, items } of spec.crowds) {
      if (!items.length) continue;
      const crowdLook = finishes.material();
      const mesh = new InstancedMesh(shape(kind), crowdLook, items.length);
      const data = new Float32Array(items.length * 4);
      items.forEach((item, k) => {
        turn.setFromAxisAngle(UP, item.turn ?? 0);
        size.setScalar(item.size ?? 1);
        mesh.setMatrixAt(k, matrix.compose(place.set(item.x, item.y, item.z), turn, size));
        const seed = Math.abs(Math.sin(item.x * 127.1 + item.z * 311.7 + k * 0.013) * 43758.5453) % 1;
        data.set([item.role, seed, item.u ?? 0, item.v ?? 0], k * 4);
      });
      mesh.geometry = mesh.geometry.clone();
      mesh.geometry.setAttribute('crowd', new InstancedBufferAttribute(data, 4));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.frustumCulled = false;
      mesh.raycast = unpickable;
      mesh.userData.crowd = kind;
      part.add(mesh);
      looks.push(crowdLook);
    }
    part.userData.looks = looks;
    part.userData.center = boxes[i].getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    root.add(part);
    return part;
  });
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.effect.value = effect;
    const cut = finishes.cutX.value = cutFor(slice);
    for (let i = 0; i < groups.length; i++) {
      const part = groups[i];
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

  // 只有静态几何与拾取盒带 userData.index；人群与特效网格不参与拾取，剖切面前方的命中也被跳过。
  function pick(ray) {
    const cut = finishes.cutX.value;
    const hits = ray.intersectObjects(groups.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.x > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts: groups, boxes, pose, pick, finishes };
}
