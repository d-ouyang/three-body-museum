import { Vector3 } from 'three';
import { mergePainted, paint, workshop } from './kit.mjs';
import {
  CORE, DOCK, DOCK_FACE, FACES, INNER_SCALE, NOZZLE, POD, VIEW_FACE,
  bary, faceCenter, faceNormal, tetraVertices
} from './layout.mjs';

const OUTER = tetraVertices(1);
const INNER = tetraVertices(INNER_SCALE * .995);
const asV = p => new Vector3(...p);
const HULL_PAINT = [paint.hull, paint.hullB, paint.hullC, paint.hullD];
export const HULL_HINGES = [[1, 2], [2, 3], [3, 1], [1, 3]];

function offsetOnFace(face, dist, verts = OUTER) {
  const c = asV(faceCenter(verts, face));
  const n = asV(faceNormal(verts, face));
  return c.addScaledVector(n, dist);
}
function basis(normal) {
  const n = normal.clone().normalize();
  const side = new Vector3().crossVectors(Math.abs(n.y) > .9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), n).normalize();
  return { n, side, up: new Vector3().crossVectors(n, side).normalize() };
}

// A single thick triangular shell petal, including its own inner ribs and pipes.
function hullPanel(face) {
  const kit = workshop();
  const { tetraPanel, strut, ball, disc, hoop, orientedBox, mesh } = kit;
  tetraPanel(face, HULL_PAINT[face], paint.inner, paint.armor);
  const n = asV(faceNormal(OUTER, face));
  const lift = (p, d = .006) => asV(p).addScaledVector(n, d);
  const lines = [
    [[.18, .18], [.64, .18]], [[.18, .18], [.18, .64]], [[.64, .18], [.18, .64]],
    [[.33, .08], [.08, .33]], [[.48, .26], [.26, .48]]
  ];
  for (const [aa, bb] of lines) {
    const a = lift(bary(OUTER, face, ...aa)), b = lift(bary(OUTER, face, ...bb));
    strut(a, b, .0045, paint.armor, 6);
  }
  // Raised fasteners follow the triangular plate coordinates, not a cylinder UV.
  for (const [u, v] of [[.18,.18],[.32,.18],[.46,.18],[.6,.18],[.18,.32],[.18,.46],[.18,.6],[.31,.31],[.43,.23],[.23,.43]]) {
    ball(lift(bary(OUTER, face, u, v), .009), .009, paint.plate, [1, .65, 1], 8);
  }
  // Real interior ribs, cable runs and cold guide rails ride with each petal.
  const innerLines = [
    [[.15, .15], [.7, .15]], [[.15, .15], [.15, .7]], [[.22, .56], [.56, .22]]
  ];
  for (const [aa, bb] of innerLines) {
    const a = asV(bary(INNER, face, ...aa)).addScaledVector(n, -.008);
    const b = asV(bary(INNER, face, ...bb)).addScaledVector(n, -.008);
    strut(a, b, .011, paint.gun, 8);
  }
  for (const [aa, bb] of [[[.3,.08],[.08,.3]], [[.48,.3],[.3,.48]]]) {
    const a = asV(bary(INNER, face, ...aa)).addScaledVector(n, -.016);
    const b = asV(bary(INNER, face, ...bb)).addScaledVector(n, -.016);
    strut(a, b, .006, paint.cryo, 8);
  }
  if (face === VIEW_FACE) {
    const view = offsetOnFace(VIEW_FACE, .012);
    disc(view, n, .076, paint.glass, 48);
    hoop(view.clone().addScaledVector(n, .006), n, .096, .009, paint.plate, 48, 8);
    hoop(view.clone().addScaledVector(n, .009), n, .061, .003, paint.cryo, 40, 6);
    const plaque = asV(bary(OUTER, VIEW_FACE, .18, .18)).addScaledVector(n, .014);
    orientedBox(plaque, [.16, .05, .012], n, paint.plate, -.18);
    for (const dy of [-.012, .005]) {
      const glyph = plaque.clone().add(new Vector3(0, dy, 0)).addScaledVector(n, .008);
      orientedBox(glyph, [.095, .003, .003], n, paint.dark, -.18);
    }
  }
  return mesh();
}

