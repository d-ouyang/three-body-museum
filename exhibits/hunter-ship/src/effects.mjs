import {
  AddEquation, BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Line, LineDashedMaterial, Mesh, OneFactor, ShaderMaterial, SphereGeometry, Vector3, ZeroFactor
} from 'three';
import { NOZZLE, tetraVertices } from './layout.mjs';

const unpickable=()=>{};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const glow={
  transparent:true,depthWrite:false,blending:CustomBlending,blendEquation:AddEquation,
  blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor
};
const vertex=/* glsl */`
  varying vec3 lp,vn;
  void main(){lp=position;vn=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const veilFragment=/* glsl */`
  varying vec3 lp,vn;
  uniform float strength,clock,steady;
  float hash(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
  void main(){
    vec3 dir=normalize(lp);
    float rim=pow(1.-abs(normalize(vn).z),3.2);
    float blue=smoothstep(.05,.85,dir.y),red=smoothstep(.05,.85,-dir.y);
    float band=exp(-pow(dir.x*2.5,2.))*(1.-abs(dir.y));
    float drift=steady>.5?0.:clock*.065;
    vec2 g=vec2(atan(dir.z,dir.x)*9.+drift,dir.y*12.),cell=floor(g),f=fract(g);
    float h=hash(cell),star=step(.84,h)*exp(-pow((f.x-.5)*8.,2.))*exp(-pow((f.y-.5)*8.,2.));
    float dim=smoothstep(.02,.38,strength),edge=smoothstep(.22,.62,strength),display=smoothstep(.42,.78,strength);
    vec3 col=vec3(.004,.007,.016)+vec3(.17,.36,1.)*blue*.5+vec3(.8,.12,.07)*red*.42;
    col+=vec3(.28,.58,1.)*rim*edge*.72+vec3(.4,.58,1.)*band*.12;
    col+=mix(vec3(.35,.62,1.),vec3(1.,.24,.12),red)*star*display*.8;
    float alpha=dim*.075+edge*(rim*.25+band*.025)+star*display*.045;
    gl_FragColor=vec4(col,alpha);
  }`;
const plumeFragment=/* glsl */`
  varying vec3 lp,vn;
  uniform float strength,clock,steady,cutZ;
  void main(){
    if(lp.z>cutZ+1e-4)discard;
    float t=clamp(-lp.y/.55,0.,1.),facing=abs(normalize(vn).z);
    float flicker=steady>.5?1.:.88+.12*sin(clock*34.+t*18.);
    vec3 c=mix(vec3(.78,.92,1.),vec3(.2,.4,1.),t)*pow(1.-t,1.45)*facing*strength*flicker;
    gl_FragColor=vec4(c*.62,1.);
  }`;
function shader(fragmentShader,extra,options){
  return new ShaderMaterial({
    uniforms:{strength:{value:0},clock:{value:0},steady:{value:0},cutZ:{value:9},...extra},
    vertexShader:vertex,fragmentShader,toneMapped:false,...options
  });
}

export function tombEffects(probe){
  const fusionPart=probe.parts[2],cutZ=probe.section??{value:9},meshes=[];
  const place=(mesh,parent,order)=>{
    mesh.raycast=unpickable;mesh.renderOrder=order;parent.add(mesh);meshes.push(mesh);return mesh;
  };
  const veil=place(new Mesh(
    new SphereGeometry(1.35,64,40),
    shader(veilFragment,{},{transparent:true,depthWrite:false,side:DoubleSide})
  ),probe.root,1);
  const plumes=tetraVertices(1).slice(1).map(p=>{
    const mesh=place(new Mesh(
      new CylinderGeometry(.025,.085,.55,32,1,true).translate(0,-.275,0),
      shader(plumeFragment,{cutZ},{...glow,side:DoubleSide})
    ),fusionPart,2);
    mesh.position.set(p[0]*.42,-.4-NOZZLE.length,p[2]*.42);
    return mesh;
  });
  // Separation guides explain the motion without becoming geometry or framing bounds.
  const guides=probe.parts.slice(1).map((part,i)=>{
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute([0,0,0,0,0,0],3));
    const material=new LineDashedMaterial({color:i%2?0x79d9ff:0x648da9,dashSize:.045,gapSize:.035,transparent:true,opacity:0,depthWrite:false});
    const line=new Line(geometry,material);
    line.raycast=unpickable;line.frustumCulled=false;line.renderOrder=0;probe.root.add(line);
    return {line,part};
  });
  const looks=meshes.map(mesh=>mesh.material),a=new Vector3(),b=new Vector3();
  function update(v,{solo=-1,time=0,steady=false}={}){
    const clock=steady?0:time;
    for(const look of looks){
      look.uniforms.clock.value=clock;look.uniforms.steady.value=steady?1:0;
      if(look.uniforms.cutZ)look.uniforms.cutZ.value=cutZ.value??9;
    }
    const tomb=v.effect>.005&&solo<0;
    veil.visible=tomb;veil.material.uniforms.strength.value=v.effect;
    const burning=1-smooth(.62,.96,v.effect);
    for(const plume of plumes){
      plume.visible=burning>.005&&(solo<0||solo===2);
      plume.material.uniforms.strength.value=burning;
    }
    for(const {line,part} of guides){
      line.visible=solo<0&&v.spread>.025;
      line.material.opacity=.42*v.spread;
      if(line.visible){
        a.copy(part.userData.center);b.copy(a).addScaledVector(part.userData.travel,v.spread);
        const attr=line.geometry.attributes.position;
        attr.setXYZ(0,a.x,a.y,a.z);attr.setXYZ(1,b.x,b.y,b.z);attr.needsUpdate=true;
        line.geometry.computeBoundingSphere();line.computeLineDistances();
      }
    }
    return tomb&&!steady;
  }
  update({effect:0,spread:0});
  return update;
}
