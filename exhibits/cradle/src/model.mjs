import { Box3, Group, Mesh, Vector3 } from 'three';
import { plinth, relays, solar, transmitter, vitals, watch } from './components.mjs';
import { cutFor } from './layout.mjs';
import { optics } from './optics.mjs';

export { cutFor };

export const catalog = [
  {
    title: '手腕监测器', tag: '原著 / 推演', digit: '01', travel: [-0.42, 0.28, 0.12],
    detail: '罗辑在墓前抬起左手，露出腕上那块“手表大小”的生命体征监测仪。它连着摇篮系统，每秒发出一次维持信号。两个世纪前，雷迪亚兹在听证会上举起的“摇篮”也是腕表模样：全黑、比普通男表更厚更大。他后来承认那只是改装的手机，与心跳无关；罗辑说自己这套“比雷迪亚兹的要先进许多”。',
    note: '原著只写到手表大小、戴在左手腕上。黑色加厚表壳、表带、内部电路与传感器触点均为同人推演。为便于观看，监测器在展台中被放大。'
  },
  {
    title: '生命体征台', tag: '原著 / 推演', digit: '02', travel: [-0.12, 0.32, 0.18],
    detail: '雷迪亚兹声称摇篮不只监测心跳，还看血压、体温等指标，综合分析后一旦发现异常就停止反触发信号，并且能识别简单的语音命令。罗辑的监测仪“只要活着信号就不会中断”。屏幕上的心电曲线，就是这条维持信号是否还在“摇”的直观读数。',
    note: '心跳、血压、体温与综合分析出自雷迪亚兹的陈述；倾斜屏幕、三路读数窗与外壳造型为同人推演。开启「心跳停止」后曲线会逐渐变平。'
  },
  {
    title: '信号发射器', tag: '原著 / 推演', digit: '03', travel: [0.02, 0.38, -0.12],
    detail: '罗辑说监测仪“通过一个发射器与一套摇篮系统联接”。雷迪亚兹则把腕上装置称为信号发射器，信号经太空链路送出；他在听证会上坦言当时链路尚未建成，信号只发向纽约市内附近。',
    note: '发射器这一名称来自原著；盒体、桅杆与抛物面天线的外形为同人推演。'
  },
  {
    title: '太空链路节点', tag: '原著 / 推演', digit: '04', travel: [0.18, 0.22, -0.22],
    detail: '德国代表指出，信号要经过复杂的通讯链路，毁掉或屏蔽任一节点，再用伪信号源接续，就能让摇篮失效。雷迪亚兹的对策是：每个节点由多个相距很远的坚固单元组成，任一单元失效，整个节点就发出终止反触发的命令。罗辑沿用了这条“摇篮系统的链路”，把每秒一次的维持信号送到日轨核弹。',
    note: '节点、单元与防伪接续的思路来自原著；三枚加固体的外形、间距与内部芯核为同人推演，并不对应原著中的实际距离。'
  },
  {
    title: '日轨核弹示意', tag: '原著 / 推演', digit: '05', travel: [0.52, 0.08, -0.18],
    detail: '维持信号到达雪地工程部署在太阳轨道上的核弹。罗辑在墓前说这些弹共有三千六百一十四枚；工程停顿时，实际入轨的数量远少于计划。信号一旦消失，油膜弹起爆，尘埃云让太阳在可见光与高频波段闪烁，把坐标图样发向宇宙。本页只画出一圈缩小的示意弹，真正的单枚油膜弹另有展品。',
    note: '日轨部署、油膜包裹与信号维持非触发状态出自原著。太阳、轨道环与十二枚示意弹的比例为同人推演，不按真实尺度。'
  },
  {
    title: '展台', tag: '同人推演', digit: '06', travel: [0, 0, 0],
    detail: '把放大的腕表、体征台、发射器、链路节点与日轨示意放在同一块基座上，是为了让访客一眼看清“心跳—维持信号—核弹”这条反触发链。原著里这些东西并不摆在一起。',
    note: '整件为博物馆展示用的同人推演。'
  }
];

const builders = [watch, vitals, transmitter, relays, solar, plinth];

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
    finishes.clock.value = steady ? 0 : time;
    finishes.halt.value = effect;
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, finishes };
}
