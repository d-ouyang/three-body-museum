import { Box3, CircleGeometry, Group, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three';
import { arm, column, fleet, guides, planet, plinth } from './components.mjs';
import { HUB, PLANET, SUN, SUNS, envelopeLevel, sunCenters } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '三颗太阳', tag: '原著 / 推演', digit: '01', travel: [0, 1.05, 0],
    detail: '半人马座三星的三颗恒星在相互引力下做着无法预测的三体运动，三体世界的一切苦难都来自它们。原著写到，这些太阳由致密灼热的发光内核和深厚而稀薄的外围气层构成；距离足够远时，从行星大气里看去气层会突然变得透明，太阳缩成内核大小，成了一颗“飞星”。',
    note: '恒纪元时只有一颗太阳在近处，另外两颗在本展品中只亮出内核，代表飞星。三颗太阳的颜色、大小比例与托臂均为同人推演；剖开可以看到内核与气层两层结构。'
  },
  {
    title: '三体行星', tag: '原著 / 推演', digit: '02', travel: [0, 0.68, 0],
    detail: '三体文明的母星，被三颗太阳轮番争夺。汪淼在游戏中把它比作“宇宙橄榄球赛”里的球：围绕一颗太阳稳定运行时是恒纪元，在几颗太阳之间游移时是乱纪元。三体元首担心，三颗太阳中任何一颗的气层膨胀，都可能吞没这最后一颗行星。',
    note: '海陆纹样、极冠，以及剖面上地壳、地幔与炽热核心的分层均为同人推演。游戏里提到的巨月（大撕裂的产物）属于游戏场景，没有建模。'
  },
  {
    title: '轨道导轨', tag: '同人推演', digit: '03', travel: [0, 0.12, 0],
    detail: '三道倾斜的铜环，各自穿过一颗太阳在本次恒纪元开始时的位置，环上的一对滑块标出起点，斜撑把铜环固定在刻度环上。真实的三体运动没有固定轨道，导轨只是演示仪上的参照刻度——游戏里的科学顾问早已宣布，三体问题无解。',
    note: '导轨的数量、倾角与支撑方式均为同人推演，不代表三颗太阳的真实轨道。'
  },
  {
    title: '中轴与伸缩托臂', tag: '同人推演', digit: '04', travel: [0, -0.15, 0],
    detail: '一根钢制立柱从底座升起，顶端的三爪托架托住行星；三层铜轴套各伸出一根可转动、可伸缩的托臂，把三颗太阳推到任意远近。这台演示仪以行星为原点，表现的是站在行星上看到的三颗太阳的进退，而不是星系的质心运动。',
    note: '“以行星为中心”的演示方式、立柱、轴套与托臂均为同人推演。开启「三日凌空」时，可以看到托臂收拢、太阳逼近。'
  },
  {
    title: '底座与刻度环', tag: '同人推演', digit: '05', travel: [0, -0.5, 0],
    detail: '黑漆鼓形底座的顶面是一圈 72 格的刻度环，内圈用蓝色弧段代表恒纪元、红色弧段代表乱纪元，长短参差，象征纪元交替毫无规律。底座内部是驱动托臂的齿轮组。“恒纪元”“乱纪元”是原著中三体人对两类时期的称呼。',
    note: '底座造型、刻度格数、弧段配色与齿轮组均为同人推演，弧段长度不对应任何真实周期。'
  },
  {
    title: '远征舰队航向针', tag: '原著 / 推演', digit: '06', travel: [0.36, -0.32, 0.32],
    detail: '收到地球的回应后，三体世界的首批星际舰队一建成就起航，驶向信息传来的方向。原著写到，舰队最高只能以百分之一光速航行，动力只够减速一次，起航时甚至不知道目标有多远，是一次希望渺茫的远征。',
    note: '指针、方阵小舰与航向点均为同人推演；舰队的规模与队形本展品不作断言。'
  }
];

export const SECTION = { front: 1.45, back: -1.45 };
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : SECTION.front - slice * (SECTION.front - SECTION.back);
}

