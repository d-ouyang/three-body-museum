import { Box3, Group, Mesh, Vector3 } from 'three';
import { bomb, cables, capsule, dewar, monitors, sail } from './components.mjs';
import { FISSION, ROUTE, cycle, restSlot, slot } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '辐射帆', tag: '原著 / 推演', digit: '01', travel: [0.62, 0.22, 0],
    detail: '阶梯飞行器自身没有任何动力，全靠这面巨帆承接身后核爆的辐射。原著中，它是一张能被辐射推动的软性薄膜，起航时面积二十五平方千米、质量只有九点三公斤；在同步轨道展开时曾把阳光反射回北半球，地面上看是一团慢慢暗下去的橘红色光斑。',
    note: '整个飞行器“像一个沿航行方向横放的巨大的降落伞”是原著的说法；帆面的曲率、径向与环向加强缝线、帆缘卷边为同人推演。可以开启左下角的「核弹推进」。'
  },
  {
    title: '帆索', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '四根帆索把太空舱远远拖在帆后，好让舱体避开核爆最猛烈的辐射。原著写它们由纳米材料“飞刃”制成，长五百千米，细到只有蛛丝的十分之一，肉眼看不见。正是其中一根在木星轨道附近断裂，帆开始卷曲，飞行器偏离航线，从此失去踪迹。',
    note: '模型把五百千米的索长压缩到与帆同一量级，并把索加粗到能看见、能点选；两端的收口件为同人推演。'
  },
  {
    title: '球形太空舱', tag: '原著 / 推演', digit: '03', travel: [-0.6, 0, 0],
    detail: '有效载荷装在一个直径四十五厘米的球形舱里。舱外覆盖蒸发散热层，每次核爆都会蒸发掉一层，既带走热量，也让舱体越来越轻：起航时八百五十克，加速段结束时只剩五百一十克。程心想为云天明带上的种子，最后由航天育种部门另行挑选后放进了舱里。',
    note: '外壳分层、金箔内壁、拖曳吊耳、种子小管与支撑架的样子为同人推演；模型中舱体被放大，远比真实比例显眼。'
  },
  {
    title: '冷冻大脑容器', tag: '原著 / 推演', digit: '04', travel: [-0.6, 0.6, 0],
    detail: '云天明的大脑在脑切除手术后立即被超低温冷冻。手术台上的容器是一只约一米高的不锈钢圆柱形绝热罐，液氦白雾沿罐壁流下；送上飞行器时，大脑只能装进远比它小的舱体。维德的判断是：能复活深冻人体的文明，也能复活一个大脑。',
    note: '原著没有描写大脑在舱内如何存放。这只小型绝热罐、霜白的顶盖与罐中大脑的形态均为同人推演，仅借用了“圆柱形绝热容器”的意象。'
  },
  {
    title: '航线核弹', tag: '原著 / 推演', digit: '05', travel: [0.12, -0.42, 0],
    detail: '核弹不在飞船上，而是预先布设在航线上——这是程心方案的关键。从地球到木星轨道布下了一千零四枚当量不同的核弹，三分之二是裂变弹，其余是氢弹。每枚都带位置控制发动机，在帆经过、两者只隔几百米时于帆后起爆；改变交错距离就能改变推力方向，从而操纵航向。',
    note: '这里只展示一小段航线上的六枚（四枚裂变弹、两枚氢弹，按原著比例）。弹体外形、色环、内部装药示意与尾部发动机布置均为同人推演。'
  },
  {
    title: '航线监测器', tag: '原著 / 推演', digit: '06', travel: [0.3, -0.62, -0.2],
    detail: '原著提到，加速航段上还巡行着大量探测器，监测飞行器的航向和速度，以便及时调整下一枚核弹的位置。帆索断裂也是它们发现的：巨帆反射光的频谱显示帆面开始卷曲。',
    note: '探测器的数量与外形原著未写。金箔箱体、太阳能翼与指向帆面的天线和望远镜均为同人推演。'
  }
];

const builders = [sail, cables, capsule, dewar, null, monitors];
const shapes = { fission: null, fusion: null };
const bombShape = fission => {
  const key = fission ? 'fission' : 'fusion';
  return (shapes[key] ??= bomb(fission));
};

export const routeX = s => ROUTE.blast + ROUTE.spacing * s;
// Bombs shrink away as they reach the blast point and grow back at the far end.
export function bombScale(s) {
  const n = ROUTE.count;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return smooth(0, 0.35, s) * (1 - smooth(n - 0.4, n, s));
}

// Section plane sweeps from in front of the craft (z = 1.08) to behind it and
// passes the axis exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.08 - slice * 2.16;
}

function routeBox() {
  const a = bombShape(true), b = bombShape(false);
  a.computeBoundingBox();
  b.computeBoundingBox();
  const box = a.boundingBox.clone().union(b.boundingBox);
  return new Box3(
    new Vector3(routeX(0) + box.min.x, ROUTE.y + box.min.y, ROUTE.z + box.min.z),
    new Vector3(routeX(ROUTE.count) + box.max.x, ROUTE.y + box.max.y, ROUTE.z + box.max.z)
  );
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    if (!build) return routeBox();
    const geometry = build();
    geometry.computeBoundingBox();
    return geometry.boundingBox.clone();
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = bounds().map(box => box.clone());
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const look = finishes.material();
    const meshes = build ? [new Mesh(build(), look)] : FISSION.map((fission, k) => {
      const mesh = new Mesh(bombShape(fission), look);
      mesh.position.set(routeX(restSlot(k)), ROUTE.y, ROUTE.z);
      return mesh;
    });
    for (const mesh of meshes) {
      mesh.userData.index = i;
      part.add(mesh);
    }
    part.userData.meshes = meshes;
    part.userData.look = look;
    part.userData.center = boxes[i].getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    root.add(part);
    return part;
  });
  const bombs = parts[4].userData.meshes;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const firing = effect > 0.001;
    const { u, age } = cycle(time, steady);
    finishes.clock.value = steady ? 0 : time;
    finishes.power.value = effect;
    finishes.age.value = firing ? age : 9;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    const surge = firing ? effect * 0.05 * Math.exp(-age * 2.4) * (1 - Math.exp(-age * 18)) : 0;

    bombs.forEach((mesh, k) => {
      const s = firing ? slot(k, u) : restSlot(k);
      const size = firing ? bombScale(s) : 1;
      mesh.position.set(routeX(s), ROUTE.y, ROUTE.z);
      mesh.scale.setScalar(Math.max(0.0001, size));
      mesh.visible = size > 0.02;
    });

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      if (i < 4) part.position.x += surge;
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      part.userData.look.uniforms.chosen.value = glow;
    }
  }

  // Only part meshes carry userData.index; effect meshes hung on the groups
  // are skipped, as are hidden bombs and hits in front of the section plane.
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, clock: finishes };
}
