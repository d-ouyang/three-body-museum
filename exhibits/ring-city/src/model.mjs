import { Group, Mesh, Vector3 } from 'three';
import { accelerator, armory, cityRing, cityStreets, sculpture, spaceport } from './components.mjs';
import { optics } from './optics.mjs';
import { CUT_REACH } from './layout.mjs';

export const catalog = [
  {
    title: '轮辐形城市环', tag: '原著 / 推演', digit: '01', travel: [0, 0.62, 0],
    detail: '星环城采用少见的轮辐形结构，像一个在太空中旋转的大轮子。这种构型强度高，但内部空间不够开阔。太空艇从巨轮的轴心进入，要经过长达八千米的辐条才能走进城市。城市实际上是一条长达三十多千米的环形大隧道；重力只有一个方向，所以街区建在环的一侧，另一侧成为投射蓝天白云的“天空”。',
    note: '城市直径、辐条数量、外壳厚度与舷窗布置均为同人推演。开启左下角「封锁」后，环上防御灯会亮起。'
  },
  {
    title: '城内街区', tag: '原著 / 推演', digit: '02', travel: [0, -0.22, -0.42],
    detail: '这是一座太空科学城，由星环科学院、星环工程院和环日加速器控制中心构成。城里看不到机动车，人们骑自行车出行。植被丰富，建筑都不高：科学院是白色的，工程院是蓝色的，精致的小楼半掩在绿树中。草坪旁还有一处古希腊神庙般的废墟，断柱上爬满青藤，中间有喷泉。',
    note: '楼群密度、废墟位置与树木布置均为同人推演。剖视时才能看清隧道内的街区。'
  },
  {
    title: '长剑捞星环雕塑', tag: '原著设定', digit: '03', travel: [0.38, 0.42, 0.18],
    detail: '废墟旁的草坪上立着几座雕塑。其中一座是一把长剑，被一只套着盔甲的手握着，正从水中捞起一个星星组成的环，水不停地从星环上滴下去。程心对这个形象有印象，却一时想不起在哪里见过。',
    note: '原著写明了雕塑的形象；甲胄细节、水池尺度与星环上的星点数量为同人推演。'
  },
  {
    title: '环日加速器线圈', tag: '原著 / 推演', digit: '04', travel: [-0.85, 0.28, 0],
    detail: '被称作太阳系长城的环日加速器，并不是一圈管道。太空本身就是真空，粒子从一个加速线圈飞向下一个线圈。这样的线圈共有三千二百个，在木星轨道上环绕太阳一圈。程心目测单个线圈直径约二百米、环箍约五十米粗，光洁的金属表面把星光拉长。粒子可被加速到创世能量；加速器也为星环集团制造反物质。',
    note: '模型只示意三个相邻线圈，间距为观看方便而压缩，并非真实的一百五十万千米；支架与信标为同人推演。本件不包含曲率驱动实验平台。'
  },
  {
    title: '轴心太空港', tag: '原著 / 推演', digit: '05', travel: [0, 0, 0.48],
    detail: '轮辐形太空城最不方便的地方，是必须从轴心进入。轴心处于失重或接近失重的区域，访客在辐条升降梯上逐渐感到重力，达到一个重力时才进入环形城市。星环城的规模远大于程心记忆中地球太空电梯的终端站，内部也更宽阔。',
    note: '对接环、信标与出入口造型均为同人推演。'
  },
  {
    title: '反物质武器库', tag: '原著 / 推演', digit: '06', travel: [0.72, -0.55, 0.08],
    detail: '联邦封锁期间，城市自卫队装备古代结构的步枪，弹头却是超导真空容器，用磁场把一粒反物质小球悬在正中。环日加速器近四年全功率运转制造反物质，星环集团拥有一万五千发这样的子弹。投降时，战士们把金黄色的弹链堆到一起，交出全部反物质。',
    note: '武器库舱室、收纳架与步枪陈列均为同人推演。这里只展示弹链与自卫装备，不涉及曲率实验装置。'
  }
];

const builders = [cityRing, cityStreets, sculpture, accelerator, spaceport, armory];

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : CUT_REACH - slice * 2 * CUT_REACH;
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
    finishes.siege.value = effect;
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
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}
