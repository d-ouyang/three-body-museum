import { DoubleSide, Matrix4, ShaderMaterial, Vector3 } from 'three';

// Clinical orthographic shading. `local` maps each mesh into probe-root space,
// so the same model-space z section survives canopy flip, explode and isolation.
const NOISE = /* glsl */`
  float hash(vec3 v) {
    v = fract(v * vec3(.1031, .1030, .0973));
    v += dot(v, v.yxz + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec3 v) {
    vec3 i = floor(v), f = fract(v);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 v) {
    float s = 0., a = .5;
    for (int k = 0; k < 4; k++) { s += a * noise(v); v = v * 2.03 + 7.1; a *= .5; }
    return s;
  }`;

const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  attribute float flow;
  uniform mat4 local;
  varying vec3 p, q, n, o, tint, surface;
  varying float along;
  void main() {
    q = position;
    p = (local * vec4(position, 1.)).xyz;
    o = mat3(local) * normal;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    along = flow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, q, n, o, tint, surface;
  varying float along;
  uniform float cutZ, chosen, clock, cold, steady;
  uniform vec3 stages;
  const vec3 KEY = vec3(-.45, .7, .55);
  const vec3 ICE = vec3(.42, .86, 1.);
  ${NOISE}
  float gauss(float x) { return exp(-x * x); }
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  float filament(float x) {
    float d = abs(fract(x) - .5);
    return 1. - smoothstep(0., max(fwidth(x) * .8, .006), d);
  }
  float fresnel(vec3 normal) { return pow(1. - clamp(abs(normal.z), 0., 1.), 2.65); }

  // Broad clinical softboxes, cool floor bounce and three travelling glints.
  vec3 lightField(vec3 r) {
    float h = r.y - .11 * r.x + .14 * r.z;
    vec3 c = vec3(.009, .017, .028);
    c += smoothstep(-.12, .68, h) * mix(vec3(.15, .24, .34), vec3(.67, .79, .88), .48 + .34 * r.x);
    c += vec3(.93, .975, 1.) * .82 * spot(r, KEY, 7.);
    c += vec3(.38, .61, .82) * .52 * spot(r, vec3(.7, .32, -.55), 13.);
    c += vec3(.75, .9, 1.) * .72 * spot(r, vec3(-.18, .42, .89), 18.);
    c += vec3(.16, .35, .53) * .42 * gauss((h + .36) * 6.4);
    c += vec3(.68, .82, .92) * .42 * gauss((h - .24 + .12 * r.x) * 24.);
    c += vec3(.95, .985, 1.) * .82 * spot(r, vec3(-.31, .82, .48), 180.);
    c += vec3(.61, .86, 1.) * .58 * spot(r, vec3(.72, -.38, .58), 620.);
    c += vec3(.95, .985, 1.) * .7 * spot(r, vec3(-.12, .28, .95), 220.);
    c += vec3(.7, .49, .3) * .075 * gauss((h + .62) * 15.);
    return c;
  }
  vec3 lab(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.2, .5))));
    float sky = .5 + .5 * normal.y;
    return vec3(.105, .135, .17) + vec3(.13, .18, .23) * sky
      + vec3(1., .98, .95) * key * .78 + vec3(.26, .45, .59) * fill * .35;
  }
  vec3 shade(vec3 base, vec3 normal, float reflectance) {
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float f = fresnel(normal);
    vec3 c = base * lab(normal);
    c += lightField(r) * (.075 + reflectance * .31) * (base * .52 + .48);
    c += vec3(.9, .96, 1.) * reflectance * (.48 * spot(r, KEY, 145.) + .34 * spot(r, vec3(.52, -.46, .72), 540.));
    c += vec3(.25, .54, .76) * f * (.13 + .27 * reflectance);
    return c;
  }
  float blade() {
    if (cutZ > 8. || abs(normalize(o).z) > .99) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .004), cutZ - p.z);
  }

  vec3 lining(vec3 normal) {
    float ribs = filament(q.x * 11.);
    float hoops = filament((q.y + q.z * .16) * 18.);
    float insulation = filament((q.x - q.y * .23) * 43.);
    float guideA = gauss((q.y + .095) * 105.);
    float guideB = gauss((q.y + .42) * 120.);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c = vec3(.072, .105, .14) + lightField(r) * .2;
    c += vec3(.34, .46, .57) * (ribs * .52 + hoops * .26);
    c += vec3(.18, .25, .3) * insulation * .17;
    c += ICE * (guideA * (.12 + stages.x * .8) + guideB * (.08 + stages.y * .65));
    c += ICE * stages.z * (.025 + ribs * .12 + fresnel(normal) * .18);
    return c;
  }

  // Closed solids retain a faint engineering hatch, but metal grain, foam cells,
  // tissue and machining strata now carry the section instead of flat hatching.
  vec3 sectionSurface(float kind, vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float grain = noise(p * 39.) * .62 + noise(p * 137.) * .38;
    float hatch = .5 + .5 * sin((p.x - p.y) * 50.265);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    vec3 c;
    if (kind > 5.5 && kind < 6.5 || kind > 7.5) {
      float pores = smoothstep(.55, .76, grain);
      float layers = .5 + .5 * sin((p.y + p.z * .2) * 115.);
      c = tint * (.28 + key * .42 + grain * .28 + layers * .09);
      c *= 1. - pores * .24;
    } else if (kind > 2.5 && kind < 3.5) {
      float tissue = .5 + .5 * sin(p.x * 74. + grain * 3.);
      c = mix(tint * .58, vec3(.67, .61, .59), cold * .65) * (.4 + key * .4 + tissue * .1);
    } else {
      float machining = .5 + .5 * sin(length(p.xy) * 225. + grain * 2.4);
      float brush = noise(vec3(p.x * 8., p.y * 118., p.z * 8.));
      c = tint * (.29 + key * .43 + brush * .16 + machining * .025);
      c += lightField(r) * max(.1, surface.x) * .045;
      c += vec3(.9, .96, 1.) * max(.1, surface.x) * .025 * spot(r, KEY, 90.);
    }
    return c * (.975 + hatch * .025);
  }

  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 base = tint;
    if (kind > 1.5 && kind < 2.5) base = mix(vec3(.5, .025, .045), vec3(.3, .82, 1.), cold);
    if (kind > 2.5 && kind < 3.5) base = mix(tint, vec3(.72, .82, .94), cold * .85);
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      // Away from the actual section, exposed metal back faces are insulated
      // lining; only the cut lip itself uses solid section material.
      c = kind < 1.5 && (cutZ > 8. || abs(p.z - cutZ) > .035) ? lining(normal) : sectionSurface(kind, normal);
    } else if (!gl_FrontFacing) {
      c = lining(normal);
    } else {
      c = shade(base, normal, surface.x);
      if (kind < 1.5) {
        // Large service panels, finer milled seams and deterministic fasteners.
        float broad = max(filament(q.x * 3.4), filament((q.y + q.z * .13) * 7.5));
        float fine = filament(q.x * 27.) * .24 + filament(q.y * 34.) * .16;
        float panel = hash(floor(vec3(q.x * 3.4, q.y * 7.5, q.z * 3.)));
        if (tint.r > .35) c *= (.94 + panel * .08) * (1. - broad * .14 - fine * .055);
        c += vec3(.28, .43, .56) * broad * surface.x * .065;
      }
      if (kind > 5.5 && kind < 6.5 && tint.r > .25) {
        // Two-frequency quilted insulation with a fine stitched dash on top.
        float quilt = max(filament((q.x + q.z) * 13.), filament((q.x - q.z) * 13.));
        float stitch = pow(.5 + .5 * sin((q.x + q.z) * 310.), 18.) * quilt;
        c *= 1. - quilt * .14;
        c += vec3(.52, .65, .74) * stitch * .16;
      }
      if (kind > 7.5) {
        float weave = sin(q.x * 440.) * sin(q.z * 390.);
        float stitch = filament(q.z * 62.);
        c *= .92 + weave * .055;
        c += vec3(.28, .43, .51) * stitch * .12;
      }
      if (kind > 6.5 && kind < 7.5) {
        float scan = .5 + .5 * sin(q.y * 620.);
        c = c * .52 + tint * (surface.y + .17) + ICE * scan * .018;
      }
      if (surface.y > .01 && kind < 1.5) c += base * surface.y * .5;
      if (kind > 1.5 && kind < 2.5) {
        float pulse = steady > .5 ? .55 : .5 + .5 * sin(along * 34. - clock * 5.5);
        c += base * (.16 + .42 * pulse) * (.4 + .6 * cold);
      }
      if (kind > 3.5 && kind < 4.5) {
        vec2 grid = vec2(q.x * 34., (q.y + q.z) * 38.);
        vec2 cell = fract(grid);
        float rnd = hash(vec3(floor(grid), 2.7));
        float window = step(.14, cell.x) * step(cell.x, .86) * step(.22, cell.y) * step(cell.y, .78);
        vec3 lamp = mix(vec3(1., .48, .17), ICE, stages.x);
        c = mix(vec3(.012, .026, .038), lamp * (.72 + rnd * .7), window);
        c += lamp * window * stages.y * (.12 + rnd * .28);
      }
      if (kind > 4.5 && kind < 5.5 || kind < 1.5) {
        // Condensation comes before rime; high-frequency droplets interrupt the
        // reflection, then a second scale of crystalline veins spreads upward.
        float droplets = smoothstep(.72, .88, noise(q * 113.));
        float film = stages.y * (kind < 1.5 ? 1. : .45);
        c = mix(c, c * .83 + lightField(reflect(vec3(0., 0., -1.), normal)) * .14, film * (.12 + droplets * .3));
        float up = clamp((q.y + .72) / 1.18, 0., 1.);
        float reach = stages.z * 1.2 - up + (fbm(q * 31.) - .5) * .45;
        float rime = smoothstep(0., .18, reach) * (kind > 4.5 ? .85 : .34);
        float vein = pow(1. - abs(noise(q * 73.) * 2. - 1.), 9.);
        c = mix(c, vec3(.78, .89, .98) * (.72 + .28 * max(0., normal.y)) + ICE * vein * .16, rime);
      }
    }
    // Both sides of a thin triangle band at the plane belong to the section;
    // shading the front side as exterior metal creates bright radial slivers.
    if (cutZ < 8. && abs(p.z - cutZ) < .018) c = sectionSurface(kind, normal);
    // Multiple nested back faces can meet the plane: keep their material readout
    // instead of accumulating an opaque white blade on every layer.
    c = mix(c, ICE * 1.15, blade() * (gl_FrontFacing ? .32 : .08));
    float f = fresnel(normal);
    c += vec3(.25, .85, 1.) * chosen * (.06 + .55 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

// Glass keeps a transparent crown while its transmission falls and frost grows.
const glassVertex = /* glsl */`
  uniform mat4 local;
  varying vec3 p, q, n;
  void main() {
    q = position;
    p = (local * vec4(position, 1.)).xyz;
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const glassFragment = /* glsl */`
  varying vec3 p, q, n;
  uniform float cutZ, chosen, frost, gain, low, high;
  ${NOISE}
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float facing = abs(normal.z);
    float fres = pow(1. - facing, 2.7);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    float glint = spot(r, vec3(-.45, .7, .55), 180.) + .55 * spot(r, vec3(.62, -.28, .73), 520.);
    float strip = exp(-pow((r.y - .24 + r.x * .12) * 28., 2.));
    vec3 c = vec3(.4, .65, .82) * (.25 + .58 * fres) + vec3(.93, .98, 1.) * glint * .85;
    c += vec3(.5, .76, .94) * strip * .11;
    float a = .055 + .46 * fres + glint * .38 + frost * .14;

    float h = clamp((q.y - low) / (high - low), 0., 1.);
    float grain = fbm(q * 24.);
    float vein = 1. - abs(noise(q * 58. + grain * 2.) * 2. - 1.);
    float reach = frost * gain * 1.02 - h * 1.2 + (grain - .5) * .52;
    float cover = smoothstep(0., .095, reach);
    float crystal = pow(vein, 9.) * cover;
    float fern = pow(.5 + .5 * sin((q.x + q.z * 1.7) * 175. + grain * 15.), 20.) * cover;
    vec3 ice = vec3(.72, .85, .95) * (.7 + .32 * grain) + vec3(.88, .97, 1.) * (crystal * .38 + fern * .2);
    c = mix(c, ice, cover * .9);
    a = mix(a, .4 + .28 * grain + .17 * crystal, cover);

    c += vec3(.25, .85, 1.) * chosen * (.1 + .6 * fres);
    a = max(a, chosen * .25);
    gl_FragColor = vec4(c, clamp(a, 0., .95));
  }`;

export function optics() {
  const cutZ = { value: 9 }, clock = { value: 0 }, cold = { value: 0 }, steady = { value: 0 }, frost = { value: 0 };
  const stages = { value: new Vector3() };
  function material() {
    return new ShaderMaterial({
      uniforms: { cutZ, clock, cold, steady, stages, local: { value: new Matrix4() }, chosen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  function glass({ gain = 1, low = 0, high = 1 } = {}) {
    return new ShaderMaterial({
      uniforms: { cutZ, frost, local: { value: new Matrix4() }, chosen: { value: 0 }, gain: { value: gain }, low: { value: low }, high: { value: high } },
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    });
  }
  return { cutZ, clock, cold, steady, frost, stages, material, glass };
}
