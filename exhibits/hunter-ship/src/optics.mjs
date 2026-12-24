import { DoubleSide, ShaderMaterial } from 'three';
import { FACES, faceNormal, tetraVertices } from './layout.mjs';

const verts = tetraVertices(1);
const vec = v => `vec3(${v.map(x => x.toFixed(8)).join(',')})`;
const normals = FACES.map((_, i) => faceNormal(verts, i));

const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  varying vec3 p, n, o, tint, surface;
  void main() {
    p = position;
    o = normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, o, tint, surface;
  uniform float cutZ, chosen, clock, tomb, steady, lights;
  const vec3 KEY = vec3(-.48, .72, .52);
  const vec3 ICE = vec3(.38, .82, 1.);
  const vec3 V0 = ${vec(verts[0])}, V1 = ${vec(verts[1])}, V2 = ${vec(verts[2])}, V3 = ${vec(verts[3])};
  const vec3 N0 = ${vec(normals[0])}, N1 = ${vec(normals[1])}, N2 = ${vec(normals[2])}, N3 = ${vec(normals[3])};
  float gauss(float x) { return exp(-x*x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0.,dot(v,normalize(d))),k); }
  float hash2(vec2 v) {
    v=fract(v*vec2(123.34,456.21)); v+=dot(v,v+45.32); return fract(v.x*v.y);
  }
  float hash3(vec3 v) {
    v=fract(v*vec3(.1031,.11369,.13787)); v+=dot(v,v.yzx+19.19); return fract((v.x+v.y)*v.z);
  }
  float noise3(vec3 v) {
    vec3 i=floor(v),b=fract(v); b=b*b*(3.-2.*b);
    return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),b.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),b.x),b.y),
      mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),b.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),b.x),b.y),b.z);
  }
  float filament(float x) {
    float d=abs(fract(x)-.5); return 1.-smoothstep(0.,max(fwidth(x)*.72,.006),d);
  }
  float fresnel(vec3 normal) { return pow(1.-clamp(abs(normal.z),0.,1.),2.7); }
  vec3 lightField(vec3 r) {
    float h=r.y-.12*r.x+.15*r.z;
    vec3 c=vec3(.009,.016,.029);
    c+=smoothstep(-.1,.7,h)*mix(vec3(.12,.2,.3),vec3(.65,.75,.84),.5+.32*r.x);
    c+=vec3(.96,.98,1.)*.96*spot(r,KEY,7.);
    c+=vec3(.38,.58,.79)*.62*spot(r,vec3(.72,.34,-.54),13.);
    c+=vec3(.16,.34,.57)*.5*gauss((h+.36)*7.);
    c+=vec3(.75,.84,.92)*.5*gauss((h-.25+.12*r.x)*29.);
    c+=vec3(.94,.98,1.)*.88*spot(r,vec3(-.3,.8,.52),190.);
    c+=vec3(.54,.8,1.)*.52*spot(r,vec3(.72,-.38,.58),680.);
    c+=vec3(.64,.43,.25)*.1*gauss((h+.62)*15.);
    return c;
  }
  vec3 bary(vec3 a,vec3 b,vec3 c) {
    vec3 v0=b-a,v1=c-a,v2=p-a;
    float d00=dot(v0,v0),d01=dot(v0,v1),d11=dot(v1,v1),d20=dot(v2,v0),d21=dot(v2,v1);
    float den=d00*d11-d01*d01;
    float v=(d11*d20-d01*d21)/den,w=(d00*d21-d01*d20)/den;
    return vec3(1.-v-w,v,w);
  }
  vec3 faceCoords(out float id) {
    vec3 no=normalize(o);
    float d0=abs(dot(no,N0)),d1=abs(dot(no,N1)),d2=abs(dot(no,N2)),d3=abs(dot(no,N3));
    if(d0>max(d1,max(d2,d3))) { id=0.; return bary(V0,V1,V2); }
    if(d1>max(d2,d3)) { id=1.; return bary(V0,V2,V3); }
    if(d2>d3) { id=2.; return bary(V0,V3,V1); }
    id=3.; return bary(V1,V3,V2);
  }
  vec3 shade(vec3 base,vec3 normal,vec3 r,float reflectance,float environment) {
    float key=max(0.,dot(normal,normalize(KEY)));
    float fill=max(0.,dot(normal,normalize(vec3(.62,-.38,.45))));
    vec3 c=base*(vec3(.14,.17,.22)+vec3(1.,.965,.9)*key*.72+vec3(.27,.44,.65)*fill*.3);
    c+=lightField(r)*(.12+reflectance*.34)*(base*.52+.48)*environment;
    c+=vec3(.9,.96,1.)*reflectance*(.6*spot(r,KEY,150.)+.34*spot(r,vec3(.52,-.46,.72),590.))*environment;
    c+=vec3(.26,.5,.75)*fresnel(normal)*(.15+.27*reflectance);
    return c;
  }
  vec3 hullColor(vec3 normal,vec3 r,float f,float dim,float rimStage) {
    float id; vec3 b=faceCoords(id);
    float border=min(b.x,min(b.y,b.z));
    float edge=1.-smoothstep(.006,.018,border);
    float seam=max(filament(b.x*3.5),filament(b.y*3.5))*.5+filament(b.z*4.)*.25;
    seam*=smoothstep(.015,.06,border);
    float weld=filament(b.x*7.)*step(.48,fract(b.y*34.))*.3;
    float grain=noise3(p*43.)*.6+noise3(p*137.)*.4;
    float panel=hash2(floor(vec2(b.x,b.y)*6.)+id*7.1);
    vec3 base=tint*(.82+b.x*.16+b.y*.09+grain*.07+panel*.08)*(1.-edge*.32-seam*.19-weld*.12);
    vec3 brushed=normalize(normal+vec3((b.x-.5)*.035,(noise3(p*3.)-.5)*.045,(b.y-.5)*.035));
    vec3 c=shade(base,brushed,reflect(vec3(0.,0.,-1.),brushed),surface.x,1.-dim*.92)*1.12;
    c+=vec3(.3,.44,.56)*(edge+seam)*surface.x*.09*(1.-dim*.7);
    // Sparse hash cabin windows and maintenance lamps on the planar triangles.
    vec2 grid=vec2(b.x,b.y)*vec2(15.,17.),cell=floor(grid),uv=fract(grid);
    float rnd=hash2(cell+id*13.7);
    float window=step(.89,rnd)*step(.37,uv.x)*step(uv.x,.61)*step(.41,uv.y)*step(uv.y,.57)*smoothstep(.035,.09,border);
    vec3 warm=mix(vec3(1.,.69,.35),vec3(.53,.8,1.),step(.94,rnd));
    c+=warm*window*(.5+.18*grain)*(1.-dim*.82);
    float service=step(.973,hash2(cell+id+8.3))*filament(b.x*15.);
    c+=ICE*service*.34*(1.-dim*.55);
    c+=mix(vec3(.19,.42,.85),vec3(.42,.76,1.),f)*rimStage*f*.78;
    return c;
  }
  vec3 lining(vec3 normal,vec3 r,float dim) {
    float id; vec3 b=faceCoords(id);
    float ribs=max(filament(b.x*7.),filament(b.y*7.));
    float rails=filament(b.z*11.)*.6;
    float pipe=filament((b.x+b.y)*19.)*step(.32,fract(b.z*27.));
    float guide=filament((b.x-b.y)*3.5);
    vec3 c=vec3(.025,.043,.066)+lightField(r)*.13*(1.-dim*.65);
    c+=vec3(.32,.43,.54)*(ribs*.52+rails*.32+pipe*.18);
    c+=vec3(.1,.58,.82)*guide*(.6+.3*(1.-dim));
    c+=vec3(.24,.42,.62)*fresnel(normal)*.34;
    return c;
  }
  float blade() {
    if(cutZ>8.||abs(normalize(o).z)>.99) return 0.;
    return 1.-smoothstep(0.,max(fwidth(p.z)*1.7,.004),cutZ-p.z);
  }
  vec3 sectionColor(vec3 normal,vec3 r) {
    float hatch=smoothstep(.42,.58,fract((p.x-p.y)*34.));
    float laminate=filament((p.x+p.y)*18.);
    vec3 c=mix(tint*.25,tint*.48,hatch*.5)+lightField(r)*.1;
    c+=vec3(.34,.45,.56)*laminate*.22;
    return c;
  }
  vec3 display(vec3 normal,vec3 r,float stage) {
    vec2 g=vec2((p.x+p.z)*44.,p.y*47.),cell=floor(g),uv=fract(g);
    float h=hash2(cell),star=step(.79,h)*exp(-dot(uv-.5,uv-.5)*55.);
    float scan=filament(p.y*80.)*.14;
    vec3 live=vec3(.025,.15,.22)+vec3(.26,.75,1.)*(star*.9+scan);
    vec3 spectral=mix(vec3(.18,.42,1.),vec3(1.,.2,.11),step(.53,hash2(cell+4.7)));
    vec3 dead=vec3(.008,.012,.035)+spectral*star*1.35+vec3(.12,.22,.5)*scan;
    vec3 c=mix(live,dead,stage);
    c+=lightField(r)*.18+vec3(.32,.7,1.)*fresnel(normal)*.36;
    return c;
  }
  void main() {
    if(p.z>cutZ+1e-4) discard;
    vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 r=reflect(vec3(0.,0.,-1.),normal);
    float f=fresnel(normal),kind=surface.z;
    float dim=smoothstep(.02,.38,tomb);
    float rimStage=smoothstep(.22,.62,tomb);
    float displayStage=smoothstep(.42,.78,tomb);
    vec3 c;
    if(kind<.5 && !gl_FrontFacing) {
      c=lining(normal,r,dim);
    } else if(kind<.5) {
      c=hullColor(normal,r,f,dim,rimStage);
    } else if(kind>5.5&&kind<6.5) {
      c=display(normal,r,displayStage);
    } else if(!gl_FrontFacing&&kind<1.5&&cutZ<8.&&blade()>.01) {
      c=sectionColor(normal,r);
    } else {
      c=shade(tint,normal,r,surface.x,1.-dim*.62);
      if(!gl_FrontFacing) c*=.62;
      if(kind>3.5&&kind<4.5) {
        c=c*.48+vec3(.12,.32,.4)+lightField(r)*.5*(1.-dim*.6);
        c+=vec3(.5,.86,1.)*f*.65+tint*surface.y*.45;
      }
      if(surface.y>.01&&kind<1.5) c=c*.55+tint*surface.y*(.7+.3*(1.-dim));
      if(kind>1.5&&kind<2.5) {
        float pulse=steady>.5?.76:.7+.3*sin(clock*3.+surface.y*8.);
        c=mix(c*.4,tint*(.25+1.35*pulse),lights);
      }
      if(kind>2.5&&kind<3.5) {
        float flicker=steady>.5?1.:.9+.1*sin(clock*34.+p.y*27.);
        c=tint*(.025+lights*(1.15+.65*flicker));
      }
      if(kind>4.5&&kind<5.5) {
        float pulse=steady>.5?.68:.62+.22*sin(clock*2.4+p.y*11.);
        c=mix(c,tint*(.85+.4*pulse)+ICE*f*.4,.7)*(1.-dim*.64);
      }
    }
    c*=1.-dim*.46;
    c=mix(c,c*vec3(.52,.61,.82),dim*.35);
    float cutEdge=blade();
    vec3 cutTint=kind<.5?vec3(.4,.88,1.):mix(vec3(.3,.5,.65),vec3(.7,.94,1.),clamp(surface.x,0.,1.));
    c=mix(c,cutTint*(1.+.2*rimStage),cutEdge*.92);
    c+=ICE*chosen*(.06+.55*f);
    gl_FragColor=vec4(c,1.);
  }`;

export function optics() {
  const cutZ={value:9},clock={value:0},tomb={value:0},steady={value:0},lights={value:1};
  function material() {
    return new ShaderMaterial({
      uniforms:{cutZ,clock,tomb,steady,lights,chosen:{value:0}},
      vertexShader:vertex,fragmentShader:fragment,side:DoubleSide,toneMapped:false
    });
  }
  return {cutZ,clock,tomb,steady,lights,material};
}