const UP = new Vector3(0, 1, 0);
const unpickable = () => {};

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const parts = catalog.map((entry, i) => {
    const part = new Group();
    part.name = entry.title;
    part.userData.looks = [];
    part.userData.travel = new Vector3(...entry.travel);
    part.userData.anchor = new Vector3();
    root.add(part);
    return part;
  });
  function attach(i, geometry, look, { moving = false, pickable = true } = {}) {
    const mesh = new Mesh(geometry, look);
    if (pickable) mesh.userData.index = i;
    else mesh.raycast = unpickable;
    if (moving) look.uniforms.local.value = mesh.matrix;
    parts[i].add(mesh);
    if (look.uniforms.chosen) parts[i].userData.looks.push(look);
    return mesh;
  }
  const capDisc = new CircleGeometry(1, 64);
  function cap(i, look, order) {
    const mesh = attach(i, capDisc, look, { pickable: false });
    mesh.renderOrder = order;
    return mesh;
  }

  // 01 suns: core + envelope + section caps, moved by pose().
  const suns = SUNS.map(({ hue }) => {
    const core = attach(0, new SphereGeometry(SUN.core, 32, 20), finishes.core(hue), { moving: true });
    const envelope = attach(0, new SphereGeometry(SUN.envelope, 48, 28), finishes.envelope(hue), { moving: true });
    envelope.renderOrder = 3;
    envelope.userData.ghost = true;
    const coreCap = cap(0, finishes.cap(1, hue), 0);
    const gasCap = cap(0, finishes.cap(2, hue, SUN.core / SUN.envelope), 3);
    return { core, envelope, coreCap, gasCap };
  });

  // 02 planet
  const world = attach(1, planet(), finishes.planet());
  const worldCap = cap(1, finishes.cap(0), 0);
  const sky = world.material.uniforms;
  SUNS.forEach(({ hue }, i) => sky.hues.value[i].set(...hue));

  attach(2, guides(), finishes.brass());

  // 04 column and telescoping arms (unit rods along +y, scaled per frame).
  attach(3, column(), finishes.brass());
  const rod = arm();
  const arms = SUNS.map(() => attach(3, rod, finishes.brass(), { moving: true }));

  attach(4, plinth(), finishes.brass());
  attach(5, fleet(), finishes.brass());

  const centers = SUNS.map(() => new Vector3());
  const levels = [1, 1, 1];
  const dir = new Vector3(), quat = new Quaternion(), test = new Vector3();
  const state = { centers, levels, effect: 0, cut: 9 };

  function placeCap(mesh, center, radius, cut) {
    const d = cut - center.z;
    const show = cut < 8 && Math.abs(d) < radius;
    mesh.visible = show;
    if (show) {
      const r = Math.sqrt(radius * radius - d * d);
      mesh.position.set(center.x, center.y, cut);
      mesh.scale.set(r, r, 1);
      mesh.material.uniforms.ratio.value = r / radius;
    } else {
      mesh.position.set(0, 0, 0);
      mesh.scale.set(1, 1, 1);
    }
  }

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const clock = steady ? 0 : time;
    finishes.clock.value = clock;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    state.effect = effect;
    state.cut = cut;
    sunCenters(effect, time, steady, centers);

    suns.forEach((sun, i) => {
      const c = centers[i];
      const level = levels[i] = envelopeLevel(i, effect);
      sun.core.position.copy(c);
      sun.envelope.position.copy(c);
      sun.envelope.material.uniforms.level.value = level;
      sun.gasCap.material.uniforms.level.value = level;
      placeCap(sun.coreCap, c, SUN.core, cut);
      placeCap(sun.gasCap, c, SUN.envelope, cut);
      sky.suns.value[i].copy(c);
      sky.power.value[i] = Math.min(1.8, 0.85 / c.lengthSq()) * (0.2 + 0.8 * level);

      const hub = HUB(i);
      dir.subVectors(c, hub);
      const length = dir.length() - SUN.core * 0.8;
      arms[i].position.copy(hub);
      arms[i].quaternion.copy(quat.setFromUnitVectors(UP, dir.normalize()));
      arms[i].scale.set(1, length, 1);
    });
    sky.scorch.value = Math.max(0, Math.min(1, (effect - 0.15) / 0.85));
    placeCap(worldCap, new Vector3(), PLANET.radius, cut);

    let front = 0;
    for (let i = 1; i < 3; i++) if (centers[i].z < centers[front].z) front = i;
    parts[0].userData.anchor.copy(centers[front]).add(new Vector3(0, SUN.envelope * 0.55, 0));
    const lowArm = centers[front].clone().sub(HUB(front)).multiplyScalar(0.45).add(HUB(front));
    parts[3].userData.anchor.copy(lowArm);

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(centerOf(i)).multiplyScalar(1 - scale).addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glowLevel = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glowLevel;
    }
  }

  // Only meshes with userData.index count; near-invisible flying-star
  // envelopes and hits in front of the section plane are skipped.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (hit.object.userData.ghost && hit.object.material.uniforms.level.value < 0.35) continue;
      if (cut < 8) {
        parts[index].worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  const probe = { root, parts, pose, pick, section: finishes.cutZ, state, suns, arms, world, finishes };
  probe.boxes = bounds();
  return probe;
}

// Per-part boxes covering the stable era and every phase of three suns aloft.
let assembled;
function centerOf(i) {
  return bounds()[i].getCenter(new Vector3());
}
// The boxes are filled in place by a throwaway probe; while it is being built
// the partly filled set is returned, which is harmless because isolation (the
// only use of centerOf) never occurs during the sweep.
export function bounds() {
  if (assembled) return assembled;
  assembled = catalog.map(() => new Box3());
  const probe = createProbe();
  const box = new Box3();
  const states = [{ effect: 0 }];
  for (let k = 0; k < 24; k++) states.push({ effect: 1, time: k / 24 * Math.PI * 2 / 0.32 });
  for (const state of states) {
    probe.pose(state);
    probe.root.updateMatrixWorld(true);
    probe.parts.forEach((part, i) => {
      part.traverse(node => {
        if (!node.isMesh || node.userData.index === undefined) return;
        node.geometry.boundingBox ?? node.geometry.computeBoundingBox();
        assembled[i].union(box.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));
      });
    });
  }
  return assembled;
}
