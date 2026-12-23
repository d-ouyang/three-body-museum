import { DoubleSide, ShaderMaterial } from 'three';

// The exhibit uses an orthographic camera. Reflections are evaluated in view
// space so dragging the model actually moves the galaxy across its surface.
const vertex = /* glsl */`
  varying vec3 p, n;
  #ifdef INSIDE
    attribute vec3 alloy;
    attribute vec3 finish;
    varying vec3 tint, surface;
  #endif
  void main() {
    p = position;
    n = normalMatrix * normal;
    #ifdef INSIDE
      tint = alloy;
      surface = finish;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const shared = /* glsl */`
  varying vec3 p, n;
  uniform float power, chosen, clock;
  const float TAU = 6.28318530718;
  float sq(float x) { return x * x; }
  float gauss(float x) { return exp(-x * x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash3(vec3 v) {
    v = fract(v * vec3(.1031, .11369, .13787));
    v += dot(v, v.yzx + 19.19);
    return fract((v.x + v.y) * v.z);
  }
  float noise3(vec3 v) {
    vec3 i = floor(v), b = fract(v);
    b = b * b * (3. - 2. * b);
    vec2 s = vec2(1.,0.);
    return mix(mix(mix(hash3(i), hash3(i+s.xyy), b.x),
                   mix(hash3(i+s.yxy), hash3(i+s.xxy), b.x), b.y),
               mix(mix(hash3(i+s.yyx), hash3(i+s.xyx), b.x),
                   mix(hash3(i+s.yxx), hash3(i+1.), b.x), b.y), b.z);
  }

  // Large soft reflectors, a planetary limb, and a narrow stand of light
  // perpendicular to the ecliptic. None of the highlights are baked to the UVs.
  vec3 lightField(vec3 r) {
    float h = r.y - .125 * r.x + .15 * r.z;
    float z = r.z;
    float x = r.x;
    vec3 steel = vec3(.73, .84, .97);
    vec3 white = vec3(1., .992, .972);
    vec3 blue = vec3(.32, .55, .88);
    vec3 c = vec3(.012, .022, .043);
    float panel = smoothstep(.075, .65, h);
    c += panel * mix(vec3(.20,.36,.55), steel, .54 + .41*x);
    c += steel * .16 * gauss((h-.28)*3.5);
    float shelf = h - .245 + .16 * x*x + .05 * z;
    c += white * smoothstep(-.018, .025, shelf) * exp(-max(0., shelf) * 5.3) * (.31+.29*z);
    c += white * 1.05 * spot(r, vec3(-.67,.68,.35), 7.);
    c += vec3(.92,.96,1.) * .88 * spot(r, vec3(.72,.48,-.45), 10.);
    c *= 1. - .64 * spot(r, vec3(-.11,.8,-.52), 6.);
    float rim = h + .385 - .15 * x + .13 * z;
    c += steel * (.49 + .29 * x) * gauss((rim+.21) * 4.6);
    c += blue * .40 * gauss(rim * 10.);
    c += white * (.77-.38*x) * gauss(rim * 64.);
    c += steel * .16 * gauss((rim-.06) * 80.);
    c += steel * .75 * spot(r, vec3(-.25,-.92,-.31), 8.);
    c += white * .76 * spot(r, vec3(.7,-.48,-.65), 18.);
    float strip = dot(r, normalize(vec3(.96, .2, .32))) + .38;
    c += steel * gauss(strip*9.) * smoothstep(-.1,.81,z) * smoothstep(-.3,.7,h);
    c += white * gauss(strip*49.) * .67 * smoothstep(.2,.7,z) * smoothstep(-.1,.5,h);
    c += steel * .76 * spot(r, vec3(-1.,-.24,-.08), 12.);
    c += vec3(.8,.94,1.) * spot(r, vec3(.94,.05,.21), 26.);
    return c;
  }
  vec3 focus(vec3 c, float f) {
    vec3 ice = vec3(.19,.84,1.);
    return c + ice * chosen * (.075 + .72 * f);
  }
`;

const shell = shared + /* glsl */`
  uniform sampler2D sky;
  uniform float cut, spread;
  vec3 mercury(vec3 normal, vec3 r, float f) {
    vec3 c = lightField(r);
    // Fold the same sky into the shell, never a screen-space decal.
    vec2 uv = vec2(.5 + atan(r.x, r.z) / TAU, .47 + asin(clamp(r.y, -1., 1.)) / 3.141593);
    uv.y += .28 * r.x - .018;
    vec3 stars = texture2D(sky, uv, -1.25).rgb;
    float belt = r.y - .13 * r.x + .075 * r.z;
    float dust = noise3(7. * r) * .55 + noise3(23. * r) * .32 + noise3(97. * r) * .13;
    float edge = belt + .022 + (dust-.5)*.22;
    c += (stars - vec3(.009,.017,.032)) * (.66 + gauss(edge*6.) * 2.3);
    c += vec3(.81,.9,1.) * max(0., dust-.33) * (gauss(edge*16.) + gauss(edge*4.)*.22);
    c += vec3(.64,.84,1.) * (gauss((edge-.032)*80.) * .11);
    c += vec3(.82,.94,1.) * (f * .62 + pow(f,4.) * .8);
    c += spot(r, vec3(-.78,.5,.13), 440.) * vec3(1.6,1.6,1.65);
    c += spot(r, vec3(.32,-.51,.85), 1220.) * vec3(.84,1.,1.2);
    return c;
  }

  vec3 weathered(vec3 normal, vec3 r, float f) {
    float patina = noise3(p * 4.) * .42 + noise3(p * 12.) * .29
      + noise3(p * 39.) * .18 + noise3(p * 125.) * .11;
    float fine = noise3(p * 260.);
    float pits = smoothstep(.52,.71,patina + .16*(fine-.5));
    vec3 brass = mix(vec3(.29,.192,.091),vec3(.85,.66,.37),patina);
    brass = mix(brass, vec3(.18,.105,.066),pits*.94);
    brass = mix(brass, vec3(.18,.255,.235),smoothstep(.64,.82,patina));
    float sun = max(0.,dot(normal, normalize(vec3(-.43,.68,.5))));
    float shine = spot(r,vec3(-.51,.7,.5),10.) + .4*spot(r,vec3(.29,-.8,-.2),6.);
    return brass * (.29 + sun*.83 + fine*.17) +
      vec3(1.,.84,.6)*shine*(.18 + fine*.21)*(1.-pits) + vec3(.41,.5,.58)*f;
  }

  vec3 lining(vec3 normal, vec3 r, float f) {
    // Longitudinal filaments on the exposed inner face only.
    float a = atan(p.y, p.z) / TAU;
    float s = (p.x + 1.75) / 3.5;
    float thread = abs(fract(a*96. + sin(s*9.)*.4)-.5);
    float seam = abs(fract(s*32.)-.5);
    float strut = smoothstep(.43,.49,thread) * .09 + smoothstep(.44,.49,seam) * .08;
    vec3 c = vec3(.045,.067,.10) + lightField(r)*.22;
    c += strut * vec3(.48,.63,.79);
    c += vec3(.12,.59,.78) * (1.-smoothstep(.008,.043,abs(fract(a*16.)-.5))) * .47 * power;
    c += vec3(.29,.54,.67) * (1.-smoothstep(.0,.015,abs(fract(s*8.)-.5))) * .5;
    return c + f*vec3(.36,.49,.62);
  }
  void main() {
    float longitudinal = p.z / max(length(p.yz), .00001);
    float distanceToCut = cut - longitudinal;
    float width = max(fwidth(longitudinal), .001);
    if (cut < 1. && distanceToCut < 0.) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0.,0.,-1.), normal);
    float f = pow(1. - clamp(normal.z, .0, 1.), 3.);
    vec3 c;
    if (gl_FrontFacing) {
      c = mercury(normal, r, f);
      if (power < .9999) c = mix(weathered(normal, r, f),c,power);
    } else {
      c = lining(normal,r,f);
    }
    float blade = cut < 1. ? 1.-smoothstep(.15,1.55,distanceToCut / width) : 0.;
    float boundary = (1.-smoothstep(.003,.012,abs(p.y))) * smoothstep(.0,.15,spread);
    c = mix(c, mix(vec3(.87,.7,.38),vec3(.62,.928,1.),power), max(blade,boundary)*.91);
    gl_FragColor = vec4(focus(c,f), 1.);
  }`;

const inner = shared + /* glsl */`
  varying vec3 tint, surface;
  void main() {
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(.0,.0,-1.),normal);
    float f = pow(1. - clamp(normal.z,.0,1.), 2.35);
    float l1 = max(.0, dot(normal,normalize(vec3(-.37,.81,.43))));
    float l2 = max(.0, dot(normal,normalize(vec3(.47,-.71,.47))));
    vec3 c = tint * (.14 + .75*l1 + vec3(.30,.51,.69)*l2);
    c += lightField(r) * surface.x * (tint*.79+.21);
    c += vec3(.42,.71,.94) * f * (.24+.23*power);
    c += vec3(.8,.91,1.) * surface.x * 1.1 * spot(r,vec3(-.34,.67,.51),90.);
    if (surface.y > .01) {
      float pulse = .91+.09*cos(clock*2.3 + p.x*9.);
      c = c*.27 + tint*surface.y*(.16 + power*pulse);
    }
    if (surface.z > .01) {
      float b = noise3(p*20. + vec3(0.,clock*.06,.0));
      float arc = abs(sin(18.*p.x + 11.*p.y + 6.*b + clock*.62));
      float fire = .18 + .75*b + .68*f + .67*pow(arc, 12.);
      c += power * surface.z * tint * fire;
      c += (vec3(.2,.69,.92) * f + vec3(.52,.91,1.) * pow(max(0.,normal.z), 8.)) * power * surface.z;
    }
    gl_FragColor = vec4(focus(c,f),1.);
  }`;

export function optics(sky) {
  const power = {value: 1}, clock = {value: 0}, cut = {value: 1}, spread = {value: 0};
  function material(isShell) {
    return new ShaderMaterial({
      defines: isShell ? {} : { INSIDE: 1 },
      uniforms: { power, clock, cut, spread, sky: {value: sky ?? null}, chosen: {value: 0} },
      vertexShader: vertex,
      fragmentShader: isShell ? shell : inner,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { power, clock, cut, spread, material };
}