function hullFrame() {
  const kit = workshop();
  const { strut, box, hoop, ball, mesh, outer } = kit;
  const edges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
  for (const [i, j] of edges) {
    strut(outer[i], outer[j], .025, paint.edge, 16);
    const a = asV(outer[i]).lerp(asV(outer[j]), .28), b = asV(outer[i]).lerp(asV(outer[j]), .72);
    strut(a, b, .029, paint.armor, 16);
    for (let k = 1; k < 9; k++) {
      const p = asV(outer[i]).lerp(asV(outer[j]), k / 10);
      ball(p, .008, paint.plate, [1, 1, 1], 8);
    }
  }
  for (const v of outer) ball(v, .047, paint.plate, [1, 1, 1], 20);
  // Sparse, utilitarian cabin: two reclined seats, harnesses and a narrow deck.
  for (const x of [-.105, .105]) {
    box(x, -.17, -.055, .18, .035, .19, paint.seat);
    const back = box;
    back(x, -.045, -.135, .17, .22, .035, paint.seat);
    box(x, .035, -.112, .13, .045, .025, paint.dark);
    for (const dx of [-.047, .047]) strut([x + dx, -.145, .025], [x + dx, .02, -.1], .009, paint.lock, 8);
    box(x, -.09, -.045, .16, .018, .025, paint.lock);
  }
  box(0, -.225, .015, .44, .018, .34, paint.deck);
  for (const z of [-.12, .14]) strut([-.22, -.208, z], [.22, -.208, z], .008, paint.plate, 8);
  hoop([0, -.18, -.02], [0, 1, 0], .26, .007, paint.gun, 40, 6);
  return mesh();
}

export function hullPieces() {
  return { panels: FACES.map((_, face) => hullPanel(face)), frame: hullFrame() };
}
export function hull() {
  const pieces = hullPieces();
  return mergePainted([...pieces.panels, pieces.frame]);
}

// Open-backed cryogenic cradles make the beds and restraints readable in section.
function cryoCradle(kit, x, z) {
  const { tri, quad, hoop, strut, box, ball } = kit;
  const y0 = POD.y - POD.length / 2, y1 = POD.y + POD.length / 2;
  const r = POD.radius, ri = r - .012, seg = 36;
  const point = (y, radius, a) => new Vector3(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
  for (let i = 0; i < seg; i++) {
    const a = Math.PI + i / seg * Math.PI, b = Math.PI + (i + 1) / seg * Math.PI;
    const radial = new Vector3(Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2));
    quad(point(y0,r,a), point(y0,r,b), point(y1,r,b), point(y1,r,a), radial, paint.pod);
    quad(point(y0,ri,a), point(y1,ri,a), point(y1,ri,b), point(y0,ri,b), radial.clone().negate(), paint.inner);
    quad(point(y0,ri,a), point(y0,ri,b), point(y0,r,b), point(y0,r,a), new Vector3(0,-1,0), paint.armor);
    quad(point(y1,r,a), point(y1,r,b), point(y1,ri,b), point(y1,ri,a), new Vector3(0,1,0), paint.armor);
  }
  for (const y of [y0, y1]) hoop([x,y,z], [0,1,0], r, .009, paint.lock, 48, 8);
  for (const xx of [x-r, x+r]) strut([xx,y0,z], [xx,y1,z], .009, paint.edge, 10);
  box(x, POD.y-.015, z+.008, .145, .32, .026, paint.mattress);
  box(x, POD.y+.12, z+.024, .12, .065, .025, paint.mattress);
  for (const dy of [-.12, -.055, .01, .075]) box(x, POD.y+dy, z+.023, .12, .003, .003, paint.gun);
  for (const dy of [-.095, -.015, .072]) {
    box(x, POD.y+dy, z+.031, .15, .017, .018, paint.lock);
    box(x+.054, POD.y+dy, z+.044, .025, .025, .012, paint.plate);
  }
  ball([x,POD.y+.155,z+.005], .064, paint.podGlass, [1,.38,.48], 28);
  strut([x,y0-.025,z-.055], [x,y0-.025,z+.055], .018, paint.cryo, 12);
}
export function pods() {
  const kit = workshop();
  const { box, strut, hoop, mesh } = kit;
  for (const [x, z] of [[-.16,.14],[.16,.14],[-.16,-.14],[.16,-.14]]) cryoCradle(kit, x, z);
  box(0, POD.y-POD.length/2-.035, 0, .52, .024, .43, paint.deck);
  for (const x of [-.26,.26]) strut([x,-.25,-.2],[x,.2,-.2],.012,paint.gun,10);
  hoop([0,-.26,0],[0,1,0],.25,.008,paint.cryo,48,6);
  return mesh();
}

