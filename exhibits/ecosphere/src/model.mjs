import { Box3, CircleGeometry, Euler, Group, Mesh, Quaternion, Vector3 } from 'three';
import {
  algae, bottle, dew, dewRest, dewStem, fish, hemisphere, lands, shellMetal, sun, waterBalls
} from './components.mjs';
import { ALGAE_BALLS, BOTTLE, FISH, FISH_BALLS, LEAP, OPEN, SHELL, SUN } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '透明球壳', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '程心和智子花了十多天做成的全封闭生态球：一只透明的球体，原著说直径约半米。离开 647 号小宇宙前，程心问能不能再留下五公斤，关一帆回答，大宇宙不会因为这五公斤就不坍缩。',
    note: '原著只写了“发光的透明球体”。玻璃分成上下两个半球、赤道的金属密封环和底部的注水密封口均为同人推演；拆解时两个半球上下分开，露出飘浮的内容物。'
  },
  {
    title: '小太阳', tag: '原著 / 推演', digit: '02', travel: [0, 1.2, 0],
    detail: '球体顶部装着一个小小的发光体，是这个小世界的太阳。只要它还能发光，这个生态系统就能活下去；飞船离开后，在空无一物的小宇宙里，只有它发出一点光芒。',
    note: '发光体装在球体顶部为原著设定；外罩、散热鳍、吊杆和金色反光碗的造型为同人推演。原著没有交代它的能源与寿命。'
  },
  {
    title: '鱼群水球', tag: '原著设定', digit: '03', travel: [-0.42, 0, 0.05],
    detail: '失重中，水聚成几只清澈的水球静静飘浮，有的水球里游着几条小鱼。原著最后一幕：一条小鱼从一只水球中蹦出，跃入另一只水球，在绿藻之间轻盈地穿游。',
    note: '水球与小鱼为原著设定；水球的数量、大小以及小鱼的颜色、形态为同人推演。开启左下角的「漂流」，可以看到小鱼游动、跃水。'
  },
  {
    title: '绿藻水球', tag: '原著设定', digit: '04', travel: [0.42, 0, -0.05],
    detail: '另一些水球里生长着绿藻。在这个封闭的小世界里，藻类借小太阳的光生长、放出氧气，与鱼和青草一起维持着一个小小的循环。',
    note: '“有的水球里生长着绿藻”为原著设定；丝状藻团的形态和物质循环的解释为同人推演。'
  },
  {
    title: '微型陆地', tag: '原著设定', digit: '05', travel: [0.1, -0.12, 0.42],
    detail: '球里还飘着两块微型陆地，上面长着嫩绿的青草。原著的结尾停在这里：草丛中一滴露珠离开草叶，旋转着飘起，向太空折射出一缕晶莹的阳光。',
    note: '两块陆地和青草为原著设定；土块形状、边缘的石子和露珠所在的草叶为同人推演。开启「漂流」可以看到露珠旋转飘起。'
  },
  {
    title: '漂流瓶', tag: '原著 / 推演', digit: '06', travel: [0.45, -0.2, 0],
    detail: '留在小宇宙里的另一件东西：一只金属盒，主体是一台微型电脑，量子存储器里存着小宇宙主机的全部信息，几乎是三体与地球文明的全部记忆。新宇宙诞生时，它会收到门发来的信号，用自带的小推进器穿门而出，并用中微子束不断播放这些信息。',
    note: '金属盒、微型电脑、量子存储器、小推进器和中微子播放为原著设定；盒子的比例、四个喷口、发射头、提手和盒内布局为同人推演。原著中它与生态球是两件独立的东西，这里放在一起展出。'
  }
];

// The section plane sweeps from in front of the sphere (z = 1.05) to behind it
// and passes through the centre at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.05 - slice * 2.1;
}

const TAU = Math.PI * 2;
const wrap = a => a - TAU * Math.round(a / TAU);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const X = new Vector3(1, 0, 0);

