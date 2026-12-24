import { Box3, Group, Mesh, Vector3 } from 'three';
import { bridge, drive, habitat, hull, hullHalf, hullSpine, seaTank, weapons } from './components.mjs';
import { LIFT, TANK } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '主舰体外壳', tag: '原著 / 推演', digit: '01', travel: new Vector3(0, 0, 0),
    detail: '自然选择号是危机纪元人类太空舰队的恒星级战舰，能够脱离基地在深空中长期航行。原著几乎没有描写它的外形，这里把它推演为一艘修长的纺锤形舰体：冷白色陶瓷合金面板之间嵌着暗灰色肋环与背脊，舷侧的暖色舷窗属于居住区。',
    note: '外形、约 860 米的全长与面板分割均为同人推演。剖视时可以看到外壳内衬、环形肋骨与三道舱壁。'
  },
  {
    title: '舰桥与作战指挥舱', tag: '原著 / 推演', digit: '02', travel: new Vector3(0, LIFT, 0),
    detail: '战舰的指挥中枢。原著中，章北海在这艘舰上下达了“前进四”——最大推力——的指令，让自然选择号突然脱离舰队、驶向太阳系外，几艘恒星级战舰随即奉命追击，其中就有蓝色空间号。',
    note: '椭球形指挥舱、环形控制台、中央全息台与前视屏的布局为同人推演。'
  },
  {
    title: '深海加速液舱', tag: '原著设定', digit: '03', travel: new Vector3(0, LIFT, 0),
    detail: '高加速航行时，舰员必须进入“深海状态”：整个人浸没在深海加速液中，液体同样充满肺部，使身体内外受力均衡，从而承受远超常人极限的过载。战舰以最大推力加速前，舰员都要先进入这种状态。',
    note: '圆柱形液舱、3 排 × 6 个浸没舱与中央管柱为同人推演。开启「前进四」时，液舱会注满发光的加速液。'
  },
  {
    title: '生态与居住环', tag: '同人推演', digit: '04', travel: new Vector3(0, LIFT, 0),
    detail: '原著中，逃离太阳系的战舰很快发现，舰上的物资与配件不足以让所有舰船抵达新的星系，这正是“黑暗战役”的根源。长期深空航行离不开闭环生态，这里推演出一个鼓形生态环：内壁铺设农田与居住楼群，轴心的人造日光带提供照明。',
    note: '鼓形环、农田、楼群、轮辐与日光带全部为同人推演；为保持点选准确，环体在模型中保持静止。'
  },
  {
    title: '武器系统', tag: '原著 / 推演', digit: '05', travel: new Vector3(0, -1.15, 0),
    detail: '危机纪元的恒星级战舰装备激光、电磁动能武器与核弹。在追击之后的黑暗战役里，蓝色空间号抢先以次声波氢弹发动攻击，自然选择号在这场战役中被摧毁。',
    note: '腹部双轨电磁炮、两舷下方激光炮塔与导弹舱盖的形制和位置均为同人推演。拆解时武器系统向下脱离。'
  },
  {
    title: '聚变推进段', tag: '原著 / 推演', digit: '06', travel: new Vector3(-0.75, 0, 0),
    detail: '恒星级战舰以核聚变发动机推进。“前进四”是推进系统的最大推力档位，章北海正是用这一档，让自然选择号在舰队反应过来之前远远脱离。',
    note: '尾部巨大的环形推进环、12 个环形喷口、中央主喷口与散热翼为同人推演。可以开启左下角的「前进四」。'
  }
];

const builders = [
  () => hull(),
  () => bridge(),
  () => seaTank().body,
  () => habitat(),
  () => weapons(),
  () => drive()
];

// Cosine of the radial wedge: zero is closed, 50% opens the near half.
export function cutFor(slice) {
  return slice < 0.0001 ? 1 : Math.cos(Math.PI * slice);
}

export const TANK_FLOOR = -TANK.radius, TANK_TOP = TANK.radius;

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
  const boxes = bounds().map(box => box.clone());
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometries = i === 0
      ? [[hullHalf(true), true], [hullHalf(false), true], [hullSpine(), false]]
      : [[build(), false]];
    const looks = [];
    for (const [geometry, shell] of geometries) {
      const look = shell && looks.length ? looks[0] : finishes.material(shell);
      if (!looks.includes(look)) looks.push(look);
      const body = new Mesh(geometry, look);
      body.userData.index = i;
      body.userData.cutShell = shell;
      part.add(body);
    }
    part.userData.looks = looks;
    part.userData.center = boxes[i].getCenter(new Vector3());
    root.add(part);
    return part;
  });
  const [top, bottom] = parts[0].children;
  const local = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.emission.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    finishes.level.value = effect < 0.001 ? TANK_FLOOR - 0.05 : TANK_FLOOR + (TANK_TOP - TANK_FLOOR + 0.02) * Math.min(1, effect);
    finishes.cut.value = cutFor(slice);
    finishes.spread.value = spread;
    top.position.y = spread * .68;
    bottom.position.y = -top.position.y;
    top.rotation.x = -.42 * spread;
    bottom.rotation.x = .42 * spread;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale).addScaledVector(catalog[i].travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  function pick(ray) {
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined) continue;
      if (hit.object.userData.cutShell && finishes.cut.value < 1) {
        hit.object.worldToLocal(local.copy(hit.point));
        if (local.z / Math.max(Math.hypot(local.y, local.z), 1e-5) > finishes.cut.value) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, uniforms: finishes.uniforms };
}
