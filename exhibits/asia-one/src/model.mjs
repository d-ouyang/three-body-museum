import { Group, Mesh, Vector3 } from 'three';
import { city, hull, northCap, port, suns, thruster } from './components.mjs';
import { optics } from './optics.mjs';
import { CUT_REACH, SOUTH } from './layout.mjs';

export const catalog = [
  {
    title: '旋转圆筒舱壁', tag: '原著 / 推演', digit: '01', travel: [0, 1.0, 0],
    detail: '亚洲一号是掩体工程最早建成的太空城之一，呈规则的圆筒形，长四十五千米、直径八千米。整座城市绕长轴旋转，用离心力模拟重力；按惯例，长轴取南北方向。站在城里抬头，看到的“天空”其实是圆筒另一侧的大地。',
    note: '长径比按原著尺寸建模。舱壁厚度为示意放大，外壁的深浅壁板、纵向肋条、环箍与三条透光舷窗带均为同人推演。开启「人造太阳」后圆筒会缓缓旋转，舷窗会映出内壁城市的白昼与灯火。'
  },
  {
    title: '内壁城市', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '城市铺满圆筒内壁，内部面积约三百五十九平方千米，最多时住过两千多万人，后来新城陆续建成，人口降到九百万。建筑整齐划一，都是不加装饰的银灰色长方体，几乎全用金属建成，让程心想起小时候的铝饭盒；楼群间有绿地、水塘、蓝色操场的学校，路边种着像梧桐的阔叶树。',
    note: '街区网格、建筑密度与高度、公园和水塘的分布均为同人推演。单件查看时会自动剖开前半圈，露出内壁上的街区。'
  },
  {
    title: '人造太阳', tag: '原著 / 推演', digit: '03', travel: [0, -0.85, 0],
    detail: '三个人造太阳悬浮在失重的中轴线上，彼此相隔约十千米，都靠核聚变发光，按二十四小时一昼夜调节明暗：白天是耀眼的黄白色，黄昏转为柔和的橘红，入夜后暗到月光的程度并变成银色。零重力区聚集的云沿轴线连成一道白色云轴。',
    note: '太阳的球形外观、大小和环绕的约束环为同人推演，原著没有写它们的尺寸。开启「人造太阳」可以看到昼夜循环与云轴。'
  },
  {
    title: '北端圆盘与轴心电梯', tag: '原著 / 推演', digit: '04', travel: [0.5, 0, 0],
    detail: '城市的最“北”端是一面顶天立地的圆盘，在地面上看不出圆形，只见大地从两侧升起。许多辐条从环绕圆盘的地面汇聚到圆心，每根辐条都是一条电梯轨道；电梯像一间带透明观景面的大厅，越往上重力越小，到圆心时完全失重。圆心就是城市的出入口，乘客从这里进入失重走廊出城。',
    note: '辐条数量、电梯轿厢外形、内侧加强环与轴心出入口的造型均为同人推演。'
  },
  {
    title: '太空港', tag: '原著 / 推演', digit: '05', travel: [0.95, 0, 0],
    detail: '走出失重走廊，就站在城市顶端的圆形广场上，这里是亚洲一号的太空港，停着大批太空艇，许多只有小汽车大小，起飞时的光焰呈幽蓝色。出口周围划着一道醒目的发光红圈：圈外离心力迅速增大，停泊的艇必须锚固，行人要穿黏性鞋。广场完全敞向太空，头顶的星空飞快旋转，却仍有一层贴近地面的薄薄大气。',
    note: '太空艇外形、停泊位置、着陆标线与边缘信标均为同人推演；为便于观看，太空艇按示意放大。'
  },
  {
    title: '城市推进器', tag: '原著 / 推演', digit: '06', travel: [-0.6, 0, 0],
    detail: '城市的“南”端是推进器所在地。太空城群不是木星的卫星，而是在木星轨道外侧与木星同步绕日运行，长期藏在背阳的阴影里；木星引力不断把城市拉近，推进器要不时点火做“位置维持”，耗能巨大。点火时城里能感到来自地下的震动，人造太阳随之移位，再慢慢回到原处；远远望去，正在点火的太空城像一个蓝色的小太阳。',
    note: '主喷管、六台辅助喷管、推进剂球罐与桁架的布置均为同人推演。开启「人造太阳」后，推进器会周期性点火。'
  }
];