function nozzleBell(kit, x, z, yTop) {
  const { quad, hoop, ball, strut } = kit;
  const seg = 48, rings = 6;
  const point = (j, i, inner = false) => {
    const t = j / rings, a = i / seg * Math.PI * 2;
    const radius = .026 + .047 * Math.pow(t, 1.45) - (inner ? .008 : 0);
    return new Vector3(x + Math.cos(a)*radius, yTop - NOZZLE.length*t, z + Math.sin(a)*radius);
  };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = point(j,i), b = point(j,i+1), c = point(j+1,i+1), d = point(j+1,i);
    const angle = (i+.5)/seg*Math.PI*2, radial = new Vector3(Math.cos(angle),-.25,Math.sin(angle)).normalize();
    quad(a,b,c,d,radial,paint.nozzle);
    quad(point(j,i,true),point(j+1,i,true),point(j+1,i+1,true),point(j,i+1,true),radial.clone().negate(),paint.heat);
  }
  for (const t of [0,.42,1]) {
    const r = .026 + .047*Math.pow(t,1.45), y = yTop-NOZZLE.length*t;
    hoop([x,y,z],[0,1,0],r,.007,t===1?paint.lock:paint.heat,48,8);
  }
  for (let i=0;i<10;i++) {
    const a=i/10*Math.PI*2;
    ball([x+Math.cos(a)*.074,yTop-NOZZLE.length+.006,z+Math.sin(a)*.074],.007,paint.plate,[1,1,1],8);
  }
  strut([x,yTop+.055,z],[x,yTop,z],.03,paint.gun,20);
}
export function fusion() {
  const kit = workshop();
  const { barrel, hoop, strut, ball, mesh } = kit;
  barrel(-.42,-.26,.16,.18,paint.fusion,48,0,0,'y');
  for (const y of [-.405,-.345,-.275]) hoop([0,y,0],[0,1,0],.18,.009,paint.heat,48,8);
  for (let i=0;i<12;i++) {
    const a=i/12*Math.PI*2, x=Math.cos(a)*.18,z=Math.sin(a)*.18;
    strut([x,-.405,z],[x,-.275,z],.008,paint.gun,8);
  }
  tetraVertices(1).slice(1).forEach((p,k) => {
    const x=p[0]*.42,z=p[2]*.42,y0=-.4;
    strut([x,y0,z],[p[0]*.55,-.37,p[2]*.55],.018,paint.gun,12);
    nozzleBell(kit,x,z,y0);
    ball([x,y0-NOZZLE.length-.006,z],.027,paint.thruster,[1,.45,1],20);
    strut([Math.sign(x||1)*.12,-.32,Math.sign(z||1)*.06],[x,-.43,z],.009,paint.heat,10);
    if(k===0) barrel(-.47,-.36,.026,.034,paint.core,24,x*.15,z*.15+.08,'y');
  });
  return mesh();
}

export function curvature() {
  const kit = workshop();
  const { ball, hoop, strut, barrel, mesh, outer } = kit;
  ball([0,CORE.y,0],CORE.radius,paint.core,[1,1,1],48);
  ball([0,CORE.y,0],CORE.radius*.67,paint.podGlass,[1,1,1],32);
  for (const normal of [[0,1,0],[1,0,0],[0,0,1]]) hoop([0,CORE.y,0],normal,CORE.radius+.045,.008,paint.emitter,64,8);
  for (let i=0;i<12;i++) {
    const a=i/12*Math.PI*2,b=(i+1)/12*Math.PI*2,r=CORE.radius+.045;
    strut([Math.cos(a)*r,CORE.y,Math.sin(a)*r],[0,CORE.y+Math.sin(a)*r,Math.cos(a)*r],.0045,paint.lock,6);
    ball([Math.cos(a)*r,CORE.y,Math.sin(a)*r],.01,paint.emitter,[1,1,1],10);
  }
  barrel(CORE.y-.09,CORE.y+.09,.047,.047,paint.gun,32,0,0,'y');
  for (const y of [CORE.y-.07,CORE.y+.07]) hoop([0,y,0],[0,1,0],.058,.006,paint.emitter,40,6);
  for (const v of outer) {
    const tip=asV(v).multiplyScalar(.62), start=new Vector3(0,CORE.y,0);
    strut(start,tip,.011,paint.emitter,12);
    const mid=start.clone().lerp(tip,.72);
    ball(mid,.022,paint.gun,[1,1,1],16);
    ball(tip,.027,paint.emitter,[1,1,1],20);
  }
  return mesh();
}

