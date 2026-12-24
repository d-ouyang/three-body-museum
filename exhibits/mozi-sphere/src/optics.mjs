import { DoubleSide, Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three';
import { STARS } from './layout.mjs';

// Dawn-lit, weathered copper shading for the cosmos machine. Every mesh carries
// its own `local` matrix so the z-plane section still agrees with model.pick().
// Reflections are evaluated in view space: dragging the machine moves the
// softboxes and narrow highlights over the copper, gears and pulley metalwork.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform mat4 local;
  varying vec3 p, q, n, o, raw, tint, surface;
  void main() {
    q = position;
    raw = normal;
    p = (local * vec4(position, 1.)).xyz;
    o = mat3(local) * normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  #define STARS ${STARS.length}
  varying vec3 p, q, n, o, raw, tint, surface;
  uniform float cutZ, chosen, clock, glow, steady, inside, coldLight;
  uniform vec3 sun, stages;
  uniform vec4 stars[STARS];
  const float TAU = 6.28318530718;
  const vec3 KEY = vec3(-.55, .6, .58);
  const vec3 COLD = vec3(.56, 1., .8);
  float gauss(float x) { return exp(-x * x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float hash(vec3 v) { return fract(sin(dot(v, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  // Broad dawn softboxes, a cool horizon and two narrow polished-metal glints.
  vec3 lightField(vec3 r) {
    float h = r.y - .12 * r.x + .16 * r.z;
    vec3 c = vec3(.018, .023, .038);
    c += smoothstep(-.15, .72, h) * mix(vec3(.24, .17, .13), vec3(.82, .69, .53), .55 + .3 * r.x);
    c += vec3(.29, .43, .65) * .34 * gauss((h + .4) * 6.);
    c += vec3(1., .78, .52) * .72 * spot(r, vec3(-.62, .7, .38), 9.);
    c += vec3(.65, .8, 1.) * .48 * spot(r, vec3(.72, .3, -.55), 13.);
    c += vec3(1., .91, .74) * .7 * spot(r, vec3(-.34, .68, .65), 110.);
    c += vec3(.72, .9, 1.) * .52 * spot(r, vec3(.5, -.55, .7), 180.);
    return c;
  }
  vec3 dawn(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.7, -.25, .5))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.16, .14, .15) + vec3(1., .83, .64) * key * .88
      + vec3(.28, .4, .65) * fill * .42 + vec3(.95, .52, .3) * rim * .15;
  }
  float holes(vec3 d) {
    float m = 0.;
    for (int i = 0; i < STARS; i++) {
      float c = dot(d, stars[i].xyz);
      float e = (1. - stars[i].w) * .45;
      m = max(m, smoothstep(stars[i].w - e, stars[i].w + e * .3, c));
    }
    return m;
  }
  float blade() {
    if (cutZ > 8. || abs(normalize(o).z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }

  // Four spatial octaves describe alloy variation, verdigris and recessed pits.
  // Patina interrupts the reflection instead of merely tinting the whole ball.
  vec3 weatheredCopper(vec3 normal, vec3 r, float f) {
    float patina = noise(q * 3.8) * .4 + noise(q * 11.) * .29
      + noise(q * 34.) * .19 + noise(q * 97.) * .12;
    float fine = noise(q * 230.);
    float downward = 1. - smoothstep(-.8, .35, q.y);
    float oxide = smoothstep(.59 - downward * .07, .76, patina + .045 * (fine - .5));
    float pits = smoothstep(.57, .72, patina + .13 * (fine - .5));
    vec3 copper = mix(vec3(.25, .105, .046), vec3(.72, .39, .18), patina);
    copper = mix(copper, vec3(.12, .255, .205), oxide * .48);
    copper = mix(copper, vec3(.14, .078, .045), pits * .26);
    float metal = clamp(1. - oxide * .68 - pits * .28, .18, 1.);
    vec3 c = copper * dawn(normal) * (.88 + fine * .2);
    c += lightField(r) * surface.x * (.18 + .5 * metal) * (copper * .58 + .32);
    c += vec3(1., .79, .52) * surface.x * metal * .48 * spot(r, KEY, 95.);
    c += mix(vec3(.72, .36, .17), vec3(.4, .58, .72), .35) * f * (.13 + .25 * metal);
    return c;
  }

  // The exposed copper lining has real structure: meridian ribs, latitude
  // reinforcing bands and separate cold-light strips. No hatch is involved.
  vec3 copperLining(vec3 normal, vec3 r, float f) {
    vec3 d = normalize(q);
    float az = atan(d.z, d.x) / TAU;
    float lat = asin(clamp(d.y, -1., 1.)) / 3.14159265;
    float ribs = pow(.5 + .5 * cos(az * TAU * 24.), 28.);
    float hoops = pow(.5 + .5 * cos(lat * 32.), 36.);
    float strips = gauss((lat + .23) * 150.) + gauss((lat - .19) * 150.);
    float toward = pow(max(0., dot(d, sun)), 3.);
    vec3 c = vec3(.2, .098, .048) * (.48 + .52 * max(0., dot(normal, normalize(KEY))));
    c += lightField(r) * .2 + vec3(.52, .32, .17) * (ribs * .38 + hoops * .25);
    c += COLD * strips * (.07 + stages.x * .62);
    c += COLD * stages.z * (.035 + toward * .24 + ribs * .1);
    c += vec3(.38, .55, .62) * f * .13;
    return c;
  }

  // Closed solids expose a cut face through their back faces. Copper/bronze and
  // iron get lathe-like machining ridges; plaster gets mineral grains and pores.
  vec3 sectionSurface(float kind, vec3 normal, vec3 r, float f) {
    float key = max(0., dot(normal, normalize(KEY)));
    float grain = noise(p * 34.) * .65 + noise(p * 121.) * .35;
    vec3 c;
    if (kind > 2.5 && kind < 3.5) {
      float pores = smoothstep(.61, .78, grain);
      float strata = .5 + .5 * sin((p.x + p.y * .37) * 48.);
      c = tint * (.29 + key * .62 + grain * .22 + strata * .045);
      c *= 1. - pores * .28;
      c += vec3(.5, .64, .75) * f * .055;
    } else if (kind > 6.5) {
      c = tint * (.25 + key * .52 + grain * .3);
    } else {
      float machining = .5 + .5 * sin(length(p.xy) * 230. + grain * 2.4);
      float brush = noise(vec3(p.x * 8., p.y * 110., p.z * 8.));
      c = tint * (.2 + key * .55 + brush * .19 + machining * .075);
      c += lightField(r) * max(.12, surface.x) * .18;
      c += vec3(1., .82, .58) * max(.1, surface.x) * .22 * spot(r, KEY, 65.);
    }
    return c;
  }

  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    float kind = surface.z;
    bool innerFace = dot(raw, q) < 0.;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      c = sectionSurface(kind, normal, r, f);
    } else if (!gl_FrontFacing) {
      c = tint * (.24 + .42 * max(0., dot(normal, normalize(KEY)))) + lightField(r) * surface.x * .12;
    } else if (kind > 1.5 && kind < 2.5 && innerFace) {
      c = copperLining(normal, r, f);
    } else {
      c = tint * dawn(normal);
      c += lightField(r) * surface.x * .26 * (tint * .48 + .42);
      c += vec3(1., .85, .65) * surface.x * .38 * spot(r, KEY, 80.);
      c += vec3(.44, .62, .82) * surface.x * f * .14;
      if (surface.x > .34 && kind < 1.5) {
        float turned = .5 + .5 * sin(length(q.xy) * 260.);
        c *= .96 + turned * .065;
      }
      if (kind > 1.5 && kind < 2.5) {
        c = weatheredCopper(normal, r, f);
      } else if (kind > 2.5 && kind < 3.5) {
        vec3 d = normalize(q);
        float hole = holes(d);
        float sd = dot(normalize(p), sun);
        float mineral = noise(q * 42.) * .65 + noise(q * 137.) * .35;
        c *= .88 + mineral * .2;
        if (innerFace) {
          c = c * (1. - .32 * stages.z);
          c += vec3(.35, .61, .85) * stages.z * .3 * pow(max(sd, 0.), 2.);
          c = mix(c, c * .25, hole * (1. - stages.y));
          c = mix(c, COLD * 1.35, hole * stages.y);
          float core = smoothstep(.975, .992, sd), halo = pow(max(sd, 0.), 14.);
          c += vec3(.82, 1., .91) * stages.z * (1.25 * core + .45 * halo);
        } else {
          c += COLD * stages.y * (.08 + .62 * smoothstep(.86, .97, sd));
          c = mix(c, vec3(.025, .029, .035), hole * .88);
        }
      } else if (kind > 3.5 && kind < 4.5) {
        float pulse = steady > .5 ? .82 : .8 + .2 * sin(q.y * 7. - clock * 1.6);
        c = mix(c, COLD * (1.1 + .28 * pulse), stages.x * .9);
      } else if (kind > 4.5 && kind < 5.5) {
        c = mix(tint * .34, COLD * 1.75, .06 + .94 * stages.x);
      } else if (kind > 5.5 && kind < 6.5) {
        float flick = steady > .5 ? 1. : .82 + .18 * sin(clock * 13. + q.x * 40.) * sin(clock * 7.3 + q.z * 30.);
        c = mix(vec3(.35, .08, .02), vec3(1.4, .62, .2), (.45 + .55 * glow) * flick);
      } else if (kind > 6.5) {
        vec3 a = abs(normalize(o));
        float u = a.y > .7 ? p.x + p.z * .37 : p.x + p.z;
        float v = a.y > .7 ? p.z : p.y;
        float row = floor(v * 9.);
        float mortar = max(step(fract(v * 9.), .07), step(fract(u * 4.5 + row * .5), .045));
        c *= mix(1., .55, mortar) * (.9 + .2 * hash(vec3(floor(u * 4.5 + row * .5), row, 0.)));
      }
      float coldDiffuse = max(0., dot(normal, normalize(-sun + vec3(0., .25, 0.))));
      c += COLD * coldLight * (stages.x * .025 + stages.z * (.045 + coldDiffuse * .24 + f * .12));
      if (inside > .5) c += COLD * stages.z * .045 * (.4 + .6 * coldDiffuse);
    }
    c = mix(c, mix(vec3(1., .72, .4), COLD * 1.15, stages.x * .55), blade() * .86);
    c += vec3(1., .72, .4) * chosen * (.06 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, glow = { value: 0 }, steady = { value: 0 };
  const stages = { value: new Vector3() };
  const sun = { value: new Vector3() };
  const stars = { value: STARS.map(({ dir, size }) => new Vector4(dir.x, dir.y, dir.z, Math.cos(size))) };
  function material(inside = 0, cold = 0) {
    return new ShaderMaterial({
      uniforms: {
        cutZ, clock, glow, steady, stages, sun, stars,
        inside: { value: inside }, coldLight: { value: cold },
        local: { value: new Matrix4() }, chosen: { value: 0 }
      },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, clock, glow, steady, stages, sun, material };
}
