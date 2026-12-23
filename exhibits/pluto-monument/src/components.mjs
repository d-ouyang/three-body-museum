import {
  BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4,
  Path, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3
} from 'three';
import { AIRLOCK, GROUND, LAMPS, MONO, MONO_CENTER, PLANT, RAMP, RAMP_LENGTH, SEAT, TUNNEL } from './layout.mjs';

const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const SOLID = 1, GLOW = 2, ICE = 3, CARVED = 4, LINE = 5;
// [r, g, b, reflectance, emission, kind]. Every kind is a closed solid, so
// back faces seen through the section are painted as hatched fill.
// 2 lamp glass (lit by the lamp switch), 3 Pluto surface (ice field, terrain
// and strata worked out in the shader), 4 carved tunnel stone (glyph rows),
// 5 white guide lines.
export const paint = {
  monolith: [.035, .037, .045, .95, 0, SOLID],
  rim: [.09, .095, .11, .8, 0, SOLID],
  metal: [.42, .44, .48, .6, 0, SOLID],
  brass: [.7, .58, .36, .7, 0, SOLID],
  line: [.92, .95, 1, .1, .75, LINE],
  ground: [.86, .9, .96, .25, 0, ICE],
  arrow: [.2, .23, .29, .2, 0, SOLID],
  scorch: [.5, .52, .57, .1, 0, SOLID],
  stone: [.36, .35, .34, .2, 0, SOLID],
  tunnel: [.42, .4, .37, .35, 0, CARVED],
  relief: [.6, .56, .48, .45, 0, SOLID],
  bronze: [.55, .42, .26, .6, 0, SOLID],
  glass: [1, .82, .52, .3, 0, GLOW],
  concrete: [.27, .28, .3, .25, 0, SOLID],
  robe: [.86, .85, .8, .15, 0, SOLID],
  wood: [.42, .3, .2, .3, 0, SOLID]
};

export function workshop() {
  const pos = [], norm = [], alloy = [], finish = [], index = [];
  function add(geometry, material) {
    const { position, normal } = geometry.attributes;
    const offset = pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      alloy.push(material[0], material[1], material[2]);
      finish.push(material[3], material[4], material[5]);
    }
    const indices = geometry.index;
    const count = indices ? indices.count : position.count;
    for (let i = 0; i < count; i++) index.push(offset + (indices ? indices.getX(i) : i));
    geometry.dispose();
  }
  // Axis-aligned box from corner ranges.
  function block([x0, x1], [y0, y1], [z0, z1], mat) {
    add(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat);
  }
  function strut(a, b, r, mat, seg = 10, r1 = r) {
    const d = new Vector3().subVectors(b, a);
    const geometry = new CylinderGeometry(r1, r, d.length(), seg)
      .applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    add(geometry, mat);
  }
  function ball(c, r, mat, scale = [1, 1, 1], seg = 16) {
    add(new SphereGeometry(1, seg, Math.ceil(seg * 0.6)).scale(r * scale[0], r * scale[1], r * scale[2]).translate(c.x, c.y, c.z), mat);
  }
  function hoop(c, normal, r, wire, mat, seg = 40, tube = 8) {
    add(new TorusGeometry(r, wire, tube, seg).applyQuaternion(new Quaternion().setFromUnitVectors(Z, normal.clone().normalize()))
      .translate(c.x, c.y, c.z), mat);
  }
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  return { add, block, strut, ball, hoop, mesh };
}

// Vault cross-section in the (z, y) plane: straight walls up to the spring
// line and a semicircular arch above. Shape x maps to world -z.
function vault(half, floor, path = new Shape()) {
  path.moveTo(-half, floor);
  path.lineTo(half, floor);
  path.lineTo(half, TUNNEL.spring);
  path.absarc(0, TUNNEL.spring, half, 0, Math.PI, false);
  path.lineTo(-half, floor);
  return path;
}
// Extrude a (z, y) section along +x from x0 to x1.
function alongX(shape, x0, x1) {
  return new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: 28 })
    .rotateY(Math.PI / 2).translate(x0, 0, 0);
}