export function dock() {
  const kit = workshop();
  const { hoop, disc, orientedBox, strut, ball, mesh } = kit;
  const n=asV(faceNormal(OUTER,DOCK_FACE)), c=offsetOnFace(DOCK_FACE,.012), {side,up}=basis(n);
  disc(c.clone().addScaledVector(n,-.012),n,DOCK.inner-.008,paint.dark,48);
  for (const [offset,r,wire,mat] of [[0,DOCK.outer,.016,paint.dock],[.024,DOCK.inner,.011,paint.lock],[DOCK.depth,DOCK.outer+.008,.013,paint.lock],[DOCK.depth+.012,DOCK.inner-.014,.008,paint.heat]]) {
    hoop(c.clone().addScaledVector(n,offset),n,r,wire,mat,64,10);
  }
  for(let k=0;k<8;k++) {
    const a=k/8*Math.PI*2, radial=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
    const p=c.clone().addScaledVector(radial,DOCK.outer+.027).addScaledVector(n,.035);
    orientedBox(p,[.042,.074,.035],n,paint.lock,a);
    const q=c.clone().addScaledVector(radial,DOCK.inner+.015).addScaledVector(n,.025);
    strut(q,p,.009,paint.gun,10);
    ball(p.clone().addScaledVector(n,.022),.009,paint.plate,[1,1,1],10);
  }
  for(let k=0;k<6;k++) {
    const a=k/6*Math.PI*2, radial=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
    const p=c.clone().addScaledVector(radial,.075).addScaledVector(n,.002);
    orientedBox(p,[.055,.095,.009],n,paint.armor,a+.35);
  }
  return mesh();
}

function sensorDish(kit, center, normal) {
  const { tri, strut, ball, hoop }=kit, {n,side,up}=basis(normal), R=.17, seg=48, rings=6;
  const point=(r,a)=>center.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r).addScaledVector(n,.052*(r/R)**2);
  for(let j=0;j<rings;j++) for(let i=0;i<seg;i++) {
    const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,r0=j/rings*R,r1=(j+1)/rings*R;
    tri(point(r0,a),point(r1,a),point(r1,b),n,paint.dish);
    tri(point(r0,a),point(r1,b),point(r0,b),n,paint.dish);
  }
  hoop(center.clone().addScaledVector(n,.052),n,R,.008,paint.sensor,64,8);
  const feed=center.clone().addScaledVector(n,.12);
  ball(feed,.022,paint.emitter,[1,1,1],20);
  for(let i=0;i<3;i++) {
    const a=i/3*Math.PI*2;
    strut(point(R*.88,a),feed,.006,paint.gun,8);
  }
}
export function sensors() {
  const kit=workshop();
  const {ball,strut,hoop,orientedBox,box,mesh,outer}=kit,apex=outer[0];
  strut(apex,[apex.x,apex.y+.17,apex.z],.011,paint.sensor,16);
  for(const y of [apex.y+.04,apex.y+.1,apex.y+.15]) hoop([0,y,0],[0,1,0],.035,.004,paint.lock,32,6);
  ball([apex.x,apex.y+.19,apex.z],.029,paint.dish,[1,1,1],28);
  hoop([apex.x,apex.y+.12,apex.z],[0,1,0],.052,.005,paint.emitter,40,6);
  for(let i=1;i<4;i++) {
    const v=asV(outer[i]),n=v.clone().normalize();
    ball(v,.033,paint.sensor,[1,.8,1],24);
    orientedBox(v.clone().addScaledVector(n,.03),[.085,.055,.012],n,paint.armor,i*.7);
    for(const dx of [-.026,0,.026]) ball(v.clone().addScaledVector(n,.041).add(new Vector3(dx,.006,0)),.007,paint.light(.2+i*.17),[1,1,1],10);
  }
  const down=asV(faceNormal(OUTER,3));
  sensorDish(kit,offsetOnFace(3,.018),down);
  // Panorama glass has its own emissive shader channel and blue/red tomb state.
  box(.02,.34,-.02,.29,.034,.045,paint.screen);
  box(-.02,.18,.08,.045,.034,.23,paint.screen);
  for(const y of [.08,.31]) hoop([0,y,0],[0,1,0],y<.1?.34:.22,.006,paint.screen,64,6);
  ball([.08,.4,.02],.024,paint.light(.3),[1,1,1],20);
  return mesh();
}
