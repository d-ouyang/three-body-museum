import {
  Box3, BufferGeometry, Float32BufferAttribute, Group, LineDashedMaterial, LineSegments,
  Matrix4, Mesh, Quaternion, Vector3
} from 'three';
import { base, canopy, consolePanel, cooler, pump, tub } from './components.mjs';
import { optics } from './optics.mjs';
import { CANOPY, PUMP, cutFor } from './layout.mjs';

export { cutFor };

export const catalog = [
  {
    title: '透明舱盖', tag: '同人推演', digit: '01', travel: [0, 0.55, 0],
    detail: '原著没有描写冬眠舱长什么样。这里设想一副贴合舱体的超椭圆穹顶玻璃盖：医护人员隔着玻璃就能看到冬眠者；两道金属弧肋加固穹顶，后侧铰链让舱盖向后掀起。',
    note: '舱盖的形状、材质、弧肋与铰链均为同人推演。开启左下角「进入冬眠」，霜花会从舱盖底部向上蔓延，只在顶部留出一片观察窗。'
  },
  {
    title: '舱体与卧床', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '原著里的冬眠并不是把人冻成冰块：舱内温度在零下五十摄氏度左右，人体主要器官仍保持着极其微弱缓慢的活动，冬眠中心负责人说这“很像电脑待机”。史强、罗辑、章北海和他的特遣队员、程心，都曾这样躺着跨越世纪。',
    note: '冬眠温度与“待机”般的生理状态出自原著；浴盆形舱体、环舱灯带、床垫与冬眠者的姿态均为同人推演。'
  },
  {
    title: '体外循环系统', tag: '原著 / 推演', digit: '03', travel: [0.5, 0.05, 0],
    detail: '原著写到，冬眠时人体内的血液被一种不冻的液体替代，靠体外循环系统维持器官最低限度的生理活动。这里的三根储液柱盛放不冻液，泵鼓推动它沿两条管路穿过舱壁，接入冬眠者的手臂。',
    note: '血液替换为不冻液、体外循环系统出自原著；储液柱、泵鼓与管路走向均为同人推演。进入冬眠时，管路里的颜色会从暗红变为冰蓝。'
  },
  {
    title: '冷却机组', tag: '原著 / 推演', digit: '04', travel: [-0.5, 0, 0],
    detail: '原著中，一个冬眠人的全部设备包括冬眠舱、体外生命维持系统和冷却设备，总重约三吨。程心在三亚调研时还发现：到了接近绝对零度的外太空，要维持零下五十度，冬眠舱需要的反而是加热。地面上的这台机组负责把舱内降到冬眠温度。',
    note: '冷却设备与约三吨的总重出自原著；机箱、顶部风扇、百叶、压缩机与蛇形盘管均为同人推演。'
  },
  {
    title: '控制面板', tag: '同人推演', digit: '05', travel: [0.5, 0.45, 0],
    detail: '悬臂上的倾斜屏幕显示冬眠者的体温与心电波形。冬眠程序启动后，读数一路降到零下五十度左右，心跳的间隔越拉越长、波形越来越低，对应原著里那种“待机”般的状态。',
    note: '控制面板及其界面为同人推演；读数的低温终点取自原著给出的冬眠温度。'
  },
  {
    title: '底座', tag: '同人推演', digit: '06', travel: [0, -0.42, 0],
    detail: '一座圆角平台把舱体、循环塔和冷却机组托在一起，舱体下方收腰的承台里设想布置管线与电源。三亚的冬眠研究中心在原著里是一片被绿树掩映的雪白建筑，这里用白色与浅灰呼应那种洁净的医疗气质。',
    note: '平台、灯带、承台与支脚均为同人推演。'
  }
];

const builders = [canopy, tub, pump, cooler, consolePanel, base];
export const CANOPY_OPEN_ANGLE = -0.28;
export const CANOPY_PIVOT = new Vector3(0, 0.03, 0);
export function canopyMatrix(spread = 1) {
  const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), CANOPY_OPEN_ANGLE * spread);
  const offset = CANOPY_PIVOT.clone().sub(CANOPY_PIVOT.clone().applyQuaternion(q));
  return new Matrix4().compose(offset.addScaledVector(new Vector3(...catalog[0].travel), spread), q, new Vector3(1, 1, 1));
}
const GLASS = [
  { gain: 1, low: 0.03, high: 0.03 + CANOPY.height },
  null,
  { gain: 0.5, low: -0.32, high: PUMP.high - 0.04 }
];

function boxOf(built) {
  const box = new Box3();
  for (const geometry of [built.body, built.glass]) {
    if (!geometry) continue;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return box;
}

// Assembled bounding boxes, built once and shared by framing.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => boxOf(build()));
  return assembled;
}

function separationGuides(root) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(8 * 3), 3));
  const lines = new LineSegments(geometry, new LineDashedMaterial({
    color: 0x83d9f2, transparent: true, opacity: 0.48, dashSize: 0.035,
    gapSize: 0.024, depthWrite: false, toneMapped: false
  }));
  lines.raycast = () => {};
  lines.renderOrder = 1;
  root.add(lines);
  const a = new Vector3(), b = new Vector3();
  function update(spread, hidden) {
    const positions = geometry.attributes.position;
    let k = 0;
    for (const x of [-0.55, 0.55]) {
      a.set(x, 0.025, 0);
      b.copy(a).applyMatrix4(canopyMatrix(spread));
      positions.setXYZ(k++, a.x, a.y, a.z);
      positions.setXYZ(k++, b.x, b.y, b.z);
    }
    for (const x of [-1.05, 1.05]) {
      a.set(x, -0.34, 0);
      b.set(x, -0.34 + catalog[5].travel[1] * spread, 0);
      positions.setXYZ(k++, a.x, a.y, a.z);
      positions.setXYZ(k++, b.x, b.y, b.z);
    }
    positions.needsUpdate = true;
    geometry.computeBoundingSphere();
    lines.computeLineDistances();
    lines.visible = spread > 0.025 && !hidden;
  }
  update(0, true);
  return { lines, update };
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const built = build();
    const look = finishes.material();
    const body = new Mesh(built.body, look);
    body.userData.index = i;
    part.add(body);
    const looks = [look];
    if (built.glass) {
      const sheen = finishes.glass(GLASS[i]);
      const glass = new Mesh(built.glass, sheen);
      glass.userData.index = i;
      glass.renderOrder = 3;
      part.add(glass);
      looks.push(sheen);
    }
    const box = boxOf(built);
    part.userData.looks = looks;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const guides = separationGuides(root);
  const test = new Vector3(), rotatedPivot = new Vector3();

  function pose({
    spread = 0, slice = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      if (i === 0) part.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), CANOPY_OPEN_ANGLE * spread);
      else part.quaternion.identity();
      const pivot = i === 0 ? CANOPY_PIVOT : part.userData.center;
      rotatedPivot.copy(pivot).multiplyScalar(scale).applyQuaternion(part.quaternion);
      part.position.copy(pivot).sub(rotatedPivot).addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
      part.updateMatrix();
      for (const child of part.children) {
        if (!child.isMesh) continue;
        child.updateMatrix();
        const local = child.material.uniforms?.local;
        if (local) local.value.copy(part.matrix).multiply(child.matrix);
      }
    }
    guides.update(spread, isolated !== -1 && isolation > 0.05);
  }

  // Only part meshes carry userData.index; effect meshes hung on the groups
  // are skipped, as are hits in front of the section plane.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        root.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, guides: guides.lines, section: finishes.cutZ, finishes };
}
