import { Box3, Euler, Group, Matrix4, Mesh, Vector3 } from 'three';
import { builders } from './components.mjs';
import { INNER_AXIS, LAMP_DIR } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '铜质外壳', tag: '原著 / 推演', digit: '01', travel: [-2.25, 0.35, 0],
    detail: '观星台中央的大铜球直径两米左右，墨子称它为“宇宙机器”。按他的双层球壳理论，宇宙是悬浮在火海中的空心球，铜球外壳模拟的就是外层球壳；它还会随“火海”变化而膨胀或收缩——汪淼以平台栏杆作参照，确认它当时正在缓慢收缩。',
    note: '铜球、直径与可胀缩是原著设定；经向铆接筋、赤道箍、极冠与铜锈为同人推演。开启「点燃太阳」后筋缝透出冷光，也是推演。'
  },
  {
    title: '石膏内壳与星孔', tag: '原著 / 推演', digit: '02', travel: [0, 0.25, 0],
    detail: '在墨子修正后的模型里，我们看到的天空是内层壳：壳上的许多小洞透进夹层里散射的亮光，就是星星；外层大洞投下的光斑亮得照穿内壳，就是太阳，光斑周围较强的散射光透过来，便是白天的晴空。铜球里也有这样一层半透明的石膏内壳，与外壳之间由复杂的机构传动。',
    note: '星孔的数量与分布、两道铜箍和六枚传动轴钉为同人推演；原著只说内外壳之间“通过复杂的机构传动”。'
  },
  {
    title: '萤火冷光源', tag: '原著设定', digit: '03', travel: [-0.75, 0.95, 0.4],
    detail: '铜球外壳上并没有真的开出“大洞”。墨子在外壳内壁装了一个光源来模拟它，材料是从几十万只萤火虫中提炼的荧光物质，发出的是冷光：石膏内壳导热差，普通的热光源会让球内积热，冷光则让记录员能在里面长期待下去。',
    note: '光源装在外壳内壁、发冷光是原著设定；它在球壁上的位置、铜反光碗与三爪支架为同人推演。'
  },
  {
    title: '齿轮托架', tag: '原著 / 推演', digit: '04', travel: [0, -0.15, 0],
    detail: '铜球放在一台复杂的机器上，由许多大小不同的齿轮托举着缓缓转动，转动的方向和速度不停变化。墨子说，这组齿轮模拟的是宇宙之外火海对球的作用，而火焰分布和流动的规律，是他几百年观测总结出来的。',
    note: '“许多大小不同的齿轮托举”是原著描写；四只托球大齿轮、冠状齿轮传动、侧面变速齿轮组与方形机架的构造为同人推演。'
  },
  {
    title: '记录员滑轮架', tag: '原著 / 推演', digit: '05', travel: [1.6, 0.3, 0],
    detail: '球里有人：记录员站在一个底部装有滑轮的架子上，位置始终保持在球心。把模拟宇宙设定到现实宇宙的某一状态后，记下它此后的运转，就成了一本万年历。墨子据此预言了一个长达四年的恒纪元——第十七天，巨日升起，墨子捧着的第一份万年历化为绢灰。',
    note: '带滑轮的架子与球心位置是原著设定；四腿木架、滑轮形状、书案与绢卷为同人推演，人物是示意小人，没有按比例。'
  },
  {
    title: '方坑与人力转盘', tag: '原著 / 推演', digit: '06', travel: [0, -0.5, 0],
    detail: '机器下方有一个方坑。在坑里昏暗的火光中，几个奴隶模样的人推动着一个转盘，为上面的机器提供动力。宇宙机器再精巧，最初的动力仍来自人力。',
    note: '方坑、火光与人力转盘是原著描写；石砌结构、转盘形制、竖轴连接与火盆位置为同人推演。为了便于观看，坑的前壁做了剖开处理，人物为示意小人。'
  }
];

// Section plane sweeps from in front of the sphere (z = 1.1) to behind it and
// passes the sphere centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.1 - slice * 2.2;
}

// Three ordered ignition layers: copper-wall strips -> star-hole transmission
// -> reflected cold light on the lining and nearby machinery.
const ramp = (value, start, end) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};
export function coldLightStages(effect) {
  return [ramp(effect, 0, .42), ramp(effect, .22, .75), ramp(effect, .5, 1)];
}

// Machine motion, driven by an accumulated phase that only advances while the
// sun is lit; phase 0 is the rest pose.
const euler = new Euler(0, 0, 0, 'YXZ');
export function outerMotion(phase, target = new Matrix4()) {
  const yaw = 0.3 * Math.sin(0.19 * phase) + 0.2 * Math.sin(0.43 * phase);
  const tilt = 0.12 * Math.sin(0.27 * phase);
  const breath = 1 - 0.012 * (1 - Math.cos(0.3 * phase));
  return target.makeRotationFromEuler(euler.set(tilt, yaw, 0)).scale(new Vector3(breath, breath, breath));
}
const turn = new Matrix4();
function motionMatrix(motion, phase, place, target) {
  if (!motion) return target.copy(place);
  if (motion === 'outer') return outerMotion(phase, target);
  if (motion === 'inner') return target.makeRotationAxis(INNER_AXIS, 0.22 * phase);
  if (motion.axle) return target.multiplyMatrices(place, turn.makeRotationZ(motion.axle * phase));
  return target.multiplyMatrices(place, turn.makeRotationY(motion.table * phase));
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const box = new Box3();
    for (const { geometry, place } of build()) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox.clone().applyMatrix4(place));
      geometry.dispose();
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
    part.userData.looks = [];
    part.userData.pieces = build().map(({ geometry, motion, place }) => {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox.clone().applyMatrix4(place));
      const look = finishes.material(i === 4 ? 1 : 0, [0, .08, .9, .72, .9, .06][i]);
      const mesh = new Mesh(geometry, look);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(place);
      mesh.userData = { index: i, motion, place: place.clone() };
      part.userData.looks.push(look);
      part.add(mesh);
      return mesh;
    });
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3(), shell = new Matrix4();
  let phase = 0, last = 0;

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    if (!time) phase = 0;
    else if (!steady) phase += Math.max(0, Math.min(0.1, time - last)) * effect;
    last = time;
    finishes.clock.value = steady ? 0 : time;
    finishes.glow.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    finishes.stages.value.set(...coldLightStages(effect));
    finishes.sun.value.copy(LAMP_DIR).transformDirection(outerMotion(phase, shell));
    const cut = finishes.cutZ.value = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      part.userData.phase = phase;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      for (const mesh of part.userData.pieces) {
        motionMatrix(mesh.userData.motion, phase, mesh.userData.place, mesh.matrix);
        mesh.material.uniforms.local.value.copy(mesh.matrix);
        mesh.matrixWorldNeedsUpdate = true;
      }
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  // Only part meshes carry userData.index; hits in front of the section plane
  // (measured in part space, as in the shader) are skipped.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        parts[index].worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, sun: finishes.sun, stages: finishes.stages };
}