const builders = [hull, city, suns, northCap, port, thruster];
const STILL = 2;
export const SPIN_RATE = 0.12;

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : CUT_REACH - slice * 2 * CUT_REACH;
}

// Day/night keyframes: [phase, sun tone, window lights, r, g, b].
const DAY = [
  [0, 0.5, 0.35, 1, 0.72, 0.5],
  [0.1, 1, 0, 1, 0.95, 0.84],
  [0.5, 1, 0, 1, 0.95, 0.84],
  [0.6, 0.62, 0.3, 1, 0.62, 0.36],
  [0.7, 0.2, 1, 0.72, 0.8, 0.96],
  [0.9, 0.2, 1, 0.72, 0.8, 0.96],
  [1, 0.5, 0.35, 1, 0.72, 0.5]
];
export const PERIOD = 30;
const PHASE0 = 0.3;
export const STEADY_PHASE = 0.57;
export function daylight(phase) {
  const t = ((phase % 1) + 1) % 1;
  let k = 0;
  while (k < DAY.length - 2 && DAY[k + 1][0] <= t) k++;
  const [a, b] = [DAY[k], DAY[k + 1]];
  const u = (t - a[0]) / (b[0] - a[0]);
  const mix = i => a[i] + (b[i] - a[i]) * u;
  return { tone: mix(1), lights: mix(2), color: [mix(3), mix(4), mix(5)] };
}
// Position-keeping burns: one soft pulse every 11 s of running time.
export function burnFor(clock) {
  const m = clock % 11;
  return m > 5 && m < 7.5 ? Math.sin(Math.PI * (m - 5) / 2.5) ** 2 : 0;
}

function boxOf(geometry, i) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox.clone();
  if (i !== STILL) {
    const r = Math.max(-box.min.y, box.max.y, -box.min.z, box.max.z);
    box.min.y = box.min.z = -r;
    box.max.y = box.max.z = r;
  } else {
    box.min.y = box.min.z = Math.min(box.min.y, -0.2);
    box.max.y = box.max.z = Math.max(box.max.y, 0.2);
  }
  if (i === 5) box.min.x = SOUTH.exit - SOUTH.plume;
  return box;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map((build, i) => boxOf(build(), i));
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const bodies = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    const look = finishes.material({ rotating: i !== STILL });
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    bodies.push(body);
    const box = boxOf(geometry, i);
    part.userData.look = look;
    part.userData.cutU = look.uniforms.cutZ;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes.map(box => box.clone());
  const light = { power: 0, tone: 1, lights: 0, burn: 0, color: finishes.sunColor.value, angle: 0, cut: 9 };
  let angle = 0, clock = 0, last = 0;
  const test = new Vector3();

  function advance(time, effect, steady) {
    if (!time || steady) {
      angle = clock = 0;
      last = time;
      return;
    }
    const dt = Math.min(0.1, Math.max(0, time - last));
    last = time;
    angle = (angle + dt * SPIN_RATE * effect) % (Math.PI * 2);
    clock += dt * effect;
  }

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    advance(time, effect, steady);
    const day = daylight(steady ? STEADY_PHASE : PHASE0 + clock / PERIOD);
    light.power = finishes.power.value = effect;
    light.tone = finishes.tone.value = day.tone;
    light.lights = finishes.lights.value = day.lights;
    light.burn = finishes.burn.value = steady ? 0 : burnFor(clock) * effect;
    finishes.sunColor.value.setRGB(...day.color);
    light.angle = finishes.spin.value = angle;

    const cut = light.cut = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      let own = cut;
      if (i === STILL) own = cut < -1e-6 ? -9 : 9;
      if (i === 1 && isolated === 1 && isolation > 0) own = Math.min(cut, CUT_REACH * (1 - isolation));
      part.userData.cut = part.userData.cutU.value = own;
      bodies[i].rotation.x = i === STILL ? 0 : angle;

      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      part.userData.look.uniforms.chosen.value = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
    }
  }

  // Only part meshes carry userData.index; effect meshes are skipped, as are
  // hits in front of a part's section plane (tested in unspun part space).
  function pick(ray) {
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const i = hit.object.userData.index;
      if (i === undefined || !hit.object.visible) continue;
      const own = parts[i].userData.cut;
      if (own < -8) continue;
      if (own < 8) {
        parts[i].worldToLocal(test.copy(hit.point));
        if (test.z > own + 1e-5) continue;
      }
      return i;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, light };
}
