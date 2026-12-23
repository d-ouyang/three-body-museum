import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DodecahedronGeometry,
  EdgesGeometry, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry, OctahedronGeometry,
  SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';

const PI = Math.PI, TAU = 2 * PI;
// sRGB, reflectance, emission, volumetric shimmer.
const black = [.055,.076,.101, .17,0,0];
const gun = [.16,.22,.30, .53,0,0];
const steel = [.53,.64,.73, .76,0,0];
const silver = [.88,.90,.91, .86,0,0];
const gold = [.91,.61,.29, .76,0,0];
const copper = [.61,.26,.115, .46,0,0];
const cyan = [.26,.87,1, .42,1.55,0];
const ice = [.72,.97,1, .12,1.5,0];
const amber = [1,.62,.22, .22,1.25,0];
const plasma = [.024,.53,.88, .26,0,1.05];
const gem = [.018,.17,.36, .52,0,.54];

// Bake every conductor, contact, and lens of a module into one indexed mesh.
// The result has one draw call per module, and a normal raycast still works.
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
    for (const [key, values] of Object.entries({position: pos, normal: norm, alloy, finish})) {
      data.setAttribute(key, new Float32BufferAttribute(values, 3));
    }
    data.setIndex(index);
    data.computeBoundingSphere();
    return data;
  }
  function torus(x, r, wire, mat, tilt = 0, roll = 0, arc = TAU, start = 0) {
    add(new TorusGeometry(r, wire, wire > .009 ? 10 : 6, Math.max(6, Math.ceil(96 * arc / TAU)), arc)
      .rotateZ(start).rotateY(PI/2 + tilt).rotateX(roll).translate(x,0,0), mat);
  }
  function tube(points, radius, mat, steps = 40) {
    add(new TubeGeometry(new CatmullRomCurve3(points), steps, radius, 6, false), mat);
  }
  function bead(center, radius, mat) {
    add(new SphereGeometry(radius, 10, 7).translate(center.x,center.y,center.z), mat);
  }
  function cylinder(x1, x2, r1, r2, mat) {
    add(new CylinderGeometry(r2, r1, x2-x1, 72).rotateZ(-PI/2).translate((x1+x2)/2,0,0), mat);
  }
  function turn(profile, mat, start = 0, arc = TAU) {
    const dots = profile.map(([x, r]) => new Vector2(r, x));
    add(new LatheGeometry(dots, Math.max(5,Math.ceil(100 * arc / TAU)),start,arc).rotateZ(-PI/2), mat);
  }
  function ribs(x, r, length, height, depth, number, mat, roll = 0, tilt = 0) {
    for (let i = 0; i < number; i++) {
      add(new BoxGeometry(length,height,depth).rotateZ(tilt).translate(x,r,0)
        .rotateX(i * TAU/number + roll), mat);
    }
  }
  function cage(poly, wire, material, joints, radius = wire * 2.2) {
    const lines = new EdgesGeometry(poly);
    const ends = lines.attributes.position;
    const marked = new Set();
    for (let i = 0; i < ends.count; i += 2) {
      const a = new Vector3().fromBufferAttribute(ends, i);
      const b = new Vector3().fromBufferAttribute(ends, i+1);
      tube([a,b], wire, material, 1);
      if (!joints) continue;
      for (const v of [a,b]) {
        const id = v.toArray().map(x => Math.round(x*10000)).join('/');
        if (!marked.has(id)) bead(v,radius,joints);
        marked.add(id);
      }
    }
    lines.dispose();
    poly.dispose();
  }
  return {add, mesh, torus, tube, bead, cylinder, turn, ribs, cage};
}

function receiver() {
  const { mesh, add, turn, cylinder, torus, ribs, bead } = workshop();
  // A closed iris at the pole of a tessellated, concentric receiver.
  turn([[-.208,0],[-.203,.218],[-.16,.319],[-.09,.397],[.012,.487],
    [.113,.541],[.158,.542],[.164,.482],[.09,.396],[.049,.25],[.045,0]], gun);
  const bands = [[-.199,.238],[-.145,.35],[-.062,.438],[.024,.502],[.121,.552]];
  for (let j = 0; j < bands.length - 1; j++) {
    const [a,r] = bands[j], [b,s] = bands[j+1];
    const count = 20 + j*6;
    const step = TAU / count;
    for (let i = 0; i < count; i++) {
      const bevel = .009;
      turn([[a,r],[a+bevel,r+.013],[b-bevel,s-.002],[b,s-.012]],
        (i+j) % 5 === 1 ? gun : (j % 2 ? steel : silver), (i+.5*j) * step, step*.91);
    }
    torus(a,r,.008, j % 2 ? gold : black);
    torus(a+.002,r+.004,.0031, j % 2 ? amber : cyan);
  }
  cylinder(-.229,-.185,.192,.233,black);
  add(new SphereGeometry(.126,40,20).scale(.28,1,1).translate(-.207,0,0),gem);
  for (const [r,mat] of [[.194,steel],[.173,gold],[.141,gun],[.128,cyan],[.098,black],[.064,ice]]) {
    torus(-.229,r,r < .14 ? .004 : .009,mat);
  }
  ribs(-.23,.158,.008,.016,.004,48,silver);
  torus(.126,.544,.016,steel);
  torus(.152,.525,.012,gold);
  torus(.159,.486,.006,cyan);
  torus(.126,.437,.009,black);
  torus(.094,.387,.008,copper);
  for (let i = 0; i < 24; i++) {
    const a = i*TAU/24;
    bead(new Vector3(.161,.506*Math.sin(a),.506*Math.cos(a)), .009, i%3 ? black : ice);
  }
  ribs(.115,.415,.044,.112,.013,32,steel,0,-.65);
  cylinder(.052,.175,.212,.165,black);
  torus(.169,.164,.012,steel);
  torus(.171,.12,.006,cyan);
  return mesh();
}

