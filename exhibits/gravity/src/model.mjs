import { BufferGeometry, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three';
import { innerModules } from './components.mjs';
import { optics } from './optics.mjs';

// 1500 m cylindrical battleship scaled to 3.60 world units (x in [-1.8, 1.8]).
// Radius is a clean, Platonic cylinder (0.48 units = ~200 m diameter) with
// minimal beveled end rims.
export const LENGTH = 3.6;
export const HALF_LEN = 1.8;
export const HULL_RADIUS = 0.48;

export const catalog = [
  {
    title: '白色圆柱舰体', tag: '原著设定', x: 0, travel: 0, size: 3.6, digit: '01',
    detail: '末日战役后地球建造的第一艘恒星级战舰，全长 1500 米。外形呈极其规则的白色圆柱体，仿佛柏拉图理想世界中的基本几何体。整艘船体本身就是一座可星际航行的引力波发射天线。',
    note: '表面分布着透出灯光的舷窗与外侧舰廊；剖视与拆解为观察手段。'
  },
  {
    title: '一号广场穹顶', tag: '原著设定', x: -1.46, travel: -0.92, size: 0.82, digit: '02',
    detail: '位于圆柱形舰体最前端的一号广场，笼罩在一座半球形透明罩下。站在穹顶之中几乎感觉不到罩体存在，仿佛直接置身深空。',
    note: '舰首半球形透明罩与环状观景甲板。'
  },
  {
    title: '简并态振动弦', tag: '原著设定', x: -0.45, travel: -0.42, size: 1.48, digit: '03',
    detail: '引力波发射天线的核心——一根不到十纳米粗、却贯穿全舰 1500 米的简并态超密物质弦，半衰期约五十年。启动广播时整根弦剧烈共振，向宇宙各个方向发射引力波。',
    note: '多层金色磁约束环与发光核心为可视化推演。可点击左下角开启「引力波广播」。'
  },
  {
    title: '作战与生态舱段', tag: '原著 / 推演', x: 0.36, travel: 0.14, size: 0.86, digit: '04',
    detail: '环绕中轴布置的作战中心、冬眠舱与居住甲板，串联起外侧舰廊与舷窗。匀速巡航时全舰失重，从舰尾飘到舰首无需攀爬。',
    note: '三组环形甲板与透光舷廊为同人结构推演。'
  },
  {
    title: '发射控制球形舱', tag: '原著设定', x: 0.96, travel: 0.56, size: 0.62, digit: '05',
    detail: '藏在舰尾的一座小型加固球形舱，如同保险箱般与舰上其他系统完全物理隔离。舰长也没有进入密码，只响应地球执剑人的中微子信号——也是老亨特烧熔弹的目标。',
    note: '外部防爆加固环与中微子接收环为推演。'
  },
  {
    title: '三联聚变发动机', tag: '原著设定', x: 1.48, travel: 0.98, size: 0.86, digit: '06',
    detail: '舰尾圆柱体顶端并列着三个巨大的聚变发动机喷口。匀速巡航时聚变堆维持最低功率运行，喷口只透出黯淡的红光，如同地球上的晚霞。',
    note: '开启「引力波广播」后可观察全舰共振状态。'
  }
];

export function radiusAt(x) {
  const ax = Math.abs(x);
  if (ax > HALF_LEN) return 0;
  // Crisp Platonic cylinder with subtle 0.04 beveled end caps
  if (ax > HALF_LEN - 0.04) {
    const t = (HALF_LEN - ax) / 0.04;
    return HULL_RADIUS * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
  }
  return HULL_RADIUS;
}

function hullHalf(upper) {
  const axial = 128, around = 80;
  const vertices = [], normals = [], indices = [];
  for (let i = 0; i <= axial; i++) {
    const u = i / axial;
    const x = -HALF_LEN + LENGTH * u;
    const r = radiusAt(x);
    const eps = 0.002;
    const dr = (radiusAt(Math.min(HALF_LEN, x + eps)) - radiusAt(Math.max(-HALF_LEN, x - eps))) / (2 * eps);
    const scale = 1 / Math.hypot(1, dr);
    for (let j = 0; j <= around; j++) {
      const theta = (j / around + (upper ? 0 : 1)) * Math.PI;
      const sn = j === 0 || j === around ? 0 : Math.sin(theta);
      const cs = Math.cos(theta);
      vertices.push(x, r * sn, r * cs);
      normals.push(-dr * scale, sn * scale, cs * scale);
      if (j === around || i === axial) continue;
      const a = i * (around + 1) + j, b = a + around + 1;
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const materials = catalog.map((_, i) => finishes.material(i === 0));
  const parts = catalog.map(({ title }, i) => {
    const part = new Group();
    part.name = title;
    const geometries = i === 0 ? [hullHalf(true), hullHalf(false)] : [innerModules[i - 1]()];
    for (const geometry of geometries) {
      const body = new Mesh(geometry, materials[i]);
      body.userData.index = i;
      part.add(body);
    }
    root.add(part);
    return part;
  });
  const [top, bottom] = parts[0].children;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, broadcast = 0, time = 0,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = time;
    finishes.broadcast.value = broadcast;
    finishes.cut.value = slice < 0.0001 ? 1 : Math.cos(Math.PI * slice);
    finishes.spread.value = spread;
    top.position.y = spread * 0.78;
    bottom.position.y = -top.position.y;
    top.rotation.x = -0.35 * spread;
    bottom.rotation.x = 0.35 * spread;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i], entry = catalog[i];
      part.position.x = entry.x + entry.travel * spread;
      const other = isolated !== -1 && isolated !== i;
      part.scale.setScalar(other ? Math.max(0.0001, 1 - isolation) : 1);
      part.visible = !(other && isolation > 0.997) &&
        (i === 0 || spread > 0.0001 || slice > 0.0001 || isolated === i);
      materials[i].uniforms.chosen.value = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
    }
  }

  function pick(ray) {
    const hits = ray.intersectObjects(parts.filter(group => group.visible), true);
    for (const hit of hits) {
      const id = hit.object.userData.index;
      if (id === 0 && finishes.cut.value < 1) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z / Math.max(Math.hypot(test.y, test.z), 1e-5) > finishes.cut.value) continue;
      }
      return id;
    }
    return -1;
  }

  pose();
  return { root, parts, pose, pick };
}
