import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute,
  IcosahedronGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2
} from 'three';

const PI = Math.PI, TAU = 2 * PI;
// [r, g, b, reflectance, emission, resonance]
const dark = [.07, .09, .12, .22, 0, 0];
const gun = [.18, .24, .32, .52, 0, 0];
const steel = [.58, .66, .75, .74, 0, 0];
const ceramic = [.88, .91, .94, .32, 0, 0];
const gold = [.88, .66, .34, .72, 0, 0];
const copper = [.66, .34, .18, .48, 0, 0];
const glass = [.24, .58, .82, .85, .28, 0];
const cyan = [.25, .86, 1.0, .35, .9, 1.1];
const sunset = [.96, .36, .18, .25, 1.15, 0];
const warm = [1.0, .82, .52, .2, 1.0, 0];

function workshop() {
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
  function mesh() {
    const data = new BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, alloy, finish })) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  function cylinder(x1, x2, r1, r2, mat, seg = 48) {
    add(new CylinderGeometry(r2, r1, x2 - x1, seg).rotateZ(-PI / 2).translate((x1 + x2) / 2, 0, 0), mat);
  }
  function torus(x, r, wire, mat, seg = 56) {
    add(new TorusGeometry(r, wire, 8, seg).rotateY(PI / 2).translate(x, 0, 0), mat);
  }
  function turn(profile, mat, seg = 56) {
    const pts = profile.map(([x, r]) => new Vector2(r, x));
    add(new LatheGeometry(pts, seg).rotateZ(-PI / 2), mat);
  }
  function ribs(x, r, length, height, depth, count, mat) {
    for (let i = 0; i < count; i++) {
      add(new BoxGeometry(length, height, depth).translate(x, r, 0).rotateX(i * TAU / count), mat);
    }
  }
  return { add, mesh, cylinder, torus, turn, ribs };
}

// 02 一号广场穹顶：舰首半球形透明观测罩与环形甲板
function plazaDome() {
  const { mesh, add, cylinder, torus, ribs } = workshop();
  // Transparent hemisphere facing forward (-x)
  add(new SphereGeometry(.34, 48, 24, 0, TAU, 0, PI / 2).rotateZ(PI / 2).translate(.05, 0, 0), glass);
  // Structural geodesic ribs over dome rim
  torus(.05, .36, .022, ceramic);
  torus(.08, .39, .016, steel);
  cylinder(.05, .17, .38, .39, gun);
  // Plaza floor & illuminated concentric promenade
  cylinder(.05, .09, .33, .33, dark);
  torus(.045, .24, .009, warm);
  torus(.045, .15, .007, cyan);
  ribs(.08, .35, .11, .028, .016, 16, steel);
  // Forward sensor needle
  cylinder(-.33, -.28, .012, .035, steel, 24);
  return mesh();
}

// 03 简并态振动弦：贯穿全舰的引力波发射弦与多层磁约束环阵
function vibratingString() {
  const { mesh, cylinder, torus, ribs } = workshop();
  // The degenerate-matter string itself (visualized with glowing containment core)
  cylinder(-.68, .68, .022, .022, cyan, 24);
  cylinder(-.68, .68, .045, .045, glass, 24);
  // Magnetic suspension & modulation rings along the axis
  for (let i = 0; i < 11; i++) {
    const x = -.60 + i * .12;
    const major = i % 2 === 0;
    torus(x, major ? .21 : .15, major ? .018 : .012, major ? gold : steel);
    torus(x, major ? .17 : .11, .006, cyan);
  }
  // 4 longitudinal stabilizer rails
  ribs(0, .23, 1.28, .022, .022, 4, gun);
  // End tension anchors
  cylinder(-.72, -.62, .16, .22, dark);
  cylinder(.62, .72, .22, .16, dark);
  return mesh();
}

// 04 作战与生态舱段：指挥中心、冬眠舱与外侧观景舰廊
function deckModules() {
  const { mesh, cylinder, torus, ribs } = workshop();
  // Central access shaft
  cylinder(-.32, .32, .11, .11, gun);
  // Three modular deck rings
  for (const [x, r] of [[-.22, .38], [0, .41], [.22, .38]]) {
    cylinder(x - .07, x + .07, r, r, ceramic);
    torus(x - .07, r - .01, .012, steel);
    torus(x + .07, r - .01, .012, steel);
    // Warm illuminated deck windows
    torus(x, r + .004, .008, warm);
    // Structural spokes connecting deck ring to central shaft
    ribs(x, .24, .05, .24, .024, 6, gun);
  }
  // Exterior observation corridors
  ribs(0, .405, .58, .018, .036, 8, steel);
  return mesh();
}

// 05 发射控制球形舱：藏于舰尾、如加固保险箱般的独立球形舱
function controlSphere() {
  const { mesh, add, torus, ribs } = workshop();
  // Armored isolated sphere
  add(new SphereGeometry(.24, 40, 28), steel);
  // Heavy vault reinforcement bands
  torus(0, .252, .018, dark);
  add(new TorusGeometry(.252, .016, 8, 48).translate(0, 0, 0), gun);
  add(new TorusGeometry(.252, .016, 8, 48).rotateX(PI / 2), gun);
  // Neutrino receiver & Swordholder lock indicator rings
  torus(0, .275, .008, gold);
  torus(-.14, .21, .008, cyan);
  torus(.14, .21, .008, sunset);
  // Isolation shock struts
  ribs(0, .28, .06, .08, .022, 6, copper);
  // Inner core crystal hint
  add(new IcosahedronGeometry(.12, 0), cyan);
  return mesh();
}

// 06 三联聚变发动机：舰尾圆柱体顶端的三个巨大喷口（原著：透出晚霞般的黯淡红光）
function fusionEngines() {
  const { mesh, add, cylinder, torus, turn } = workshop();
  // Stern bulkhead manifold
  cylinder(-.24, -.08, .41, .41, gun);
  torus(-.24, .41, .018, steel);
  torus(-.08, .41, .016, ceramic);

  // Three massive fusion nozzles arranged in a 120-degree triangle
  const nozzleProfile = [
    [-.08, .12], [0, .14], [.14, .185], [.26, .205],
    [.26, .18], [.14, .16], [0, .11], [-.08, .09]
  ];
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + PI / 6;
    const oy = Math.cos(a) * .205;
    const oz = Math.sin(a) * .205;
    const bell = new LatheGeometry(nozzleProfile.map(([x, r]) => new Vector2(r, x)), 40)
      .rotateZ(-PI / 2).translate(0, oy, oz);
    add(bell, dark);
    // Outer cooling collar
    const collar = new TorusGeometry(.192, .012, 8, 40).rotateY(PI / 2).translate(.22, oy, oz);
    add(collar, steel);
    // Inner sunset-red low-power fusion glow disc
    const glow = new CylinderGeometry(.14, .11, .04, 32).rotateZ(-PI / 2).translate(.04, oy, oz);
    add(glow, sunset);
  }
  // Central reactor core feed
  turn([[-.24, .12], [-.02, .09], [.08, .05]], copper);
  return mesh();
}

export const innerModules = [plazaDome, vibratingString, deckModules, controlSphere, fusionEngines];