// Leaping fish: a loop in ball A, an arc over to ball B, a loop there and an
// arc back. Each loop starts and ends at the ball's gate point.
function leapPath() {
  const a = FISH_BALLS[LEAP.from], b = FISH_BALLS[LEAP.to];
  const ca = new Vector3(...a.c), cb = new Vector3(...b.c);
  const d = cb.clone().sub(ca).normalize();
  const side = new Vector3().crossVectors(d, new Vector3(0, 0, 1)).normalize();
  const ga = ca.clone().addScaledVector(d, a.r * 0.6), gb = cb.clone().addScaledVector(d, -b.r * 0.6);
  const lift = ca.clone().add(cb).multiplyScalar(0.5).addScaledVector(side, -0.16).add(new Vector3(0, 0, 0.1));
  const loop = (c, r, dir, t) => c.clone().addScaledVector(dir, r * Math.cos(t * TAU)).addScaledVector(side, r * Math.sin(t * TAU));
  const arc = (p, q, t) => p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(lift, 2 * t * (1 - t)).addScaledVector(q, t * t);
  return u => {
    u = ((u % 1) + 1) % 1;
    if (u < 0.38) return loop(ca, a.r * 0.6, d, u / 0.38);
    if (u < 0.5) return arc(ga, gb, smooth(0, 1, (u - 0.38) / 0.12) * 0.9 + (u - 0.38) / 0.12 * 0.1);
    if (u < 0.88) return loop(cb, b.r * 0.6, d.clone().negate(), (u - 0.5) / 0.38);
    return arc(gb, ga, (u - 0.88) / 0.12);
  };
}

function heading(path, u, out) {
  const p = path(u), q = path(u + 0.003);
  return out.setFromUnitVectors(X, q.sub(p).normalize());
}

