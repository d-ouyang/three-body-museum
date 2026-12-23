import { CircleGeometry, Group, Mesh, Vector3 } from 'three';
import { arm, casing, core, engine, film, receiver } from './components.mjs';
import { optics } from './optics.mjs';
import { FILM } from './layout.mjs';

export const catalog = [
  {
    title: '油膜物质包裹层', tag: '原著设定', digit: '01', travel: [2.2, 0, 0],
    detail: '油膜物质采自海王星星环，受高温会变成迅速扩散的气体，随后在太空中冷凝成纳米级尘埃，而且这种尘埃很难被太阳风吹散。雪地工程把它直接裹在氢弹外面：整颗弹成了一个透明的球，能看见里面的氢弹，像一颗玻璃弹球，光洁的球面上映着一轮小小的太阳。',
    note: '透明球体与球面倒影来自原著。球体与弹体的比例原著未写，为同人推演；球面边缘的彩虹干涉色借“油膜”之名点缀，也是推演。'
  },
  {
    title: '恒星型氢弹弹体', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '雷迪亚兹在危机初期推动研制的超大当量氢弹。它的聚变过程模仿恒星，火球能持续燃烧数分钟，被称作“小太阳”。原著中前战争时期遗留的一颗恒星型氢弹是长五米、直径一点五米的圆柱体，本页按这一比例制作弹体。',
    note: '圆柱外形与长径比依据原著；穹顶端盖、金色箍环、加强筋和舱盖板均为同人推演。'
  },
  {
    title: '恒星结构聚变芯', tag: '原著 / 推演', digit: '03', travel: [0.78, 0, 0],
    detail: '原著说这种核弹的“聚变结构与恒星很相似”，要在极短时间内重现恒星的演化，建造它的数学模型本质上就是一颗恒星的模型，因此要等巨型计算机出现才能实现。这里把弹芯想象成一颗微缩恒星：中心是核心，外面依次包着辐射层与对流层。',
    note: '弹芯的分层、两端裂变触发器、辐射通道与燃料环全部是同人推演，原著没有描写内部构造。剖视时可以看到各层的切面。'
  },
  {
    title: '等离子发动机', tag: '原著 / 推演', digit: '04', travel: [0, -0.55, 0],
    detail: '罗辑领导雪地工程时，提议在每颗核弹上装小型离子发动机，让它在轨道上有一定机动能力：既能调整各处尘埃云的密度，也能把氢弹当作直接攻击的“太空地雷”。画面里的油膜球缓缓转动，转轴一极有个小小的凸起，就是等离子发动机。',
    note: '装在自转轴一极是原著描写；发动机的形状、喷口与四台姿控喷口为同人推演。'
  },
  {
    title: '摇篮信号接收器', tag: '原著 / 推演', digit: '05', travel: [0, 0.55, 0],
    detail: '黑暗森林威慑建立时，罗辑手腕上的生命体征监测仪通过摇篮系统连到雪地工程的全部核弹，信号每秒一次，维持核弹的非触发状态。信号一旦消失，核弹就会引爆，尘埃云会让太阳闪烁，把三体世界的坐标发向宇宙。',
    note: '原著只写了信号链路，没有描写弹上的接收装置；这里放在发动机对面一极的天线组和指示灯为同人推演。'
  },
  {
    title: '释放机械臂', tag: '同人推演', digit: '06', travel: [-0.55, 0, 0],
    detail: '设想中的部署工具：运输飞船伸出的桁架臂用三指夹爪托住油膜球，把它送到预定轨道位置后松开。原著在尘埃云追踪水滴一节里写到，“太平洋”号用机械臂把油膜物质球体放到氢弹周围，这里借用了这个思路。',
    note: '雪地工程怎样部署核弹原著没有交代，机械臂的造型与夹持方式都是同人推演。'
  }
];

const builders = [film, casing, core, engine, receiver, arm];
export const FILM_PART = 0;

// Section plane sweeps from in front of the sphere (z = 1.2) to behind it and
// passes the bomb axis exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.2 - slice * 2.4;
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
  let cap;
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const look = i === FILM_PART ? finishes.film() : finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    part.userData.looks = [look];
    if (i === FILM_PART) {
      body.renderOrder = 3;
      const capLook = finishes.cap();
      cap = new Mesh(new CircleGeometry(FILM.radius, 112), capLook);
      cap.raycast = () => {};
      cap.renderOrder = 4;
      part.add(cap);
      part.userData.looks.push(capLook);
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
    spread = 0, slice = 0, effect = 0,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.flare.value = effect;
    finishes.fade.value = 1 - 0.72 * effect;
    const cut = finishes.cutZ.value = cutFor(slice);
    const span = Math.abs(cut) < FILM.radius ? Math.sqrt(FILM.radius ** 2 - cut ** 2) : 0;
    cap.visible = span > 0.001;
    cap.position.z = cap.visible ? cut : 0;
    cap.scale.set(cap.visible ? span : 1, cap.visible ? span : 1, 1);
    cap.material.uniforms.size.value = cap.scale.x;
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

  // Only part meshes carry userData.index; the film's section cap and effect
  // meshes are skipped, as are hits in front of the section plane.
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
