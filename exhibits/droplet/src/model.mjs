import { BufferGeometry, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three';
import { innerModules } from './components.mjs';
import { optics } from './optics.mjs';

// Axial coordinates in metres. x is the assembled centre; travel is the
// displacement in the exploded drawing, not a physical joint or a hatch.
export const catalog = [
  { title: '强互作用力外壳', tag: '原著设定', x: 0, travel: 0, size: 3.5, digit: '01',
    detail: '外表没有一条接缝。丁仪把镜面放大到一千万倍，仍然找不到粗糙的地方。维持这种状态的力场来自水滴内部。',
    note: '剖面和分开的两瓣是观察手段，实际外壳完全封闭。' },
  { title: '感知阵列', tag: '同人推演', x: -1.433, travel: -.84, size: 1.13, digit: '02',
    detail: '镜面几乎把可见光全部反射回去。一个看不见外界的探测器，如何感知前方？这里假想，头部的同心阵列能读出周围引力场的微小变化。',
    note: '阵列藏在曲面之下，外表没有光学窗口。' },
  { title: '力场发生器', tag: '功能源自原著', x: -.754, travel: -.36, size: .99, digit: '03',
    detail: '水滴的坚硬是需要维持的。内部装置产生的力场一旦消失，强互作用力材料就会退回普通金属的状态。',
    note: '发光球体和三重倾斜的约束环为推演。试着关闭力场。' },
  { title: '导航核心', tag: '同人推演', x: .014, travel: .062, size: .61, digit: '04',
    detail: '水滴可以在高速飞行中突然折转。这里把它的空间判断过程想象成一枚悬浮的多面晶体，顶点之间的连接代表不同的候选航向。',
    note: '晶体外的金色环带表示当前航行平面。' },
  { title: '能量耦合环', tag: '同人推演', x: .485, travel: .583, size: .715, digit: '05',
    detail: '表面长期维持低温，尾部却能在瞬间发出强光。这里用六层彼此分隔的环，表现两套系统之间假想的能量交换。',
    note: '沿轴向观察，可以看到各环逐级收窄的间隙。' },
  { title: '推进单元', tag: '现象源自原著', x: 1.122, travel: 1.014, size: .96, digit: '06',
    detail: '外壳上没有喷口。水滴启动时，尖端接连浮现蓝色光环，向外扩张，经过黄色、红色，最后消失。',
    note: '螺旋束与渐缩环列是对这一现象的想象，原著未揭示推进原理。' }
];

export function radiusAt(x) {
  const t = (x + 1.75) / 3.5;
  return Math.sqrt(t) * (1 - t) * (.52 + 1.88 * (1 - t));
}

// A single analytic profile with a regular parameter at the rounded pole.
// Both halves share the exact boundary positions AND normals; even a very
// narrow streak of reflected light crosses the meridian without a crease.
function shellHalf(upper) {
  const axial = 212, around = 96;
  const vertices = [], normals = [], indices = [];
  for (let i = 0; i <= axial; i++) {
    const s = i / axial, t = s * s;
    const x = 3.5 * t - 1.75;
    const r = radiusAt(x);
    const dx = 7 * s;
    const dr = 2.4 - 12.84 * t + 9.4 * t * t;
    const scale = 1 / Math.hypot(dx,dr);
    for (let j = 0; j <= around; j++) {
      const theta = (j / around + (upper ? 0 : 1)) * Math.PI;
      const sn = j === 0 || j === around ? 0 : Math.sin(theta);
      const cs = Math.cos(theta);
      vertices.push(x, r*sn, r*cs);
      normals.push(-dr*scale, dx*sn*scale, dx*cs*scale);
      if (j === around || i === axial) continue;
      const a = i*(around+1)+j, b = a+around+1;
      if (i !== axial-1) indices.push(a,b,b+1);
      if (i !== 0) indices.push(a,b+1,a+1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals,3));
  geometry.setIndex(indices);
  return geometry;
}

export function createProbe(sky) {
  const root = new Group();
  const finishes = optics(sky);
  const materials = catalog.map((_, i) => finishes.material(i === 0));
  const parts = catalog.map(({ title }, i) => {
    const part = new Group();
    part.name = title;
    const geometries = i === 0 ? [shellHalf(true), shellHalf(false)] : [innerModules[i-1]()];
    for (const geometry of geometries) {
      const body = new Mesh(geometry,materials[i]);
      body.userData.index = i;
      part.add(body);
    }
    root.add(part);
    return part;
  });
  const [top,bottom] = parts[0].children;
  const test = new Vector3();

  function pose({spread = 0, slice = 0, power = 1, time = 0, selected = -1, hover = -1,
    isolated = -1, isolation = 0} = {}) {
    finishes.clock.value = time;
    finishes.power.value = power;
    finishes.cut.value = slice < .0001 ? 1 : Math.cos(Math.PI*slice);
    finishes.spread.value = spread;
    top.position.y = spread*.918;
    bottom.position.y = -top.position.y;
    top.rotation.x = -.42*spread;
    bottom.rotation.x = .42*spread;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i], entry = catalog[i];
      part.position.x = entry.x + entry.travel*spread;
      const other = isolated !== -1 && isolated !== i;
      part.scale.setScalar(other ? Math.max(.0001,1-isolation) : 1);
      part.visible = !(other && isolation > .997) &&
        (i === 0 || spread > .0001 || slice > .0001 || isolated === i);
      materials[i].uniforms.chosen.value = selected === i && isolation < .05 ? 1 : hover === i ? .46 : 0;
    }
  }

  // Match the GPU section plane when picking. Raycaster by itself cannot
  // know about discarded fragments and would always hit the missing cover.
  function pick(ray) {
    const hits = ray.intersectObjects(parts.filter(group => group.visible),true);
    for (const hit of hits) {
      const id = hit.object.userData.index;
      if (id === 0 && finishes.cut.value < 1) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z / Math.max(Math.hypot(test.y,test.z),1e-5) > finishes.cut.value) continue;
      }
      return id;
    }
    return -1;
  }
  pose();
  return { root, parts, pose, pick };
}
