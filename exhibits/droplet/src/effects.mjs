import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, Group, Line, LineDashedMaterial,
  Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, TorusGeometry, Vector3
} from 'three';

const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));

// Dashed axis in the exploded view, the field generator's glow, and the drive
// wake. power = 1 - effect: the shell's switch means "field interrupted".
export function illumination(root) {
  const line = new Line(new BufferGeometry().setFromPoints([new Vector3(-2.71,0,0),new Vector3(2.78,0,0)]),
    new LineDashedMaterial({color:0x92c5df,dashSize:.045,gapSize:.053,transparent:true,depthWrite:false}));
  line.computeLineDistances();
  root.add(line);

  const disc = document.createElement('canvas');
  disc.width = disc.height = 128;
  const brush = disc.getContext('2d');
  const grad = brush.createRadialGradient(64,64,0,64,64,64);
  for (const [t,a] of [[0,1],[.2,.72],[.35,.32],[.66,.075],[1,0]]) {
    grad.addColorStop(t,`rgba(64,190,255,${a})`);
  }
  brush.fillStyle = grad;
  brush.fillRect(0,0,128,128);
  const glow = new Sprite(new SpriteMaterial({ map:new CanvasTexture(disc),
    blending:AdditiveBlending,transparent:true,depthWrite:false,depthTest:true }));
  glow.scale.set(1.68,1.68,1);
  root.add(glow);

  // The only external trace of the imagined drive: expanding blue rings that
  // shift towards yellow and red. They appear only in its dedicated close-up.
  const wake = new Group();
  const colors = [new Color(0x2ca6ff),new Color(0xffd46d),new Color(0xff4b30)];
  const torus = new TorusGeometry(1,.012,7,120).rotateY(Math.PI/2);
  for (let i = 0; i < 3; i++) {
    wake.add(new Mesh(torus,new MeshBasicMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending})));
  }
  root.add(wake);
  return (parts,v,solo,time) => {
    const power = 1-v.effect;
    line.visible = v.spread > .14 && v.isolation < .45;
    line.material.opacity = v.spread*.49;
    glow.visible = parts[2].visible && (solo === 2 || v.spread > .2 || v.slice > .24);
    if (glow.visible) {
      glow.position.copy(parts[2].position);
      glow.material.opacity = .75*power*Math.min(1,solo === 2 ? v.isolation : v.spread+v.slice*1.6);
    }
    wake.visible = solo === 5 && v.isolation > .78 && power > .01;
    if (!wake.visible) return;
    wake.position.copy(parts[5].position);
    wake.children.forEach((ring,i) => {
      const t = (time*.51+i/3)%1;
      ring.scale.setScalar(.035+t*.35);
      ring.position.x = .47-t*.2;
      ring.material.color.copy(colors[0]).lerp(colors[1],clamp(t*2,0,1))
        .lerp(colors[2],clamp((t-.5)*2,0,1));
      ring.material.opacity = Math.sin(Math.PI*t)**.61*power*.8;
    });
  };
}
