import { Box3, Group, Mesh, Vector3 } from 'three';
import { arch, circuit, film, ships, solids, sophon } from './components.mjs';
import { FILM } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '智子 · 镜面球体', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '三体人把一个质子展开、蚀刻电路、再逐级收缩维度，得到了智子。收缩到六维时，它在三维空间里的投影是一个悬浮的全反射镜面球，球面映出周围人变形的倒影；它只有一个质子的质量，手指轻轻一碰就被推开。它能从高维进入任何封闭空间，看见人的内脏，乃至“内脏的内脏”。',
    note: '镜面球是原著描写；剖开后层层折叠的电路膜与发光核心是同人推演——原著只说眼前的球体是六维实体在三维空间的投影。尺寸为展台示意。'
  },
  {
    title: '二维质子平面', tag: '原著 / 推演', digit: '02', travel: [0, -0.72, 0],
    detail: '第三次展开成功后，质子变成一张没有厚度的几何平面，像巨镜一样映出南半球的星空和三体行星本身。它在行星引力下弯曲，由地面发出的电磁辐射像辐条一样维持形状，最终成为半径等于同步轨道的球壳，把整颗行星包在中心，全反射阳光，带来三体世界有史以来最黑的长夜和严寒。',
    note: '原著中巨膜最终包裹整颗行星；展台把它表现为从球体赤道铺开的一圈圆形镜膜，并给了它一点厚度以便剖视，属于同人推演。开启左下角「二维展开」可以看到它展开与收拢。'
  },
  {
    title: '微观集成电路', tag: '原著 / 推演', digit: '03', travel: [0, -0.32, 0],
    detail: '电路无法伸进质子内部搭建，只能在宏观的二维平面上蚀刻。基材就是质子本身：PN 结是把平面局部的强相互作用力扭结而成，导线传导的是核力介子。平面极大，线路有发丝粗细，凑近用肉眼就能看清，电路总面积是三体行星陆地面积的几十倍。载入完成的系统名为“微智慧 2.10”。',
    note: '四道环形总线、辐射状走线、焊盘与芯片块的排布是同人推演；原著只写了电路的原理与尺度。'
  },
  {
    title: '蚀刻飞船', tag: '原著 / 推演', digit: '04', travel: [0.12, 0.34, 0],
    detail: '巨膜包住行星之后，黑暗的天空里偶尔能看到同步轨道上的几点灯光——那是在膜上蚀刻电路的飞船。上千艘飞船工作了一万五千个三体时才完成蚀刻，软件调试又用去五千个三体时，智子一号才第一次试运行。',
    note: '飞船的外形、展台上的数目以及向下发射的蚀刻光束均为同人推演。'
  },
  {
    title: '三维展开的镜面几何体', tag: '原著 / 推演', digit: '05', travel: [0, 0.42, -0.2],
    detail: '第二次展开少减了一个维度，质子被展开成三维：加速器旁涌现出球体、四面体、立方体、锥体，还有环、立体十字和类似莫比乌斯带的扭环，表面全是镜面。其中许多“眼睛”汇聚成一只巨眼，又化作抛物面反射镜聚焦阳光，烧毁了首都中心，最后被核弹击碎。',
    note: '几何体的种类来自原著；大小、数目与排布为同人推演。原著说并不知道三体人眼睛的形状，这里的“眼睛”造型同样是推演。'
  },
  {
    title: '环形粒子加速器', tag: '原著 / 推演', digit: '06', travel: [0, 0.12, -0.55],
    detail: '质子的展开在三体行星同步轨道上的巨型环形加速器中进行，为了它，建造第二支太空舰队的计划被取消。圆环周围有三座立方体聚变发电站为加速器供能；每次展开启动时，它们长翅一样的散热片会渐渐发出暗红色的光。',
    note: '展台只截取圆环的一段做成拱门背景，配两座发电站；束流管截面、磁体分段与散热片的具体形状均为同人推演。'
  }
];

const builders = [sophon, film, circuit, ships, solids, arch];
// Seconds for the film to unfold or fold when motion is allowed.
const UNFOLD = 1.6;
const SPIN = 0.22;

// Section plane sweeps from in front of the film (z = 1.4) to behind the
// accelerator and passes the sophon's centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.4 - slice * 2.8;
}

const ease = t => t * t * (3 - 2 * t);
export function filmScale(unfold) {
  return FILM.folded + (1 - FILM.folded) * ease(unfold);
}

// Spinning pieces are bounded by their sphere so any attitude stays inside.
function pieceBox(piece) {
  const at = piece.at ?? new Vector3();
  if (piece.spin) return new Box3().setFromCenterAndSize(at, new Vector3().setScalar(piece.geometry.boundingSphere.radius * 2));
  return piece.geometry.boundingBox.clone().translate(at);
}

// Rest-state part boxes with the film fully unfolded, shared by framing.
let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => build().reduce((box, piece) => {
    box.union(pieceBox(piece));
    piece.geometry.dispose();
    return box;
  }, new Box3()));
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const meshes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const chosen = { value: 0 };
    const box = new Box3();
    for (const piece of build()) {
      const mesh = new Mesh(piece.geometry, finishes.material(chosen));
      mesh.userData.index = i;
      mesh.userData.unfold = Boolean(piece.unfold);
      mesh.userData.spin = piece.spin ?? null;
      if (piece.at) mesh.position.copy(piece.at);
      part.add(mesh);
      meshes.push(mesh);
      box.union(pieceBox(piece));
    }
    part.userData.chosen = chosen;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes.map(box => box.clone());
  const test = new Vector3();
  let shown = 0, target = 0, last;

  function pose({
    spread = 0, slice = 0, effect = 0, time, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    // The film opens for the toggle, for disassembly and when the film or
    // circuit is viewed alone; with motion allowed it travels at a fixed pace.
    target = Math.min(1, Math.max(effect, spread, isolated === 1 || isolated === 2 ? isolation : 0));
    const dt = time === undefined || last === undefined ? -1 : time - last;
    last = time;
    if (steady || !(dt >= 0 && dt < 0.25)) shown = target;
    else shown = target > shown ? Math.min(target, shown + dt / UNFOLD) : Math.max(target, shown - dt / UNFOLD);

    const clock = steady ? 0 : time ?? 0;
    finishes.clock.value = clock;
    finishes.glow.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    const s = filmScale(shown), twist = (1 - ease(shown)) * FILM.twist;

    for (const mesh of meshes) {
      if (mesh.userData.unfold) {
        mesh.scale.set(s, 1, s);
        mesh.rotation.y = twist;
        mesh.visible = shown > 0.002;
      }
      if (mesh.userData.spin) mesh.quaternion.setFromAxisAngle(mesh.userData.spin, clock * SPIN);
      mesh.updateMatrix();
      mesh.material.uniforms.place.value.copy(mesh.matrix);
    }
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      part.userData.unfold = shown;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      part.userData.chosen.value = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
    }
  }

  // Only part meshes carry userData.index; effect meshes are skipped, as are
  // hidden meshes and hits in front of the section plane (part space).
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        parts[index].worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return index;
    }
    return -1;
  }

  pose();
  return {
    root, parts, boxes, pose, pick, section: finishes.cutZ,
    unfold: () => shown,
    busy: () => shown !== target
  };
}