let cache;
// Rest and exploded bounding boxes of each part, in model space.
export function bounds() {
  if (!cache) {
    const probe = createProbe();
    const measure = () => {
      probe.root.updateMatrixWorld(true);
      return probe.parts.map(part => new Box3().setFromObject(part));
    };
    const rest = measure();
    probe.pose({ spread: 1 });
    cache = { rest, apart: measure() };
  }
  return cache;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const sync = () => finishes.rootInv.value.copy(root.matrixWorld).invert();
  const parts = catalog.map(({ title }) => {
    const part = new Group();
    part.name = title;
    part.userData.chosen = { value: 0 };
    root.add(part);
    return part;
  });
  const solids = parts.map(part => finishes.solid(part.userData.chosen));

  function solid(geometry, i, parent = parts[i]) {
    const mesh = new Mesh(geometry, solids[i]);
    mesh.userData.index = i;
    mesh.onBeforeRender = sync;
    parent.add(mesh);
    return mesh;
  }
  // Transparent veils draw back faces, then front faces: shell back 1, water
  // back 2, water caps 3, water front 4, shell cap 5, shell front 6.
  function veil(geometry, i, kind, parent = parts[i]) {
    const [back, front] = kind === 'water' ? [2, 4] : [1, 6];
    return [true, false].map(isBack => {
      const mesh = new Mesh(geometry, finishes.veil(parts[i].userData.chosen, kind, isBack));
      mesh.userData.index = i;
      mesh.userData.veil = kind === 'water' ? 1 : 2;
      mesh.renderOrder = isBack ? back : front;
      mesh.onBeforeRender = sync;
      parent.add(mesh);
      return mesh;
    });
  }

  const halves = [true, false].map(upper => {
    const half = new Group();
    half.name = upper ? '上半球' : '下半球';
    parts[0].add(half);
    veil(hemisphere(upper), 0, 'glass', half);
    solid(shellMetal(upper), 0, half);
    return half;
  });
  solid(sun(), 1);
  veil(waterBalls(FISH_BALLS), 2, 'water');
  const fishGeometry = {};
  const swimmers = FISH.map(spec => {
    const mesh = solid(fishGeometry[spec.color] ??= fish(spec.color), 2);
    const c = new Vector3(...FISH_BALLS[spec.ball].c), at = new Vector3(...spec.at);
    const tangent = new Vector3(-at.z, 0, at.x).normalize().multiplyScalar(Math.sign(spec.speed));
    mesh.userData.rest = { c, at, q: new Quaternion().setFromUnitVectors(X, tangent), speed: spec.speed };
    mesh.position.copy(c).add(at);
    mesh.quaternion.copy(mesh.userData.rest.q);
    return mesh;
  });
  const path = leapPath();
  const jumper = solid(fishGeometry.orange, 2);
  jumper.name = '跃水的小鱼';
  const jumpRest = { p: path(0), q: heading(path, 0, new Quaternion()) };
  jumper.position.copy(jumpRest.p);
  jumper.quaternion.copy(jumpRest.q);
  veil(waterBalls(ALGAE_BALLS), 3, 'water');
  solid(algae(), 3);
  solid(lands(), 4);
  solid(dewStem(), 4);
  const drop = solid(dew(), 4);
  drop.name = '露珠';
  const dropRest = dewRest();
  drop.position.copy(dropRest);
  solid(bottle(), 5);

  // Section caps hang on the root and are recomputed from each pose.
  const disc = new CircleGeometry(1, 72);
  const caps = [
    ...FISH_BALLS.map(ball => ({ part: 2, ...ball, kind: 'water' })),
    ...ALGAE_BALLS.map(ball => ({ part: 3, ...ball, kind: 'water' })),
    { part: 0, c: [0, 0, 0], r: SHELL.radius, kind: 'glass' }
  ].map(spec => {
    const mesh = new Mesh(disc, finishes.cap(parts[spec.part].userData.chosen, spec.kind));
    mesh.raycast = () => {};
    mesh.renderOrder = spec.kind === 'water' ? 3 : 5;
    mesh.onBeforeRender = sync;
    mesh.visible = false;
    mesh.userData = { ...spec, center: new Vector3(...spec.c) };
    root.add(mesh);
    return mesh;
  });

  root.updateMatrixWorld(true);
  const boxes = parts.map(part => new Box3().setFromObject(part));
  parts.forEach((part, i) => {
    part.userData.center = boxes[i].getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
  });
  const bottleCenter = new Vector3(...BOTTLE.c);
  const bulb = new Vector3(...SUN.bulb);

  const spinQ = new Quaternion(), bottleQ = new Quaternion(), euler = new Euler();
  const bob = new Vector3(), bottleBob = new Vector3(), zero = new Vector3();
  const pivot = new Vector3(), shift = new Vector3(), test = new Vector3(), spot = new Vector3();
  const swing = new Quaternion();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    const clock = steady ? 0 : time;
    finishes.clock.value = clock;
    finishes.flow.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);

    // Drift: the sphere turns slowly about its axis with a slight wobble and
    // bob; the bottle tumbles on its own. Everything is scaled by effect, so
    // effect = 0 restores the rest pose exactly.
    if (effect > 0) {
      spinQ.setFromEuler(euler.set(0.06 * Math.sin(clock * 0.41) * effect, effect * wrap(clock * 0.16), 0.05 * Math.sin(clock * 0.33 + 1) * effect));
      bottleQ.setFromEuler(euler.set(effect * wrap(clock * 0.21), 0.3 * Math.sin(clock * 0.29) * effect, 0.22 * Math.sin(clock * 0.37) * effect));
      bob.set(0, 0.035 * Math.sin(clock * 0.6) * effect, 0);
      bottleBob.set(0, 0.05 * Math.sin(clock * 0.5 + 2), 0.03 * Math.sin(clock * 0.4)).multiplyScalar(effect);
    } else {
      spinQ.identity();
      bottleQ.identity();
      bob.set(0, 0, 0);
      bottleBob.set(0, 0, 0);
    }

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      const { center, travel } = part.userData;
      const sphere = i < 5;
      const turn = sphere ? spinQ : bottleQ;
      // Spin pivot: the sphere centre, or the bottle centre; an isolated part
      // turns about its own centre so solo framing holds still.
      if (sphere) pivot.copy(isolated === i ? center : zero).multiplyScalar(isolated === i ? isolation : 1);
      else pivot.copy(bottleCenter).addScaledVector(travel, spread);
      shift.copy(center).multiplyScalar(1 - scale).addScaledVector(travel, spread).sub(pivot).applyQuaternion(turn);
      part.position.copy(shift).add(pivot).add(sphere ? bob : bottleBob);
      part.quaternion.copy(turn);
      part.scale.setScalar(scale);
      part.visible = !(other && isolation > 0.997);
      part.updateMatrix();
      part.userData.chosen.value = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
    }
    halves[0].position.y = OPEN.upper * spread;
    halves[1].position.y = -OPEN.lower * spread;

    for (const mesh of swimmers) {
      const { c, at, q, speed } = mesh.userData.rest;
      const a = effect > 0 ? effect * wrap(clock * speed * 0.8) : 0;
      swing.setFromAxisAngle(new Vector3(0, 1, 0), a);
      mesh.position.copy(at).applyQuaternion(swing).add(c);
      mesh.quaternion.copy(swing).multiply(q);
    }
    jumper.position.copy(jumpRest.p);
    jumper.quaternion.copy(jumpRest.q);
    if (effect > 0) {
      const u = steady ? 0.445 : clock / LEAP.period;
      jumper.position.lerp(path(u), effect);
      jumper.quaternion.slerp(heading(path, u, swing), effect);
    }
    drop.position.copy(dropRest);
    drop.rotation.set(0, 0, 0);
    drop.scale.setScalar(1);
    if (effect > 0) {
      const u = steady ? 0.4 : (clock / 7) % 1;
      const turn = u * TAU * 2;
      spot.set(Math.cos(turn) * 0.035 * u, 0.34 * u ** 1.4, Math.sin(turn) * 0.035 * u).multiplyScalar(effect);
      drop.position.add(spot);
      drop.rotation.y = effect * wrap(u * 18);
      const size = (0.35 + 0.65 * smooth(0, 0.08, u)) * (1 - smooth(0.82, 1, u));
      drop.scale.setScalar(Math.max(0.0001, 1 + effect * (size - 1)));
    }

    finishes.sunPos.value.copy(bulb).applyMatrix4(parts[1].matrix);
    for (const cap of caps) {
      const { part: id, center, r, kind } = cap.userData;
      const part = parts[id];
      cap.position.set(0, 0, 0);
      cap.scale.set(1, 1, 1);
      cap.visible = false;
      if (cut > 8 || !part.visible || (kind === 'glass' && spread > 0.01)) continue;
      test.copy(center).applyMatrix4(part.matrix);
      const radius = r * part.scale.x, d = cut - test.z;
      if (Math.abs(d) >= radius) continue;
      const span = Math.sqrt(radius * radius - d * d);
      cap.position.set(test.x, test.y, cut);
      cap.scale.set(span, span, 1);
      cap.visible = true;
      if (kind === 'glass') {
        const inner = radius * (1 - SHELL.thickness);
        cap.material.uniforms.inner.value = Math.sqrt(Math.max(0, inner * inner - d * d)) / span;
      }
    }
  }

  // Only part meshes carry userData.index; effect meshes and caps are skipped,
  // as are hits in front of the section plane. Glass and water are clear, so a
  // solid seen through them wins; otherwise a water ball beats the outer glass.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    root.updateMatrixWorld(true);
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    let clear = -1, rank = 9;
    for (const hit of hits) {
      const { index, veil } = hit.object.userData;
      if (index === undefined) continue;
      if (cut < 8 && root.worldToLocal(test.copy(hit.point)).z > cut + 1e-5) continue;
      if (veil) {
        if (veil < rank) { clear = index; rank = veil; }
        continue;
      }
      return index;
    }
    return clear;
  }

  pose();
  return {
    root, parts, boxes, pose, pick, sync,
    section: finishes.cutZ, sun: finishes.sunPos.value, optics: finishes, halves, caps, swimmers: [...swimmers, jumper], drop
  };
}