function fieldEngine() {
  const { mesh, add, cage, torus, bead, tube } = workshop();
  add(new SphereGeometry(.218,60,40),plasma);
  cage(new IcosahedronGeometry(.247,1), .0024, steel, ice, .0062);
  // Three non-coplanar hoops are interrupted by pairs of contact shoes.
  for (let i = 0; i < 3; i++) {
    const r = .311+i*.065;
    const tilt = [.6,1.04,.89][i];
    const roll = i * TAU/3 + .08;
    torus(0,r,.013,gun,tilt,roll);
    torus(0,r-.017,.004,cyan,tilt,roll);
    torus(0,r+.021,.0034,gold,tilt,roll);
    for (let j = 0; j < 6; j++) {
      const a = (j+i*.4)*PI/3;
      torus(0,r,.023,j%2 ? steel : silver,tilt,roll,.77,a);
      torus(0,r+.023,.0043,j%2 ? cyan : gold,tilt,roll,.55,a+.1);
      const v = new Vector3(r*Math.cos(a+.9), r*Math.sin(a+.9), 0);
      v.applyAxisAngle(new Vector3(0,1,0), PI/2 + tilt).applyAxisAngle(new Vector3(1,0,0),roll);
      bead(v,.022,gold);
      bead(v.clone().multiplyScalar(1.035),.012,ice);
    }
  }
  for (let orient of [-1,1]) {
    const x = orient * .41;
    torus(x,.162,.023,gun);
    torus(x,.15,.008,gold);
    torus(x+orient*.021,.149,.006,cyan);
    torus(orient*.442,.115,.012,silver);
    for (let j = 0; j < 12; j++) {
      const a = j * PI/6;
      const path = [[.413,.179,0],[.364,.257,.08],[.294,.334,.24],[.237,.361,.39]];
      const pts = path.map(([ax,r,t]) =>
        new Vector3(orient*ax, r*Math.cos(a+t), r*Math.sin(a+t)));
      tube(pts,.0095,j%3 ? steel : gold,16);
    }
  }
  return mesh();
}

function guidance() {
  const { mesh, add, cage, torus } = workshop();
  add(new OctahedronGeometry(.138).rotateZ(.47).rotateY(.56),gem);
  cage(new OctahedronGeometry(.141).rotateZ(.47).rotateY(.56),.004,ice,cyan);
  cage(new DodecahedronGeometry(.194).rotateY(.28),.008,gun,gold,.016);
  cage(new IcosahedronGeometry(.244).rotateZ(.1),.0058,gold,steel,.014);
  for (let i = 0; i < 3; i++) {
    torus(0,.252,.0036,steel,1.045,i*TAU/3);
  }
  torus(0,.282,.012,gun,.35,-.38);
  torus(0,.297,.0028,amber,.35,-.38);
  for (let i = 0; i < 12; i++) {
    torus(0,.282,.0142,i%2 ? gold : silver,.35,-.38, .298, i*TAU/12);
  }
  return mesh();
}

function coupler() {
  const { mesh, turn, cylinder, torus, ribs } = workshop();
  cylinder(-.187,.184,.178,.119,gun);
  for (let i = 0; i < 6; i++) {
    const x = -.155 + i*.061;
    const r = .339 - i*.017;
    const left = x-.018, right = x+.018;
    turn([[left,r*.51],[left,r-.022],[left+.009,r-.002],[right-.01,r],
      [right,r-.012],[right,r*.51]], i === 0 || i === 5 ? steel : gun);
    torus(x-.006,r-.001,.007,i%2 ? gold : silver);
    torus(x+.012,r-.003,.0039,cyan);
    ribs(x,r-.017,.037,.036,.009,48,i%2 ? copper : steel,i*.051);
    if (i<5) {
      torus(x+.029,r-.095,.011,cyan);
      torus(x+.031,r-.058,.006,gold);
    }
  }
  for (const side of [-1,1]) {
    const x = side*.178, r = side < 0 ? .191 : .146;
    torus(x,r,.012,gold);
    torus(x,r*.64,.006,cyan);
    torus(x,r*.34,.009,steel);
  }
  return mesh();
}

function drive() {
  const { mesh, cylinder, torus, turn, tube, ribs } = workshop();
  cylinder(-.39,.445,.143,.009,gun);
  cylinder(-.398,-.31,.206,.188,black);
  ribs(-.353,.195,.065,.039,.009,56,steel);
  torus(-.396,.195,.011,silver);
  torus(-.399,.156,.0048,ice);
  torus(-.32,.202,.013,gold);
  torus(-.288,.182,.0067,cyan);
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16;
    const vanes = [];
    for (let j = 0; j < 8; j++) {
      const t = j/7, a = angle + t*1.42;
      const r = .173*(1-t) + .024;
      vanes.push(new Vector3(-.317 + t*.698, Math.cos(a)*r,Math.sin(a)*r));
    }
    tube(vanes,.0056, i%3 === 0 ? gold : silver,28);
  }
  for (let i = 0; i < 8; i++) {
    const x = -.251 + .084*i;
    const r = .182 - .019*i;
    turn([[x-.017,r-.029],[x-.017,r-.005],[x-.01,r],[x+.017,r-.012],[x+.017,r-.027]],
      i%2 ? steel : gun);
    torus(x-.012,r-.001,.0049,cyan);
    torus(x+.013,r-.007,.004,gold);
  }
  torus(.395,.017,.0048,cyan);
  cylinder(.394,.471,.013,.002,ice);
  return mesh();
}

export const innerModules = [receiver, fieldEngine, guidance, coupler, drive];
