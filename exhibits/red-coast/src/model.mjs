import { Box3, Group, Mesh, Vector3 } from 'three';
import {
  antenna, controlRoom, listeningRoom, pedestal, powerYard, section, summitProps, terrain
} from './components.mjs';
import { BLOCK, ROOF_LIFT } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '雷达峰顶与悬崖接地排', tag: '原著设定', digit: '01', travel: 0,
    detail: '大兴安岭深处一座陡峭的奇峰，因峰顶的巨型天线被当地人叫作“雷达峰”。峰顶宽阔，一侧是笔直的绝壁。山顶覆盖着十几米厚、导电性很差的胶泥，接地线只能顺着悬崖垂下，把电极埋进没有胶泥的崖壁。',
    note: '直升机坪、围墙与岗亭为同人推演。剖视时可以看到山体顶部的胶泥层。'
  },
  {
    title: '巨型抛物面天线', tag: '原著设定', digit: '02', travel: 0.95,
    detail: '红岸系统的主体。立起时“整整占据了半个夜空”，在风中发出低沉浑厚的嗡鸣。它的指向每天都会调整，但从不连续转动；风太大时会被放倒。发射时，天线上的一盏红灯急剧闪烁。',
    note: '原著没有给出口径，按“建筑像积木”的对比推演为约 90 米。可以开启左下角的「25 MW 微波发射」。'
  },
  {
    title: '回转基座与俯仰机构', tag: '原著 / 推演', digit: '03', travel: 0.35,
    detail: '支撑巨型天线的金属基座，负责方位回转与俯仰调整。叶文洁看过红岸系统的瞄准部分，觉得它精度很低，可能还不如一门火炮的瞄准装具。',
    note: '混凝土墩、方位转盘、塔架与配重为结构推演。'
  },
  {
    title: '发射主控室', tag: '原著设定', digit: '04', travel: 0.55,
    detail: '峰顶最大的一幢白色建筑。推门进去是一股带着机油味的热气，宽敞的大厅里密集地摆满仪器，信号灯和示波器闪成一片，十几名操作员像蹲在战壕里。功放单元使用磁控电子管。',
    note: '机柜、控制台、红色发射按钮与磁控管的布局为推演。拆解时屋顶会掀开。'
  },
  {
    title: '电容储能与变电站', tag: '原著 / 推演', digit: '05', travel: 0.45,
    detail: '25 兆瓦的发射功率超过当时所有通讯和雷达设备，能量来自一组庞大的电容。修建基地时，还专门向峰顶架设了一条高压线。',
    note: '电容罐阵列、绝缘子与高压铁塔的造型为推演。'
  },
  {
    title: '监听部与液氦接收核心', tag: '原著设定', digit: '06', travel: 0.5,
    detail: '与发射部共用同一面天线，技术却先进一个层次。接收到的信号经红宝石微波激射器放大，核心浸泡在零下 269 ℃ 的液氦中以压低噪声，液氦由直升机定期运来。主机房里一排阴极射线管屏幕滚动着程序代码。',
    note: '杜瓦罐与屏幕阵列的布局为推演。重点监听 1420、1667、22000 兆赫。'
  }
];

const builders = [
  () => [['ground', terrain()], ['parts', summitProps()]],
  () => [['parts', antenna()]],
  () => [['parts', pedestal()]],
  () => { const { body, roof } = controlRoom(); return [['parts', body], ['parts', roof, true]]; },
  () => [['parts', powerYard()]],
  () => { const { body, roof } = listeningRoom(); return [['parts', body], ['parts', roof, true]]; }
];

// Section plane sweeps from in front of the summit (z = 1.2) to behind it.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.2 - slice * 2.4;
}

// Assembled bounding boxes, built once and shared by framing and markers.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const box = new Box3();
    for (const [, geometry] of build()) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
    }
    return box;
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
    const box = new Box3();
    const looks = {};
    for (const [kind, geometry, roof] of build()) {
      looks[kind] ??= finishes.material(kind);
      const body = new Mesh(geometry, looks[kind]);
      body.userData.index = i;
      body.userData.roof = !!roof;
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
      part.add(body);
    }
    part.userData.looks = Object.values(looks);
    part.userData.center = box.getCenter(new Vector3());
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3();
  const cut = section();
  const cap = new Mesh(cut.geometry, parts[0].userData.looks[0]);
  cap.userData = { index: 0, cap: true };
  parts[0].add(cap);
  let capZ = NaN;

  function pose({
    spread = 0, slice = 0, emission = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = time;
    finishes.emission.value = emission;
    finishes.steady.value = steady ? 1 : 0;
    const z = finishes.cutZ.value = cutFor(slice);
    cap.visible = z > BLOCK.zMin && z < BLOCK.zMax;
    if (cap.visible && z !== capZ) cut.update(capZ = z);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale);
      part.position.y += catalog[i].travel * spread;
      for (const child of part.children) if (child.userData.roof) child.position.y = ROOF_LIFT * spread;
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick };
}
