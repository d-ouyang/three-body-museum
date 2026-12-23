import { Group, Mesh, Vector3 } from 'three';
import { gloves, helmet, legs, pack, stand, torso } from './components.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '全视角显示头盔', tag: '原著 / 推演', digit: '01', travel: [0, 0.46, 0],
    detail: 'V装具的两大件之一。游戏画面只在头盔里以全视角方式显示，旁人看桌上的显示器什么也看不到。后来汪淼拿到 3K 眼镜时，觉得它很像刚用过的这种头盔显示器；游戏里的达·芬奇还提到，系统已经通过V装具记下了玩家的视网膜特征。',
    note: '原著只写了“全视角显示头盔”，没有描写外形。环绕约两百度的面罩、内侧显示层、头顶脊梁与后脑处理模块均为同人推演。开启「进入游戏」，面罩上会出现三颗太阳的乱纪元天空。'
  },
  {
    title: '感应服躯干', tag: '原著 / 推演', digit: '02', travel: [-0.95, 0.12, 0],
    detail: '感应服能让玩家从肉体上感觉到游戏中的击打、刀刺和火烧，能产生酷热和严寒，甚至模拟风雪扑面。它还能分区感受：火堆升起时，汪淼胸前暖和起来，后背却依旧冰冷。穿上它并不轻松，汪淼第一次费了很大劲才穿好。',
    note: '厚壳上衣、胸甲与背脊护板、遍布全身的感应点阵和贴身液冷管路均为同人推演，用来解释“分区冷热”和“击打触感”从何而来。'
  },
  {
    title: '压缩机温控背包', tag: '原著 / 推演', digit: '03', travel: [0.82, 0.5, 0],
    detail: '原著写到，游戏里寒气袭来时，感应服中的压缩机“咝咝地启动了”，汪淼随即感到一股逼人的寒气。这里把压缩机设想为背在身后的一台温控机：排风扇散热，两根冷媒软管把冷量送进躯干两侧的管路。',
    note: '原著只提到感应服里有压缩机，没有说明它的位置与形状。背包机箱、风扇格栅、冷媒软管与肩带均为同人推演。'
  },
  {
    title: '感应手套', tag: '同人推演', digit: '04', travel: [-0.95, -0.5, 0],
    detail: '为了让“刀刺”“握剑”“打火镰”这些动作在手上也有触感，这里为V装具补上一双感应手套：手背布置成组的触感点，五个指尖各有一个，腕口与袖管扣合。',
    note: '原著没有单独提到手套，整副手套为补全装具的同人推演。'
  },
  {
    title: '感应护腿与靴', tag: '同人推演', digit: '05', travel: [1.12, 0, 0.1],
    detail: '感应服要模拟“身体暴露在风雪中”，下半身同样需要冷热与触感。这里设想为连裤腰的护腿：大腿与小腿各有成环的感应点，外侧缝着一道液冷管，护膝加硬，脚下是包住脚踝的软底靴。',
    note: '原著只说“一套感应服”，护腿、护膝与靴的分件和造型均为同人推演。'
  },
  {
    title: '人台与主机', tag: '原著 / 推演', digit: '06', travel: [0, 0, 0],
    detail: 'V装具要接电脑使用：申玉菲坐在电脑前戴着它玩，汪淼在纳米中心娱乐室的一台电脑旁找到了它，后来又在游戏店买了一套带回家。这里把整套装具穿在一具无头展示人台上，头盔架在颈部托架上，旁边是一台主机，两根线缆分别接到背包与头盔。',
    note: '“接电脑使用”有原著依据；人台、展台、主机外形与线缆走向为展陈用的同人推演。'
  }
];

const builders = [helmet, torso, pack, gloves, legs, stand];

// Sagittal section plane: everything with -x > cut is removed. It sweeps from
// the mannequin's right side (-x) toward the host and splits the body along
// its midline at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.62 - slice * 1.24;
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
    part.userData.looks = [look];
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
    finishes.clock.value = time;
    finishes.live.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cut.value = cutFor(slice);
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
  // hits in front of the section plane.
  function pick(ray) {
    const cut = finishes.cut.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (-test.x > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cut, finishes };
}