// 01 黑色方碑：中空的下部腔体（过渡舱）、实心碑身、外门与手动转轮、白线提示图
export function monolithBody() {
  const kit = workshop();
  const { block, mesh } = kit;
  const [x0, x1] = MONO.x, [z0, z1] = MONO.z, w = MONO.wall, h = MONO.cavity;
  const { door } = MONO;
  block([x0, x1], [h, MONO.top], [z0, z1], paint.monolith);
  block([x0, x1], [0, h], [z0, z0 + w], paint.monolith);
  block([x0, x0 + w], [0, h], [z0 + w, z1 - w], paint.monolith);
  block([x1 - w, x1], [0, h], [z0 + w, z1 - w], paint.monolith);
  block([x0, door.x[0]], [0, h], [z1 - w, z1], paint.monolith);
  block([door.x[1], x1], [0, h], [z1 - w, z1], paint.monolith);
  block([door.x[0], door.x[1]], [door.top, h], [z1 - w, z1], paint.monolith);
  block([x0 - 0.012, x1 + 0.012], [0, 0.018], [z0 - 0.012, z1 + 0.012], paint.rim);

  // Wheel about one metre across in the book; here a spoked hand wheel on a hub.
  const { wheel } = MONO;
  const parts = kit, guide = kit;
  const c = new Vector3(wheel.x, wheel.y, z1 + 0.03);
  parts.hoop(c, Z, wheel.r, 0.006, paint.metal, 40, 8);
  parts.strut(new Vector3(wheel.x, wheel.y, z1), c, 0.01, paint.metal, 12);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 4;
    const d = new Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(wheel.r);
    parts.strut(c.clone().sub(d), c.clone().add(d), 0.0035, paint.metal, 6);
  }
  parts.ball(c, 0.011, paint.metal, [1, 1, 0.8], 12);

  // White-line pictogram: two curved arrows around the wheel's turning sense
  // and two door icons (one half open, one closed). No words.
  const face = z1 + 0.0015;
  const arcCenter = new Vector3(wheel.x, 0.36, face);
  for (const [a0, sense] of [[0.35, 1], [Math.PI + 0.35, 1]]) {
    for (let k = 0; k < 7; k++) {
      const a = a0 + sense * k * 0.33, b = a + sense * 0.33;
      const pa = new Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.05).add(arcCenter);
      const pb = new Vector3(Math.cos(b), Math.sin(b), 0).multiplyScalar(0.05).add(arcCenter);
      guide.strut(pa, pb, 0.0028, paint.line, 4);
    }
    const tip = a0 + sense * 7 * 0.33;
    const end = new Vector3(Math.cos(tip), Math.sin(tip), 0).multiplyScalar(0.05).add(arcCenter);
    const along = new Vector3(-Math.sin(tip), Math.cos(tip), 0).multiplyScalar(sense);
    const out = new Vector3(Math.cos(tip), Math.sin(tip), 0);
    for (const s of [1, -1]) {
      guide.strut(end, end.clone().addScaledVector(along, -0.02).addScaledVector(out, s * 0.014), 0.0028, paint.line, 4);
    }
  }
  const icon = (x, open) => {
    const y0 = 0.3, y1 = 0.42, w2 = 0.035;
    guide.block([x - w2, x + w2], [y1, y1 + 0.005], [face - 0.001, face + 0.002], paint.line);
    guide.block([x - w2, x - w2 + 0.005], [y0, y1], [face - 0.001, face + 0.002], paint.line);
    guide.block([x + w2 - 0.005, x + w2], [y0, y1], [face - 0.001, face + 0.002], paint.line);
    const leaf = open ? w2 : w2 * 2;
    guide.block([x - w2 + 0.012, x - w2 + leaf], [y0 + 0.01, y1 - 0.012], [face - 0.001, face + 0.0015], paint.line);
  };
  icon(MONO_CENTER - 0.2, true);
  icon(MONO_CENTER - 0.1, false);
  return mesh();
}

