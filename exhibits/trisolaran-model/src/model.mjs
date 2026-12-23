import { Box3, Group, Mesh, Vector3 } from 'three';
import { bombBall, controller, deck, frame, pedestal, plainBall } from './components.mjs';
import { optics } from './optics.mjs';
import { createOrbits } from './orbits.mjs';
import { BALL, FLIGHT, restPosition } from './layout.mjs';

export const catalog = [
  {
    title: '金属基座', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '汪淼走进废弃化工厂的职工食堂时，最先注意到的就是大厅正中的这件东西：三颗银色球体在一个金属基座上空翻飞。在场的三百多人却几乎没人多看它一眼——他们的注意力全在站在破饭桌上的潘寒身上。',
    note: '原著只写了“金属基座”。车削钢制的台身、脚环与腰线饰环、正面铭牌和散热栅格均为同人推演。'
  },
  {
    title: '控制与电源舱', tag: '同人推演', digit: '02', travel: [-1.3, 0, 0],
    detail: '要让三颗球在空中持续翻飞、既不坠落也不相撞，就得不停地测量球的位置，再逐个调节线圈电流。这里设想基座内藏着一座小机架：三块控制电路板、环形变压器、滤波电容和散热风扇，线束向上通往线圈阵列。',
    note: '原著没有描写模型内部，汪淼也只是“猜测”它基于磁悬浮原理。整个舱段为同人推演。'
  },
  {
    title: '磁悬浮线圈阵列', tag: '原著 / 推演', digit: '03', travel: [0, 0.3, 0],
    detail: '汪淼猜测这件装置利用了磁悬浮。这里把它画成铁质磁轭盘上的七个电磁线圈，中央一个、外圈六个，之间嵌着位置传感器；哪颗球飞到哪个线圈上方，那个线圈就加大电流，把球托住或推开。',
    note: '“磁悬浮”出自汪淼的猜测，并非书中确认的事实；线圈的数量、排列和发光效果均为同人推演。开启左下角「三体运动」，线圈会随球的位置明暗起伏。'
  },
  {
    title: '定位支架', tag: '同人推演', digit: '04', travel: [1.45, 0, 0],
    detail: '三根细立柱从基座脚环升起，顶端由一道冠环连成一体。立柱上和冠环中央装着朝内的光学传感头，从多个角度追踪三颗球，把位置交给基座里的控制器。',
    note: '原著没有提到支架或护罩。围捕时叛军能直接伸手抓住翻飞的球，可见球体是敞开的，所以这里只做了不遮挡的细立柱，没有加透明罩。全部为同人推演。'
  },
  {
    title: '两颗普通银球', tag: '原著 / 推演', digit: '05', travel: [0, 0.55, 0],
    detail: '三颗银球每个比保龄球略小，在空中的轨道完全随机——汪淼说他亲眼看到了真正的三体运动。围捕时三名叛军各抓起一颗，声称都是原子弹；爆炸物专家扔来一把弹簧秤，前两颗一称就被扔到了地上。',
    note: '一称就露馅，说明这两颗很轻。镜面薄壳、空腔、赤道加强环、中央永磁体与支撑辐条均为同人推演。'
  },
  {
    title: '核弹银球', tag: '原著 / 推演', digit: '06', travel: [0, 0.55, 0],
    detail: '第三颗装进袋子挂上弹簧秤，标尺一下落到底，专家确认里面装有重元素裂变材料。史强趁抱球的女孩分神开枪击中它：外围的常规炸药被引爆、打散，无法向心压缩中心的核装料，核爆没有发生，但大厅里的人都受到了严重辐射。',
    note: '外观与另两颗无从分辨，原著里要靠称重才认出它。剖面中的外壳、常规炸药层、推挤层、裂变核芯与雷管，是依据专家“外围炸药向心压缩”的说法所作的同人推演，层厚与雷管布置均非原著描写。'
  }
];

const builders = [pedestal, controller, deck, frame];
const BALL_PART = [4, 4, 5];           // part index of each simulated ball
export const STILL = 7.5;              // simulated moment shown when motion is reduced

// Section plane sweeps from in front of the instrument (z = 0.64) to behind it
// and passes the axis exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.64 - slice * 1.28;
}

// Motion fades out while the instrument is cut, opened or a part is isolated.
export function motionFor({ effect = 0, spread = 0, slice = 0, isolation = 0 }) {
  const open = Math.min(1, Math.max(spread, slice) / 0.1);
  return effect * (1 - isolation) * (1 - open * open * (3 - 2 * open));
}

const ballBox = i => new Box3().setFromCenterAndSize(new Vector3(...restPosition(i)), new Vector3().setScalar(BALL.radius * 2));

// Assembled bounding boxes, built once and shared by framing.
let assembled;
export function bounds() {
  if (!assembled) {
    assembled = builders.map(build => {
      const geometry = build();
      geometry.computeBoundingBox();
      return geometry.boundingBox.clone();
    });
    assembled.push(ballBox(0).union(ballBox(1)), ballBox(2));
  }
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const orbits = createOrbits();
  const boxes = bounds().map(box => box.clone());
  const parts = catalog.map((item, i) => {
    const part = new Group();
    part.name = item.title;
    part.userData.looks = [];
    part.userData.center = boxes[i].getCenter(new Vector3());
    part.userData.travel = new Vector3(...item.travel);
    root.add(part);
    return part;
  });
  const attach = (i, geometry) => {
    const look = finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    look.uniforms.lift.value = body.position;
    parts[i].add(body);
    parts[i].userData.looks.push(look);
    return body;
  };
  builders.forEach((build, i) => attach(i, build()));
  const plain = plainBall(), bomb = bombBall();
  const balls = BALL_PART.map((i, b) => {
    const body = attach(i, b === 2 ? bomb : plain);
    body.userData.rest = new Vector3(...restPosition(b));
    body.position.copy(body.userData.rest);
    return body;
  });
  const center = new Vector3(...FLIGHT.center);
  const local = new Vector3();
  let lastTime = 0, motion = 0;

  function pose(state = {}) {
    const {
      spread = 0, slice = 0, time = 0, steady = false,
      selected = -1, hover = -1, isolated = -1, isolation = 0
    } = state;
    motion = motionFor({ effect: state.effect ?? 0, spread, slice, isolation: isolated === -1 ? 0 : isolation });
    if (motion < 0.001) {
      motion = 0;
      orbits.advance(0);
    } else if (steady) {
      orbits.advance(STILL);
    } else {
      orbits.advance(orbits.time + Math.min(0.05, Math.max(0, time - lastTime)));
    }
    lastTime = time;
    balls.forEach((ball, b) => {
      const p = orbits.positions;
      ball.position.set(p[b * 3], p[b * 3 + 1], p[b * 3 + 2]).add(center)
        .sub(ball.userData.rest).multiplyScalar(motion).add(ball.userData.rest);
      finishes.balls.value[b].copy(ball.position);
    });
    finishes.drive.value = state.effect ?? 0;
    finishes.clock.value = steady ? 0 : time;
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

  // Only part meshes carry userData.index; effect meshes hung on the groups
  // are skipped, as are hits in front of the section plane (in part space,
  // matching the shader's position + lift).
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        parts[index].worldToLocal(local.copy(hit.point));
        if (local.z > cut + 1e-5) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  return {
    root, parts, boxes, balls, orbits, pose, pick, section: finishes.cutZ,
    get motion() { return motion; }
  };
}
