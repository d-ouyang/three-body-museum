import { Box3, Group, Mesh, Vector3 } from 'three';
import { builders } from './components.mjs';
import { BOAT, voyageAt } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '静水浴缸', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: 'AA 回到住处后进了浴室，里面响起浴缸放水的声音。等水面平静下来，她才把插了香皂的纸船轻轻放进去。实验要的就是这一池静止的水：张力处处相同，小船才不会被别的扰动带走。',
    note: '浴缸与“水面已经平静”为原著设定；搪瓷缸体、卷边、水体厚度与木台座为同人推演。'
  },
  {
    title: '带篷纸船', tag: '原著 / 推演', digit: '02', travel: [0, 0.62, 0],
    detail: '程心按 AA 的请求叠了一只带篷的小纸船。叠船时她想起大学时代细雨中的水面，想起自己叠的那只纸船渐漂渐远，也想起童话末尾那张驶向远方的白帆。纸船本身没有动力，前进靠的是船首仍完好的水面张力。',
    note: '带篷纸船、船尾小孔为原著设定；折纸的具体棱线与比例为同人推演。可以开启左下角的「香皂入水」。'
  },
  {
    title: '船尾香皂片', tag: '原著设定', digit: '03', travel: [-0.52, 0.82, 0],
    detail: 'AA 用小刀片从古董香皂上切下小小的一片，插进纸船尾部的小孔。香皂在水中溶解后，降低了船后方水面的张力，船前方的张力不变，小船就被前方的张力拉了过去。',
    note: '一小片香皂、插在船尾、入水后溶解并推动纸船，均为原著设定。溶化变小的动画是示意。'
  },
  {
    title: '古董香皂', tag: '原著 / 推演', digit: '04', travel: [0.72, 0.16, 0],
    detail: '两个多世纪后，香皂早已从日常生活里消失。AA 坚持要香皂，因为童话里的公主用的是香皂。她们在一家城市历史博物馆的公元日用品展柜里找到一块白色香皂，馆长先说是文物不卖，随后漫天要价，两人还是买了下来。皂上印着程心熟悉的商标，拿在手里还能闻到淡淡的清香。',
    note: '博物馆购得、白色、有商标与清香为原著设定；皂块外形、压印与皂碟为同人推演。商标没有按任何真实品牌复原。'
  },
  {
    title: '表面张力示意', tag: '同人推演', digit: '05', travel: [0, 0.5, 0],
    detail: '水面上的张力像一层绷紧的膜。船首前方的膜仍完整，船尾因香皂溶解而松弛，两侧的拉力不再平衡，纸船便被拉向张力更大的一侧。童话里公主把香皂浸进海里激起泡沫，浴缸里的这一小片香皂是同一原理的缩小版。',
    note: '原著由程心在心里立刻明白了这一原理，但没有画出张力箭头。水面上的箭头、船首船尾的对比环均为教学用的同人推演。'
  },
  {
    title: '切片与真空包装', tag: '原著 / 推演', digit: '06', travel: [-0.7, 0.14, 0],
    detail: 'AA 迫不及待地拆开那文物级的真空包装，后来又在盥洗台上切下那一小片。包装、刀片和切剩的皂屑留在缸边，提醒这不是童话道具，而是一次小心翼翼的家庭实验。程心事后把纸船从水里拿起来，没有再放回去。',
    note: '真空包装与小刀片为原著提到的用具；刀的形状、包装展开的样子为同人推演。'
  }
];

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.88 - slice * 1.76;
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
  const chipMesh = parts[2].children[0];

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const clock = steady ? 0 : time;
    finishes.clock.value = clock;
    finishes.warp.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    const sail = voyageAt(effect, time, steady, spread, isolated);
    finishes.boatX.value = BOAT.x + sail;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      if (i === 1 || i === 2) part.position.x += sail;
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
    const melt = isolated === 2 ? 1 : 1 - 0.45 * effect * (spread > 0.001 ? 0 : 1);
    const chipCenter = parts[2].userData.center;
    chipMesh.scale.setScalar(Math.max(0.2, melt));
    chipMesh.position.copy(chipCenter).multiplyScalar(1 - chipMesh.scale.x);
  }

  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, optics: finishes };
}