// The outer door leaf: slides toward +x by MONO.slide when the lamps come on.
export function monolithDoor() {
  const { block, strut, mesh } = workshop();
  const { door, z } = MONO;
  block([door.x[0] - 0.006, door.x[1] + 0.006], [0.004, door.top + 0.006], [z[1], z[1] + 0.009], paint.rim);
  const midX = (door.x[0] + door.x[1]) / 2;
  strut(new Vector3(midX, 0.02, z[1] + 0.009), new Vector3(midX, door.top - 0.02, z[1] + 0.009), 0.002, paint.monolith, 4);
  return mesh();
}

// 02 冥王星地表：带开孔的地表切片；冰原、蓝黑色地表与地层在着色器里区分；
// 放射状会聚到方碑的箭头与起降灼痕为几何
export function ground() {
  const { add, mesh } = workshop();
  const { x, z, top, bottom, hole } = GROUND;
  // Outline in (x, -z), extruded upward; one solid avoids seams on the ice.
  const outline = new Shape().moveTo(x[0], -z[1]).lineTo(x[1], -z[1]).lineTo(x[1], -z[0]).lineTo(x[0], -z[0]).lineTo(x[0], -z[1]);
  outline.holes.push(new Path().moveTo(hole.x[0], -hole.z[1]).lineTo(hole.x[0], -hole.z[0]).lineTo(hole.x[1], -hole.z[0]).lineTo(hole.x[1], -hole.z[1]).lineTo(hole.x[0], -hole.z[1]));
  add(new ExtrudeGeometry(outline, { depth: top - bottom, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bottom, 0), paint.ground);

  const focus = new Vector3(MONO_CENTER, 0, 0);
  const angles = [-2.7, -2.25, -1.75, -1.25, -0.8, -0.35, 0.1, 0.55, 1.05, 1.55, 2.0, 2.45, 2.9];
  for (const a of angles) {
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-dir.z, 0, dir.x);
    for (let r = 0.48; r < 3; r += 0.21) {
      const c = focus.clone().addScaledVector(dir, r);
      if (c.x < x[0] + 0.08 || c.x > x[1] - 0.08 || Math.abs(c.z) > z[1] - 0.08) continue;
      for (const s of [1, -1]) {
        const arm = dir.clone().multiplyScalar(0.035).addScaledVector(side, s * 0.03);
        const geometry = new BoxGeometry(0.05, 0.004, 0.012)
          .applyMatrix4(new Matrix4().makeRotationY(-Math.atan2(arm.z, arm.x)))
          .translate(c.x + arm.x / 2 - dir.x * 0.035, top + 0.002, c.z + arm.z / 2 - dir.z * 0.035);
        add(geometry, paint.arrow);
      }
    }
  }
  for (const [cx, cz, r] of [[0.55, 0.22, 0.11], [1.28, -0.38, 0.09], [0.05, -0.55, 0.07], [1.55, 0.5, 0.06]]) {
    add(new CylinderGeometry(r, r, 0.002, 36).translate(cx, top + 0.001, cz), paint.scorch);
    add(new CylinderGeometry(r * 0.55, r * 0.55, 0.003, 30).translate(cx, top + 0.0015, cz), paint.arrow);
  }
  return mesh();
}

