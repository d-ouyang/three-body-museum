import { Box3, Group, Mesh, Vector3 } from 'three';
import { bigDishes, dishRow, glassesShell, laboratory, lensModule, plinth } from './components.mjs';
import { ROOF_LIFT, cutFor } from './layout.mjs';
import { pulseAt } from './morse.mjs';
import { optics } from './optics.mjs';

export { cutFor };

export const catalog = [
  {
    title: '3K 眼镜', tag: '原著 / 推演', digit: '01', travel: [0, 0.6, 0],
    detail: '沙瑞山的团队为首都天文馆做的科普小玩意儿，馆里一共有二十副。左边的按钮是开关，右边的旋钮调节光度。汪淼拿到手时觉得，它很像自己刚用过的 V 装具里的头盔显示器。打开开关、抬头看天，他看见的不是星空，而是一片发着暗红微光的天幕。',
    note: '原著只交代了“像头盔显示器”和左右两个控制件。护目镜式外壳、面罩软垫、头带与指示灯的造型均为同人推演。'
  },
  {
    title: '镜片与波长转换模块', tag: '原著 / 推演', digit: '02', travel: [0, 0.28, 0.5],
    detail: '原著的说法是：如今的技术已能把当年发现 3K 背景辐射的喇叭形天线做成眼镜大小，再在眼镜里设置一套转换系统，把接收到的微波波长压缩七个数量级，变成红光。所以戴上它，城市里的微波源化作一团团朦胧光晕，天空则透出大爆炸的余温。',
    note: '每只眼前一只方形喇叭天线、一根转换管、一枚暗红镜片，两眼之间一块转换电路——这套内部结构为同人推演。开启「宇宙闪烁」时，镜片随天幕同步发光。'
  },
  {
    title: '九米天线阵列', tag: '原著设定', digit: '03', travel: [0.2, 0.22, -0.1],
    detail: '密云射电天文观测基地的标志：二十八面直径九米的抛物面天线在暮色中一字排开，像一排钢铁植物。沙瑞山抱怨移动通信的干扰让它们成了“聋子的耳朵”。凌晨一点前聚光灯熄灭，天线成了夜空下的黑色剪影，以同一仰角齐齐仰望宇宙，仿佛在等待着什么。',
    note: '展台上只用九面天线示意整排阵列，相对比例与天线座结构为同人推演。'
  },
  {
    title: '五十米射电望远镜', tag: '原著 / 推演', digit: '04', travel: [-0.15, 0.3, -0.25],
    detail: '在九米天线阵列的尽头，矗立着两台 2006 年建成的五十米口径射电望远镜。汪淼驱车驶近时，它们让他想起了杨冬母女合影背后的那面巨大天线。',
    note: '为了放进展台，大小天线的比例被大幅压缩；底座机房、塔座、叉臂、背架与四脚馈源支撑为同人推演。'
  },
  {
    title: '卫星数据实验室', tag: '原著 / 推演', digit: '05', travel: [-0.3, 0.12, 0.25],
    detail: '沙瑞山的实验室不大，主机房挤满卫星数据接收设备，三台终端分别显示 COBE、WMAP 与 Planck 三颗卫星的数据。背景辐射的实时曲线本该是一条 2.726 K 的绿色直线；凌晨一点，它变红并出现间隔不一的尖峰，乌鲁木齐射电观测基地的曲线也同步波动。汪淼把打印出的曲线对照莫尔斯电码表，读出的正是倒计时。',
    note: '机房外形、桌面与机柜布局、屋顶小天线均为同人推演。拆解时屋顶会掀开；开启「宇宙闪烁」后，终端上的直线变红并跳出尖峰。'
  },
  {
    title: '天文馆展台与眼镜箱', tag: '原著 / 推演', digit: '06', travel: [0, 0, 0],
    detail: '凌晨，被叫醒的天文馆工作人员交给汪淼一只手提箱，里面是五副充好电的 3K 眼镜。汪淼在新天文馆的玻璃幕墙外戴上它，看见整个太空成一个整体在同步闪烁，“仿佛整个宇宙只是一盏风中的孤灯”。',
    note: '圆形展台、展架与展牌为同人推演。手提箱里还躺着四副眼镜，第五副就是展架上的这一副。'
  }
];

const builders = [
  () => [[glassesShell()]],
  () => [[lensModule()]],
  () => [[dishRow()]],
  () => [[bigDishes()]],
  () => { const { body, roof } = laboratory(); return [[body], [roof, true]]; },
  () => [[plinth()]]
];

// Assembled bounding boxes, built once and shared by framing.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const box = new Box3();
    for (const [geometry] of build()) {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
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
    const look = finishes.material();
    const box = new Box3();
    for (const [geometry, roof] of build()) {
      const body = new Mesh(geometry, look);
      body.userData.index = i;
      body.userData.roof = !!roof;
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox);
      part.add(body);
    }
    part.userData.looks = [look];
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.effect.value = effect;
    finishes.pulse.value = pulseAt(time, steady);
    finishes.steady.value = steady ? 1 : 0;
    finishes.cutZ.value = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      const lift = Math.max(spread, isolated === i ? isolation : 0);
      for (const child of part.children) if (child.userData.roof) child.position.y = ROOF_LIFT * lift;
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  // Only part meshes carry userData.index; effect meshes are skipped, as are
  // hits in front of the section plane.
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, glow: finishes };
}
