import { Group, Mesh, Vector3 } from 'three';
import { control, pylons, shell, string, support, underground } from './components.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '镜面圆柱天线', tag: '原著设定', digit: '01', travel: [0, 0.52, 0],
    detail: '华北的引力波天线是一个横放的圆柱体，长一千五百米，直径五十多米，整体悬浮在离地约两米的位置。表面是光洁的镜面，一半映着天空，一半映着平原。罗辑一家走近时，先远远看见它，车又开了半小时才到跟前。',
    note: '圆柱外形、尺度、镜面与悬浮高度是原著设定。模型为了在观测台里看清内部，把长度和直径的比例压缩了，端面箍环是同人推演。'
  },
  {
    title: '简并态振动弦', tag: '原著设定', digit: '02', travel: [0, 0.08, 0.48],
    detail: '引力波由质量密度极高的长弦振动发出。最理想的天线是黑洞链，但这个技术三体文明也做不到，只能退一步，用简并态物质做成振动弦。弦的直径只有几纳米，只占天线极小的一部分。这种物质在常规环境中会衰变，现有弦的半衰期大约五十年，到期后天线失效，需要更换。',
    note: '弦的材质、纳米尺度与半衰期是原著设定。画面里的亮柱是放大示意，两端锚定座是同人推演。可开启左下角的「宇宙广播」。'
  },
  {
    title: '支撑与包裹结构', tag: '原著 / 推演', digit: '03', travel: [0, 0.18, -0.5],
    detail: '超密弦只占天线整体极小的一部分，体积巨大的天线大部分是用来支撑和包裹这根弦的材料，所以天线总质量并不像看上去那么惊人。剖开圆柱，能看到弦被层层结构托在中轴上。',
    note: '“绝大部分是支撑与包裹材料”是原著设定；环箍、纵梁与隔板的具体构造是同人推演。'
  },
  {
    title: '悬浮基座', tag: '原著 / 推演', digit: '04', travel: [0, -0.08, 0.55],
    detail: '最早建在欧洲和北美的两座引力波系统用磁悬浮，天线只能从基座上悬起几厘米。华北这座改用反重力，如果愿意，它可以一直升到太空中。天线周围有一大片草地：系统长期发出未经调制的引力波，水汽在天线上方聚集，这一带时常下雨，于是沙原上长出绿洲。',
    note: '磁悬浮、反重力与天线周围的草地是原著设定。基座外形、导轨与草地范围是同人推演。'
  },
  {
    title: '地下设施', tag: '原著 / 推演', digit: '05', travel: [0, -0.62, 0],
    detail: '庞大的天线起初只能建在地面。威慑建立十二年后，三座地面发射天线和相关设备移到地层深处。人们清楚，厚厚的地层主要是防人类自己，对水滴这样的攻击意义不大。威慑末期，亚洲发射台与控制中心一样位于地下深处；水滴穿入地层，把天线击碎。',
    note: '深埋、以及末期发射台位于地下深处，是原著设定。把地表天线与地下舱室收进同一座模型，以及舱内设备的布置，都是同人推演。'
  },
  {
    title: '发射控制中心', tag: '原著 / 推演', digit: '06', travel: [0.62, 0.08, 0.28],
    detail: '黑暗森林威慑靠引力波向宇宙各个方向广播。发射器采用正触发：执剑人决定广播后，系统才会启动。威慑控制中心后来建在地下极深处，正式名称是引力波宇宙广播系统零号控制站。所有发射器都由这套控制权约束，而不是由天线自己决定何时开口。',
    note: '正触发、控制中心与零号控制站是原著设定。这座露出地面的值班站、钢门与馈线是为了让控制关系看得见而做的同人推演，不是原著描写的地下门厅。'
  }
];

const builders = [shell, string, support, pylons, underground, control];

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.92 - slice * 1.84;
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
    finishes.clock.value = steady ? 0 : time;
    finishes.broadcast.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    const hum = effect > 0.01 && !steady ? Math.sin(time * 42) * 0.007 * effect : 0;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      if (i <= 2) part.position.y += hum * (i === 1 ? 1.6 : 1);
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