// 03 坡道与过渡舱：45° 方截面坡道（顶部一排昏暗小灯）、过渡舱地板、
// 带手动轮的第二道门、舱顶小灯
export function ramp() {
  const { block, add, strut, hoop, ball, mesh } = workshop();
  const { inner, height, wall } = RAMP;
  const [x0, y0] = RAMP.start;
  const basis = new Matrix4().makeBasis(
    new Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0), new Vector3(Math.SQRT1_2, Math.SQRT1_2, 0), Z
  ).setPosition(x0, y0, 0);
  // Box in ramp coordinates: u downslope, v across the floor normal.
  const slab = ([u0, u1], [v0, v1], [z0, z1], mat) => add(
    new BoxGeometry(u1 - u0, v1 - v0, z1 - z0).translate((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2).applyMatrix4(basis), mat
  );
  const L = RAMP_LENGTH, o = inner + wall;
  slab([0, L], [-wall, 0], [-o, o], paint.stone);
  slab([0, L], [height, height + wall], [-o, o], paint.stone);
  slab([0, L], [0, height], [inner, o], paint.stone);
  slab([0, L], [0, height], [-o, -inner], paint.stone);
  for (let t = 0.1; t < 0.95; t += 0.2) slab([t * L - 0.012, t * L + 0.012], [height - 0.01, height], [-0.014, 0.014], paint.glass);

  // Airlock floor, inner door with its own hand wheel, small ceiling lamp.
  const [ax0, ax1] = AIRLOCK.x, iz = MONO.z[1] - MONO.wall;
  block([ax0, ax1], [-0.02, 0.004], [-iz, iz], paint.concrete);
  block([ax1 - 0.012, ax1 + 0.004], [0.004, MONO.cavity - 0.04], [-iz + 0.003, iz - 0.003], paint.metal);
  block([ax1 - 0.016, ax1 - 0.012], [0.03, 0.26], [-0.05, 0.05], paint.rim);
  const c = new Vector3(ax1 - 0.03, 0.15, 0.0);
  hoop(c, new Vector3(1, 0, 0), 0.025, 0.004, paint.metal, 28, 6);
  strut(new Vector3(ax1 - 0.016, 0.15, 0), c, 0.005, paint.metal, 8);
  block([ax0 + 0.05, ax0 + 0.11], [MONO.cavity - 0.012, MONO.cavity], [-0.025, 0.025], paint.metal);
  ball(new Vector3(-1.165, MONO.cavity - 0.016, 0), 0.012, paint.glass, [1, 0.6, 1], 12);
  return mesh();
}

// 04 刻字隧洞：拱顶隧洞岩体（内壁为刻字面）、两端端墙、壁上浮雕
export function tunnel() {
  const { add, block, strut, ball, mesh } = workshop();
  const { x, endWall, floor, base, inner, outer } = TUNNEL;
  const section = vault(outer, base);
  section.holes.push(vault(inner, floor, new Path()));
  add(alongX(section, x[0], x[1]), paint.tunnel);

  // Left end wall with the ramp's square portal; right end wall is closed.
  const portal = new Shape();
  vault(outer, base, portal);
  const o = RAMP.inner + RAMP.wall, top = floor + 0.29;
  portal.holes.push(new Path().moveTo(-o, floor).lineTo(-o, top).lineTo(o, top).lineTo(o, floor).lineTo(-o, floor));
  add(alongX(portal, x[0] - endWall, x[0]), paint.stone);
  add(alongX(vault(outer, base), x[1], x[1] + endWall), paint.stone);

  // Reliefs on the back wall (z = -inner): a man and a woman, a colonnade
  // where philosophers argue, an armoured soldier with a spear.
  const wallZ = -inner + 0.004;
  const figure = (fx, tall, mat) => {
    ball(new Vector3(fx, floor + tall, wallZ + 0.004), 0.011, mat, [1, 1.15, 0.5], 10);
    block([fx - 0.011, fx + 0.011], [floor + tall - 0.065, floor + tall - 0.014], [wallZ - 0.003, wallZ + 0.006], mat);
    for (const s of [-1, 1]) {
      strut(new Vector3(fx + s * 0.005, floor + tall - 0.066, wallZ + 0.002), new Vector3(fx + s * 0.008, floor + 0.04, wallZ + 0.002), 0.0045, mat, 5);
    }
  };
  block([-0.2, -0.05], [floor + 0.025, floor + 0.165], [-inner - 0.002, wallZ - 0.001], paint.relief);
  figure(-0.155, 0.135, paint.relief);
  figure(-0.095, 0.128, paint.relief);
  ball(new Vector3(-0.125, floor + 0.15, wallZ), 0.008, paint.relief, [1.6, 0.6, 0.4], 8);

  block([0.52, 0.7], [floor + 0.025, floor + 0.17], [-inner - 0.002, wallZ - 0.001], paint.relief);
  block([0.53, 0.69], [floor + 0.15, floor + 0.165], [wallZ - 0.002, wallZ + 0.006], paint.relief);
  block([0.53, 0.69], [floor + 0.03, floor + 0.042], [wallZ - 0.002, wallZ + 0.006], paint.relief);
  for (let k = 0; k < 6; k++) strut(new Vector3(0.545 + k * 0.026, floor + 0.042, wallZ), new Vector3(0.545 + k * 0.026, floor + 0.15, wallZ), 0.005, paint.relief, 8);
  for (const fx of [0.585, 0.64]) ball(new Vector3(fx, floor + 0.1, wallZ + 0.004), 0.008, paint.relief, [1, 1.1, 0.5], 8);

  block([1.33, 1.43], [floor + 0.025, floor + 0.17], [-inner - 0.002, wallZ - 0.001], paint.relief);
  figure(1.375, 0.14, paint.relief);
  strut(new Vector3(1.405, floor + 0.03, wallZ + 0.004), new Vector3(1.395, floor + 0.165, wallZ + 0.004), 0.002, paint.relief, 4);
  ball(new Vector3(1.358, floor + 0.09, wallZ + 0.006), 0.017, paint.relief, [1, 1, 0.3], 12);
  return mesh();
}

// One torch-holding hand reaching out of the wall at x; side = -1 back wall,
// +1 front wall. Heavy, searchlight-like lamp head with a thick glass dome.
function torchHand(kit, x, side) {
  const { strut, ball, add } = kit;
  const wz = side * TUNNEL.inner, y = LAMPS.arm;
  ball(new Vector3(x, y, wz), 0.02, paint.bronze, [1, 1, 0.35], 12);
  const elbow = new Vector3(x, y, wz), wrist = new Vector3(x, -0.578, side * 0.152);
  strut(elbow, wrist, 0.009, paint.bronze, 10, 0.007);
  ball(wrist, 0.012, paint.bronze, [1.1, 1, 1], 10);
  for (let k = 0; k < 4; k++) ball(new Vector3(x - 0.008 + k * 0.0055, -0.572, side * (0.146 - 0.002 * k)), 0.004, paint.bronze, [1, 1.2, 1], 6);
  strut(new Vector3(x, -0.59, side * 0.145), new Vector3(x, -0.53, side * 0.145), 0.008, paint.bronze, 10, 0.014);
  add(new CylinderGeometry(0.026, 0.02, 0.026, 18).translate(x, -0.517, side * 0.145), paint.metal);
  ball(new Vector3(x, -0.502, side * 0.145), 0.02, paint.glass, [1, 0.75, 1], 14);
}

// 05 擎火炬之手的十万年灯：七盏手擎火炬灯、沿拱顶外侧的供电导管、尽头的供电机房
export function lamps() {
  const kit = workshop();
  const { block, strut, mesh } = kit;
  for (const x of LAMPS.back) torchHand(kit, x, -1);
  for (const x of LAMPS.front) torchHand(kit, x, 1);

  const [px0, px1] = PLANT.x, [py0, py1] = PLANT.y, [pz0, pz1] = PLANT.z;
  block([px0, px1], [py0, py1], [pz0, pz1], paint.concrete);
  block([px0 - 0.01, px1 + 0.01], [py1, py1 + 0.012], [pz0 - 0.01, pz1 + 0.01], paint.metal);
  for (const z of [-0.18, 0, 0.18]) {
    strut(new Vector3((px0 + px1) / 2, py1 + 0.06, z - 0.07), new Vector3((px0 + px1) / 2, py1 + 0.06, z + 0.07), 0.05, paint.metal, 20);
    block([(px0 + px1) / 2 - 0.04, (px0 + px1) / 2 + 0.04], [py1 + 0.012, py1 + 0.035], [z - 0.05, z + 0.05], paint.concrete);
  }
  for (let k = 0; k < 4; k++) block([px0 + 0.04 + k * 0.07, px0 + 0.08 + k * 0.07], [py0 + 0.2, py0 + 0.22], [pz1, pz1 + 0.004], paint.glass);
  for (let k = 0; k < 3; k++) block([px0 + 0.05, px1 - 0.05], [py0 + 0.06 + k * 0.035, py0 + 0.08 + k * 0.035], [pz1, pz1 + 0.006], paint.metal);

  const conduitY = TUNNEL.spring + TUNNEL.outer + 0.012;
  for (const z of [-0.11, 0.11]) {
    strut(new Vector3(TUNNEL.x[0] - 0.05, conduitY, z), new Vector3(px0 + 0.02, conduitY, z), 0.013, paint.metal, 10);
  }
  strut(new Vector3(px0 + 0.02, conduitY, -0.11), new Vector3(px0 + 0.02, py1, -0.11), 0.013, paint.metal, 10);
  strut(new Vector3(px0 + 0.02, conduitY, 0.11), new Vector3(px0 + 0.02, py1, 0.11), 0.013, paint.metal, 10);
  return mesh();
}

// 06 守墓人的座位：靠后壁的石椅、石几与茶杯、斜倚的拐杖、叠好的白色长衫
export function seat() {
  const { block, strut, hoop, ball, add, mesh } = workshop();
  const [x0, x1] = SEAT.x, z = SEAT.z, floor = TUNNEL.floor;
  block([x0, x1], [floor, floor + 0.06], [z, z + 0.1], paint.stone);
  block([x0 - 0.006, x1 + 0.006], [floor + 0.06, floor + 0.072], [z, z + 0.106], paint.stone);
  block([x0, x1], [floor + 0.072, floor + 0.175], [z, z + 0.022], paint.stone);
  for (const sx of [x0 - 0.006, x1 - 0.014]) block([sx, sx + 0.02], [floor + 0.072, floor + 0.11], [z, z + 0.1], paint.stone);
  block([x0 + 0.03, x1 - 0.03], [floor + 0.072, floor + 0.086], [z + 0.03, z + 0.09], paint.robe);
  ball(new Vector3((x0 + x1) / 2, floor + 0.12, z + 0.028), 0.03, paint.robe, [1.5, 0.75, 0.4], 12);

  const tx = x1 + 0.08;
  add(new CylinderGeometry(0.032, 0.036, 0.008, 24).translate(tx, floor + 0.07, z + 0.06), paint.stone);
  strut(new Vector3(tx, floor, z + 0.06), new Vector3(tx, floor + 0.066, z + 0.06), 0.012, paint.stone, 12, 0.009);
  add(new CylinderGeometry(0.008, 0.006, 0.014, 14).translate(tx + 0.008, floor + 0.081, z + 0.055), paint.robe);

  const foot = new Vector3(x1 + 0.015, floor, z + 0.12), grip = new Vector3(x1 + 0.004, floor + 0.17, z + 0.105);
  strut(foot, grip, 0.0045, paint.wood, 8);
  hoop(grip.clone().add(new Vector3(-0.014, 0.004, 0)), Z, 0.014, 0.0045, paint.wood, 16, 6);
  return mesh();
}
