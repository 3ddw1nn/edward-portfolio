import * as THREE from "three";

// Colors go to the screen exactly as written below.
THREE.ColorManagement.enabled = false;

/**
 * Four drawn-in-ink 3D shots, cut together by scroll progress.
 * Every surface writes flat color + hatching amount + normal/depth; one final pass
 * turns that into ink outlines, hatching and the slanted wipes between shots.
 */

type Vec3 = [number, number, number];
const { sin, cos, PI, abs, min, max, hypot } = Math;
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Same numbers every visit, so the composition never changes by accident.
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const INK = "#0b0a0d";
const BONE = "#f1eadc";
const RED = "#d9202b";
const palettes = [
  { sky: RED, paper: BONE, accent: BONE },
  { sky: "#f6b414", paper: BONE, accent: RED },
  { sky: BONE, paper: "#ffffff", accent: RED },
  { sky: "#2742d1", paper: BONE, accent: "#f6b414" },
].map((p) => ({ sky: new THREE.Color(p.sky), paper: new THREE.Color(p.paper), accent: new THREE.Color(p.accent) }));

/** Scroll positions of the three cuts. Hero.tsx times its captions to these. */
export const cuts = [0.2, 0.46, 0.72];

const shared = {
  time: { value: 0 },
  sky: { value: new THREE.Color() },
  paper: { value: new THREE.Color() },
  accent: { value: new THREE.Color() },
  ink: { value: new THREE.Color(INK) },
  sun: { value: new THREE.Vector3(0.5, 0.7, 0.5) },
  fogNear: { value: 20 },
  fogFar: { value: 90 },
};

const dragonPath = /* glsl */ `
  vec3 path(float s) {
    float w = s * 9.0 - time * 0.55;
    float open = smoothstep(0.0, 0.16, s);
    return vec3(sin(w) * (1.2 + 4.2 * open), cos(w * 0.8) * (0.6 + 2.6 * open), 4.0 - s * 30.0);
  }`;
const dragonAt = (s: number, time: number): Vec3 => {
  const w = s * 9 - time * 0.55;
  const o = ease(clamp(s / 0.16));
  return [sin(w) * (1.2 + 4.2 * o), cos(w * 0.8) * (0.6 + 2.6 * o), 4 - s * 30];
};

type Kind = "ink" | "paper" | "accent" | "glow";
type Shape = "cloth" | "dragon" | "ground";

function material(kind: Kind, shape?: Shape, map?: THREE.Texture) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { ...shared, map: { value: map ?? null } },
    defines: { [`KIND_${kind.toUpperCase()}`]: 1, ...(shape && { [`SHAPE_${shape.toUpperCase()}`]: 1 }), ...(map && { MAP: 1 }) },
    vertexShader: /* glsl */ `
      uniform float time;
      out vec3 vView;
      out vec2 vUv;
      ${dragonPath}
      void main() {
        vUv = uv;
        vec3 p = position;
        #ifdef SHAPE_CLOTH
          float loose = 1.0 - uv.y;
          p.x += (sin(p.y * 3.0 + time * 3.1 + p.z * 3.0) * 0.16 + 0.55) * loose * loose;
          p.z += sin(p.x * 4.0 + time * 2.3) * 0.12 * loose;
        #endif
        #ifdef SHAPE_DRAGON
          float s = uv.x;
          vec3 c = path(s);
          vec3 t = normalize(path(s + 0.004) - c);
          vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), t));
          vec3 up = cross(t, side);
          float r = 1.0 * pow(1.0 - s, 0.7) * smoothstep(-0.03, 0.05, s);
          float a = uv.y * 6.28318;
          float ridge = pow(max(0.0, sin(a)), 24.0) * fract(-s * 58.0) * 1.7;
          p = c + (side * cos(a) * 0.8 + up * sin(a)) * r * (1.0 + ridge);
        #endif
        vec4 v = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          v = instanceMatrix * v;
        #endif
        v = modelViewMatrix * v;
        vView = v.xyz;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 outColor;
      layout(location = 1) out vec4 outShape;
      uniform vec3 sky, paper, accent, ink, sun;
      uniform float time, fogNear, fogFar;
      uniform sampler2D map;
      in vec3 vView;
      in vec2 vUv;
      void main() {
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        float l = dot(n, normalize((viewMatrix * vec4(sun, 0.0)).xyz));
        float lit = smoothstep(0.0, 0.05, l);
        float hatch = 0.0;
        vec3 c;
        #ifdef MAP
          if (texture(map, vUv).r < 0.5) discard;
        #endif
        #if defined(KIND_INK)
          c = ink;
          hatch = 0.5 * smoothstep(0.1, 0.95, l);           // light scratches
        #elif defined(KIND_PAPER)
          c = mix(mix(paper, sky, 0.45), paper, lit);
          hatch = -(1.0 - smoothstep(-0.5, 0.45, l));       // dark hatching
        #elif defined(KIND_ACCENT)
          c = mix(mix(accent, ink, 0.45), accent, lit);
          hatch = -(1.0 - smoothstep(-0.7, 0.2, l)) * 0.7;
        #else
          c = accent;
        #endif
        #ifdef SHAPE_DRAGON
          // Belly plates and scales, drawn rather than modelled.
          float a = vUv.y;
          if (a > 0.62 && a < 0.88) { c = mix(sky, ink, step(0.8, fract(vUv.x * 150.0))); hatch = 0.0; }
        #endif
        float fog = smoothstep(fogNear, fogFar, -vView.z);
        #ifdef MAP
          fog = 0.0;
        #endif
        c = mix(c, sky, fog * 0.92);
        outColor = vec4(c, hatch * (1.0 - fog) * 0.5 + 0.5);
        #if defined(KIND_GLOW) || defined(MAP)
          outShape = vec4(0.5, 0.5, 1.0, 900.0);
        #else
          outShape = vec4(n * 0.5 + 0.5, -vView.z);
        #endif
      }`,
  });
}

const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1) * 0.28 + noise(p * 4.3) * 0.17; }`;

const fullscreen = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`;

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...shared, shot: { value: 0 }, aspect: { value: 1 }, center: { value: new THREE.Vector2() }, local: { value: 0 } },
    vertexShader: fullscreen,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 outColor;
      layout(location = 1) out vec4 outShape;
      uniform vec3 sky, paper, accent, ink;
      uniform float time, shot, aspect, local;
      uniform vec2 center;
      in vec2 vUv;
      ${noise}
      void main() {
        vec2 p = (vUv * 2.0 - 1.0 - center) * vec2(aspect, 1.0) / min(1.0, aspect * 0.9);
        float r = length(p), a = atan(p.y, p.x);
        vec3 c = sky;
        if (shot < 0.5) {
          // Black sun with a ragged white corona
          float flare = 0.06 * noise(vec2(a * 7.0, floor(time * 6.0))) + 0.05 * pow(noise(vec2(a * 22.0, 3.0)), 3.0) * 3.0;
          float R = 0.62 + local * 0.2;
          c = mix(c, paper, step(r, R + flare));
          c = mix(c, ink, step(r, R));
          float smoke = fbm(vec2(vUv.x * 2.4 * aspect + time * 0.012, vUv.y * 9.0));
          c = mix(c, ink, step(0.63 + 0.28 * abs(vUv.y - 0.86), smoke) * step(R + 0.1, r));
        } else if (shot < 1.5) {
          // Speed lines out of the vanishing point
          float k = floor(a * 46.0), h = hash(vec2(k, 1.0));
          float start = 0.35 + 0.9 * hash(vec2(k, floor(time * 9.0 + h * 9.0)));
          float thin = abs(fract(a * 46.0) - 0.5) * 2.0;
          c = mix(c, ink, step(0.66, h) * step(start, r) * step(thin, (r - start) * 0.75));
          c = mix(c, paper, step(h, 0.1) * step(start * 0.8, r) * step(thin, 0.4 * r));
        } else if (shot < 2.5) {
          // Ink wash and spatter on paper
          float wash = fbm(p * 1.5 + vec2(time * 0.02, 0.0)) - r * 0.12;
          c = mix(c, accent, step(length(p - vec2(0.18, 0.12)), 0.62));
          c = mix(c, ink, step(0.79, fbm(p * 7.0 + 4.0) * 0.55 + wash * 0.62));
        } else {
          // Moon, stars, and screentone rising from the street
          float m = length(p - vec2(0.1, 0.5));
          c = mix(c, paper, step(0.9972, hash(floor(gl_FragCoord.xy / 3.0))) );
          c = mix(c, paper, step(m, 0.52));
          vec2 g = gl_FragCoord.xy / 9.0; g = mat2(0.7, -0.7, 0.7, 0.7) * g;
          float dot_ = length(fract(g) - 0.5);
          c = mix(c, ink, step(dot_, 0.62 * smoothstep(0.62, -0.1, vUv.y)) * step(0.52, m));
        }
        outColor = vec4(c, 0.5);
        outShape = vec4(0.5, 0.5, 1.0, 900.0);
      }`,
  });

const inkPass = (target: THREE.WebGLRenderTarget) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      tColor: { value: target.textures[0] },
      tShape: { value: target.textures[1] },
      size: { value: new THREE.Vector2() },
      px: { value: 1 },
      wipe: { value: 0 },
      wipeColor: { value: new THREE.Color() },
      black: { value: 0 },
    },
    vertexShader: fullscreen,
    fragmentShader: /* glsl */ `
      out vec4 outColor;
      uniform sampler2D tColor, tShape;
      uniform vec2 size;
      uniform vec3 ink, sky, paper, accent, wipeColor;
      uniform float time, px, wipe, black;
      in vec2 vUv;
      ${noise}
      float stroke(vec2 p, float angle, float gap, float seed) {
        float s = sin(angle), c = cos(angle);
        p = mat2(c, s, -s, c) * p;
        p.y += (noise(p * vec2(0.012, 0.05) + seed) - 0.5) * gap * 1.5;
        float weight = 0.55 + 0.9 * noise(vec2(p.x * 0.02, floor(p.y / gap)) + seed);
        return abs(fract(p.y / gap) - 0.5) * 2.0 / weight;
      }
      void main() {
        float boil = floor(time * 7.0);                      // lines redraw like animation on twos
        vec2 p = gl_FragCoord.xy / px;
        vec2 wobble = (vec2(noise(p * 0.045 + boil), noise(p * 0.045 + 40.0 + boil)) - 0.5) * 2.2;
        vec2 uv = vUv + wobble * px / size;
        vec4 c = texture(tColor, vUv);
        vec2 e = px * 1.15 / size;
        vec4 s0 = texture(tShape, uv);
        vec4 s1 = texture(tShape, uv + vec2(e.x, 0.0)), s2 = texture(tShape, uv - vec2(e.x, 0.0));
        vec4 s3 = texture(tShape, uv + vec2(0.0, e.y)), s4 = texture(tShape, uv - vec2(0.0, e.y));
        float near = min(s0.w, min(min(s1.w, s2.w), min(s3.w, s4.w)));
        float dz = (abs(s1.w + s2.w - 2.0 * s0.w) + abs(s3.w + s4.w - 2.0 * s0.w)) / near;
        float dn = length(s1.xyz - s2.xyz) + length(s3.xyz - s4.xyz);
        float haze = 1.0 - smoothstep(35.0, 85.0, near);
        float edge = max(smoothstep(0.05, 0.12, dz), smoothstep(0.45, 0.8, dn) * step(s0.w, 800.0)) * haze;

        vec3 col = c.rgb;
        float h = (c.a - 0.5) * 2.0;
        float dark = max(0.0, -h), light = max(0.0, h) * 2.0;
        float s = stroke(p, 0.75, 5.0, boil * 3.0);
        float x = stroke(p, -0.6, 5.5, boil * 5.0);
        col = mix(col, ink, smoothstep(0.12, 0.0, s - dark * 1.05) * step(0.04, dark));
        col = mix(col, ink, smoothstep(0.12, 0.0, x - (dark - 0.55) * 1.6) * step(0.55, dark));
        col = mix(col, mix(sky, paper, 0.25), smoothstep(0.12, 0.0, s - light * 0.62) * step(0.04, light));
        col = mix(col, ink, edge);
        col *= 0.965 + 0.07 * hash(p + boil);                // print grain

        // Slanted wipe: three blades, staggered
        float d = vUv.x + (vUv.y - 0.5) * 0.36;
        float lane = floor(vUv.y * 3.0) * 0.09;
        float lead = wipe * 3.2 - 0.25 - lane, tail = wipe * 3.2 - 1.75 - lane;
        if (wipe > 0.0 && d < lead && d > tail) col = d > lead - 0.05 ? wipeColor : ink;

        outColor = vec4(mix(col, ink, black), 1.0);
      }`,
  });

/** A slab of a sword, tip down, about 9 units tall. */
function swordGeometry() {
  const s = new THREE.Shape();
  ([[-0.02, 0], [0.78, 1.5], [0.8, 3.1], [0.7, 3.2], [0.8, 3.36], [0.8, 5.2], [0.74, 5.25], [0.8, 5.42], [0.8, 6.5], [1.35, 6.55], [1.35, 6.9], [0.17, 6.95],
    [0.15, 8.7], [0.3, 8.8], [0.3, 9.15], [-0.3, 9.15], [-0.3, 8.8], [-0.15, 8.7], [-0.17, 6.95], [-1.35, 6.9], [-1.35, 6.55], [-0.8, 6.5], [-0.8, 4.3], [-0.66, 4.2], [-0.8, 4.02], [-0.8, 1.2]] as [number, number][]
  ).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 1 });
  g.translate(0, 0, -0.06);
  return g;
}

/** Bent, tapering horn or tail. */
function hornGeometry(points: Vec3[], radius: number, segments = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, segments, 1, 7);
  const pos = g.attributes.position;
  const at = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 8) / segments;
    curve.getPointAt(t, at);
    v.fromBufferAttribute(pos, i).sub(at).multiplyScalar(radius * (1 - t) + 0.004).add(at);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, pos: Vec3 = [0, 0, 0], rot: Vec3 = [0, 0, 0], scale: number | Vec3 = 1) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(...pos);
  o.rotation.set(...rot);
  if (typeof scale === "number") o.scale.setScalar(scale);
  else o.scale.set(...scale);
  o.frustumCulled = false;
  return o;
};

const scatter = (g: THREE.BufferGeometry, m: THREE.Material, count: number, set: (o: THREE.Object3D, i: number) => void) => {
  const mesh = new THREE.InstancedMesh(g, m, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    set(o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.frustumCulled = false;
  return mesh;
};

type Shot = {
  group: THREE.Group;
  fog: [number, number];
  sun: Vec3;
  /** Camera position and target for local progress u, 0 to 1. */
  camera: (u: number, tall: boolean) => [Vec3, Vec3];
  tick?: (time: number, u: number) => void;
};

const hill = (x: number, z: number) =>
  sin(x * 0.35 + 1) * 0.35 + sin(z * 0.42 + x * 0.2) * 0.35 + 0.9 * Math.exp(-((x + 0.4) ** 2 + (z - 1) ** 2) / 9);

function wasteland(name: THREE.Texture, tall: boolean): Shot {
  const group = new THREE.Group();
  const r = random(11);
  const ink = material("ink");

  const ground = new THREE.PlaneGeometry(120, 90, 120, 90).rotateX(-PI / 2).translate(0, 0, -25);
  const pos = ground.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hill(pos.getX(i), pos.getZ(i)) + (r() - 0.5) * 0.22);
  group.add(mesh(ground, ink));

  const sword = swordGeometry();
  group.add(mesh(sword, ink, tall ? [2.6, -0.8, -1.5] : [2.5, -0.9, -1.5], [0.05, -0.3, -0.1], tall ? 0.8 : 0.95));
  group.add(
    scatter(sword, ink, 130, (o) => {
      const z = 6 - r() * 60;
      let x = (r() - 0.5) * (22 - z * 1.3);
      if (z > -6 && abs(x) < 4.5) x += x < 0 ? -5 : 6;
      o.position.set(x, hill(x, z) - 0.35, z);
      o.rotation.set((r() - 0.5) * 0.5, r() * PI, (r() - 0.5) * 0.8);
      o.scale.setScalar(0.16 + r() * r() * 0.3);
    }),
  );

  // The swordsman, seen from behind
  const man = new THREE.Group();
  const cloak = new THREE.CylinderGeometry(0.2, 0.62, 1.55, 26, 14, true);
  const cp = cloak.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const y = cp.getY(i);
    const low = clamp(0.5 - y / 1.55);
    const a = Math.atan2(cp.getZ(i), cp.getX(i));
    const fold = 1 + 0.13 * low * sin(a * 8);
    cp.setXYZ(i, cp.getX(i) * fold, low > 0.93 ? y + 0.34 * abs(sin(a * 6.5)) * (0.4 + 0.6 * abs(sin(a * 2.3))) : y, cp.getZ(i) * fold * 0.75);
  }
  man.add(mesh(cloak, material("ink", "cloth"), [0, 0.95, 0]));
  man.add(mesh(new THREE.SphereGeometry(0.3, 10, 6), ink, [0, 1.62, 0], [0, 0, 0], [1.05, 0.55, 0.7]));
  man.add(mesh(new THREE.IcosahedronGeometry(0.155, 1), ink, [0, 1.95, 0]));
  const spike = new THREE.ConeGeometry(0.075, 0.3, 4).translate(0, 0.13, 0);
  man.add(
    scatter(spike, ink, 26, (o, i) => {
      const a = i * 2.4;
      const up = 0.25 + (i / 26) * 0.8;
      o.position.set(cos(a) * 0.1, 1.98 + up * 0.05, sin(a) * 0.1);
      o.rotation.set(sin(a) * (1.7 - up * 1.4), 0, -cos(a) * (1.7 - up * 1.4) - 0.3);
      o.scale.setScalar(0.7 + r() * 0.6);
    }),
  );
  man.add(mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.7, 7), ink, [-0.14, 0.3, 0]), mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.7, 7), ink, [0.14, 0.3, 0.05]));
  man.add(mesh(sword, ink, [0.52, 0.12, 0.34], [0.05, 0.1, 0.42], 0.27));
  const scarf = new THREE.PlaneGeometry(1.9, 0.17, 26, 1);
  // The cloth shader moves whatever has a low uv.y, so run it along the scarf.
  const su = scarf.attributes.uv;
  const sp = scarf.attributes.position;
  for (let i = 0; i < su.count; i++) {
    const t = su.getX(i);
    sp.setXYZ(i, t * 1.5, sp.getY(i) * (1 - t * 0.6) + sin(t * 7) * 0.12 + t * 0.25, sin(t * 5) * 0.1);
    su.setXY(i, 0, 1 - t);
  }
  man.add(mesh(scarf, material("glow", "cloth"), [0.05, 1.74, 0.1]));
  const mx = tall ? -0.75 : -3.5;
  man.position.set(mx, hill(mx, 1) - 0.05, 1);
  man.scale.setScalar(1.15);
  group.add(man);

  const title = mesh(new THREE.PlaneGeometry(1, 1), material("glow", undefined, name), [0, tall ? 8.6 : 6.6, -9]);
  title.name = "title";
  group.add(title);

  return {
    group,
    fog: [9, 60],
    sun: [-0.5, 0.6, -0.55],
    camera: (u) => [
      [mix(0.3, mx + 0.5, ease(u)), mix(2.3, 2.6, u), mix(12.5, 6, ease(u))],
      [mix(0.3, mx + 1.1, ease(u)), mix(4.3, 3.4, u), 0],
    ],
  };
}

function ship() {
  const g = new THREE.Group();
  const paper = material("paper");
  const accent = material("accent");
  const ink = material("ink");
  // Nose points to +z
  const hull = new THREE.LatheGeometry(
    ([[0.01, 5.2], [0.12, 4.6], [0.3, 3.4], [0.52, 1.8], [0.66, 0], [0.62, -1.6], [0.42, -2.6], [0.3, -2.8]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)),
    12,
  ).rotateX(PI / 2);
  g.add(mesh(hull, paper, [0, 0, 0], [0, 0, PI / 12], [1, 0.72, 1]));
  g.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), ink, [0, 0.33, 1.1], [0.1, 0, 0], [0.8, 0.75, 2.4]));

  const flat = (points: [number, number][], depth: number) => {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 }).rotateX(PI / 2);
  };
  const wing = flat([[0.4, 1.0], [1.5, 0.2], [3.7, 1.7], [3.95, 1.6], [3.2, -1.1], [1.6, -1.9], [0.4, -1.7]], 0.07);
  const stripe = flat([[1.9, 0.44], [2.5, 0.83], [2.1, -1.66], [1.6, -1.86]], 0.11);
  const canard = flat([[0.2, 3.3], [1.15, 2.5], [1.15, 2.2], [0.3, 2.5]], 0.03);
  const fin = flat([[0, 0], [1.5, -1.5], [1.6, -2.2], [0, -1.9]], 0.05);
  const pod = new THREE.CylinderGeometry(0.2, 0.3, 2.6, 9).rotateX(PI / 2);
  const flame = new THREE.ConeGeometry(0.24, 9, 8).rotateX(-PI / 2).translate(0, 0, -5.6);
  for (const side of [1, -1]) {
    const half = new THREE.Group();
    half.add(mesh(wing, accent, [0, -0.02, 0], [0, 0, 0.08]));
    half.add(mesh(stripe, paper, [0, 0.01, 0], [0, 0, 0.08]));
    half.add(mesh(canard, accent, [0, 0.05, 0]));
    half.add(mesh(fin, accent, [0.35, 0.3, -0.6], [0, 0, 1.15], 0.85));
    half.add(mesh(pod, ink, [1.35, 0.06, -1.3]));
    half.add(mesh(flame, material("glow"), [1.35, 0.06, -1.4]));
    half.scale.x = side;
    g.add(half);
  }
  g.add(mesh(flame, material("glow"), [0, 0, -1.4], [0, 0, 0], [1.4, 1.4, 1.3]));
  return g;
}

function space(): Shot {
  const group = new THREE.Group();
  const r = random(5);
  const craft = ship();
  group.add(craft);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Same corner, same offset, so the rock stays closed.
    const k = 1 + 0.34 * sin(p.getX(i) * 9.1 + p.getY(i) * 7.7 + p.getZ(i) * 5.3);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  const rocks = [0, 1].map((n) =>
    scatter(rock, material("ink"), 36, (o) => {
      const a = r() * PI * 2;
      const d = 7 + r() * 16;
      o.position.set(cos(a) * d, sin(a) * d * 0.7, -r() * 70 - n * 70);
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      o.scale.setScalar(0.35 + r() * r() * 2.6);
    }),
  );
  group.add(...rocks);
  return {
    group,
    fog: [18, 75],
    sun: [0.35, 0.8, 0.45],
    camera: (u, tall) => {
      const a = mix(0.95, 0.2, ease(u));
      const d = mix(13.5, 9.5, ease(u)) * (tall ? 1.35 : 1);
      return [[sin(a) * d, mix(-1.2, 3.4, u), cos(a) * d], [0, 0, 0.4]];
    },
    tick: (t, u) => {
      craft.rotation.set(sin(t * 0.9) * 0.05 - 0.05, 0, sin(t * 0.7) * 0.13 + mix(0.55, -0.3, u));
      craft.position.y = sin(t * 1.3) * 0.12;
      // Rocks stream past the ship, tail-ward, and loop.
      const run = t * 16 + u * 40;
      rocks.forEach((m, i) => (m.position.z = 150 - ((run + i * 70) % 140)));
    },
  };
}

function dragon(): Shot {
  const group = new THREE.Group();
  const ink = material("ink");
  const accent = material("accent");
  const body = new THREE.PlaneGeometry(1, 1, 700, 18);
  group.add(mesh(body, material("ink", "dragon")));

  const head = new THREE.Group(); // looks down +z
  const box = (a: number, b: number, h: number, l: number) => {
    const g = new THREE.CylinderGeometry(a, b, l, 6).rotateX(PI / 2).rotateZ(PI / 6);
    g.scale(1, h, 1);
    return g;
  };
  head.add(mesh(box(0.8, 0.95, 0.85, 1.3), ink, [0, 0.1, 0]));
  head.add(mesh(box(0.34, 0.72, 0.62, 1.9), ink, [0, 0.12, 1.5], [0.05, 0, 0]));
  head.add(mesh(box(0.2, 0.36, 0.7, 0.3), ink, [0, 0.27, 2.45], [-0.3, 0, 0]));
  const jaw = mesh(box(0.22, 0.6, 0.35, 2.3), ink, [0, -0.62, 1.05], [0.42, 0, 0]);
  head.add(jaw);
  head.add(mesh(box(0.1, 0.45, 0.2, 2), accent, [0, -0.32, 1.05], [0.25, 0, 0]));
  const tooth = new THREE.ConeGeometry(0.07, 0.42, 4).rotateX(PI).translate(0, -0.2, 0);
  const horn = hornGeometry([[0.4, 0.6, -0.2], [0.8, 1.4, -0.9], [0.9, 1.8, -2.3], [1.5, 2.9, -3.5]], 0.24, 22);
  const small = hornGeometry([[0.7, 0.3, -0.2], [1.3, 0.6, -0.8], [1.6, 0.5, -1.8]], 0.17);
  const chin = hornGeometry([[0.6, -0.3, -0.1], [1.2, -0.6, -0.8], [1.3, -1.1, -1.7]], 0.16);
  const whisker = hornGeometry([[0.25, 0.15, 2.3], [1.4, 0.5, 2.7], [2.3, -0.5, 1.6], [3.3, 0.3, 0.3], [4.4, -0.5, -1.2]], 0.07, 36);
  for (const side of [1, -1]) {
    const half = new THREE.Group();
    half.add(mesh(horn, ink), mesh(small, ink), mesh(chin, ink), mesh(whisker, accent));
    half.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), material("glow"), [0.55, 0.42, 0.85], [0, 0.3, -0.35], [0.7, 0.6, 1.5]));
    half.add(mesh(hornGeometry([[0.3, 0.55, 1.1], [0.65, 0.75, 0.6], [0.85, 0.95, -0.2]], 0.16), ink));
    for (let i = 0; i < 6; i++) half.add(mesh(tooth, material("paper"), [mix(0.5, 0.24, i / 5), -0.12, 0.9 + i * 0.29], [0, 0, 0], i === 4 ? 1.5 : 0.95));
    half.scale.x = side;
    head.add(half);
  }
  const mane = new THREE.ConeGeometry(0.16, 1.9, 4).translate(0, 0.9, 0);
  const r = random(23);
  head.add(
    scatter(mane, ink, 34, (o, i) => {
      const a = (i / 34) * PI * 2;
      o.position.set(cos(a) * 0.62, sin(a) * 0.62, -0.5 - r() * 0.7);
      o.rotation.set(-1.15 - r() * 0.3, 0, 0);
      o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - PI / 2));
      o.scale.setScalar(0.6 + r() * 0.8);
    }),
  );
  head.scale.setScalar(1.12);
  group.add(head);
  const ahead = new THREE.Vector3();
  return {
    group,
    fog: [16, 46],
    sun: [0.3, 0.8, 0.55],
    camera: (u, tall) => {
      const k = tall ? 1.3 : 1;
      return [
        [mix(9.5, 2.4, ease(u)) * k, mix(2.8, -1.1, u), mix(13, 13.5, u) * k],
        [0, mix(0.4, 0.3, u), mix(-1, 3, u)],
      ];
    },
    tick: (t) => {
      const [x, y, z] = dragonAt(0.012, t);
      const [bx, by, bz] = dragonAt(0.07, t);
      head.position.set(x, y, z);
      head.lookAt(group.localToWorld(ahead.set(x + (x - bx) * 0.5, y + (y - by) * 0.5, z + (z - bz))));
      jaw.rotation.x = 0.42 + sin(t * 1.1) * 0.08;
    },
  };
}

function city(): Shot {
  const group = new THREE.Group();
  const paper = material("paper");
  const ink = material("ink");
  const box = new THREE.BoxGeometry(1, 1, 1);
  const r = random(41);
  const towers: { p: Vec3; s: Vec3; dark: boolean }[] = [];
  for (let row = 0; row < 17; row++) {
    for (const side of [-1, 1]) {
      const z = 6 - row * 7.5;
      let x = side * (8 + r() * 2.4);
      for (let n = 0; n < 3; n++) {
        const w = 3 + r() * 3.5;
        const h = 9 + r() * 15 + n * 9 + row * 0.7;
        const dark = r() > 0.55;
        x += (side * w) / 2;
        towers.push({ p: [x, h / 2 - 12, z], s: [w, h, 3.5 + r() * 2.5], dark });
        // Stepped tops and hanging blocks give each tower a silhouette.
        towers.push({ p: [x + (r() - 0.5) * w * 0.4, h - 12 + 1.2, z], s: [w * 0.5, 2.6, 2.4], dark });
        towers.push({ p: [x - side * w * 0.5, h * (0.45 + r() * 0.4) - 12, z + 0.6], s: [1.7, 1.4 + r() * 2.6, 2.2], dark: !dark });
        towers.push({ p: [x, h + 2.5 - 12, z], s: [0.12, 6, 0.12], dark: true });
        x += (side * w) / 2 + 0.6;
      }
    }
    if (row % 3 === 1) {
      const y = row % 2 ? 11 + r() * 5 : -6 - r() * 2; // above or below the camera, never in front of it
      towers.push({ p: [0, y, 6 - row * 7.5], s: [21, 0.8, 2], dark: row % 2 === 0 }, { p: [0, y + 0.8, 6 - row * 7.5 + 0.9], s: [21, 0.12, 0.08], dark: true });
    }
  }
  for (const dark of [false, true]) {
    const list = towers.filter((t) => t.dark === dark);
    group.add(scatter(box, dark ? ink : paper, list.length, (o, i) => { o.position.set(...list[i].p); o.scale.set(...list[i].s); }));
  }
  // Lit windows, in broken columns on the faces that look down the street
  const lit = towers.filter((t) => t.s[1] > 9);
  group.add(
    scatter(box, material("glow"), 1800, (o) => {
      const t = lit[Math.floor(r() * lit.length)];
      const side = Math.sign(t.p[0]);
      const front = r() > 0.5;
      const y = t.p[1] - t.s[1] / 2 + Math.floor(r() * t.s[1] / 0.7) * 0.7;
      if (front) o.position.set(t.p[0] + (Math.floor(r() * 6) / 6 - 0.42) * t.s[0], y, t.p[2] + t.s[2] / 2 + 0.02);
      else o.position.set(t.p[0] - side * (t.s[0] / 2 + 0.02), y, t.p[2] + (Math.floor(r() * 6) / 6 - 0.42) * t.s[2]);
      o.scale.set(front ? 0.26 : 0.03, 0.34, front ? 0.03 : 0.26);
    }),
  );
  const craft = ship();
  craft.scale.setScalar(0.48);
  group.add(craft);
  return {
    group,
    fog: [14, 100],
    sun: [0.55, 0.75, 0.6],
    camera: (u) => [
      [mix(2.4, -0.6, u), mix(7.5, 0.5, ease(u)), mix(16, -34, ease(u))],
      [mix(0, 0.4, u), mix(1.5, 4.5, ease(u)), mix(-22, -80, ease(u))],
    ],
    tick: (t, u) => {
      craft.position.set(1.6 + sin(t * 0.6) * 1.3, mix(4.4, 2.4, ease(u)) + sin(t * 0.8) * 0.4, mix(-2, -52, ease(u)));
      craft.rotation.set(-0.08, PI + sin(t * 0.6) * 0.12, cos(t * 0.6) * 0.45);
    },
  };
}

async function nameTexture(tall: boolean) {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
  // The gap is where the great sword stands.
  const lines = tall ? ["EDWARD", "LEE"] : ["EDWARD    LEE"];
  await document.fonts.load(`100px ${family}`, "EDWARD LEE");
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const size = tall ? 420 : 330;
  g.font = `${size}px ${family}`;
  c.width = max(...lines.map((l) => g.measureText(l).width)) + 20;
  c.height = size * 0.98 * lines.length;
  g.fillRect(0, 0, c.width, c.height);
  g.font = `${size}px ${family}`;
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, 10, size * 0.98 * (i + 0.5)));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export async function createHeroScene(canvas: HTMLCanvasElement, getProgress: () => number) {
  const tall = canvas.clientWidth < canvas.clientHeight;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const target = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: 4, type: THREE.HalfFloatType });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

  const title = await nameTexture(tall);
  const shots = [wasteland(title, tall), space(), dragon(), city()];
  shots.forEach((s) => scene.add(s.group));
  const titleMesh = scene.getObjectByName("title")!;

  const quad = new THREE.PlaneGeometry(2, 2);
  const skyMat = skyMaterial();
  const sky = mesh(quad, skyMat);
  sky.renderOrder = -1;
  scene.add(sky);
  const ink = inkPass(target);
  const post = new THREE.Scene();
  post.add(mesh(quad, ink));

  let scale = min(window.devicePixelRatio, tall ? 1.75 : 1.5);
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(scale);
    renderer.setSize(w, h, false);
    target.setSize(Math.round(w * scale), Math.round(h * scale));
    ink.uniforms.size.value.set(w * scale, h * scale);
    ink.uniforms.px.value = scale;
    camera.aspect = w / h;
    camera.fov = w < h ? 56 : 42;
    skyMat.uniforms.aspect.value = w / h;
    camera.updateProjectionMatrix();
    // Fit the name to the frame at its distance from the opening camera
    const img = title.image as HTMLCanvasElement;
    const seen = 2 * Math.tan((camera.fov * PI) / 360) * 21.5 * camera.aspect;
    const width = seen * (0.9);
    titleMesh.scale.set(width, (width * img.height) / img.width, 1);
  };

  const pointer = { x: 0, y: 0 };
  const eased = { p: getProgress(), x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  const edges = [0, ...cuts, 1];
  let last = performance.now();
  let slow = 0;
  const frame = (now: number) => {
    const raw = (now - last) / 1000;
    const dt = min(0.05, raw);
    last = now;
    // If this machine can't hold 25 fps, draw fewer pixels. Browsers cap at 30 on low battery, so 30 is not "slow".
    slow = raw < 0.5 ? mix(slow, raw > 0.04 ? 1 : 0, 0.03) : slow;
    if (slow > 0.6 && scale > 0.8) {
      scale *= 0.8;
      slow = 0;
      resize();
    }
    shared.time.value += dt;
    eased.p += (getProgress() - eased.p) * (1 - Math.exp(-dt * 8));
    eased.x += (pointer.x - eased.x) * (1 - Math.exp(-dt * 3));
    eased.y += (pointer.y - eased.y) * (1 - Math.exp(-dt * 3));
    const p = clamp(eased.p);

    const n = cuts.filter((c) => p >= c).length;
    const u = clamp((p - edges[n]) / (edges[n + 1] - edges[n]));
    const shot = shots[n];
    shots.forEach((s, i) => (s.group.visible = i === n));
    shared.sky.value.copy(palettes[n].sky);
    shared.paper.value.copy(palettes[n].paper);
    shared.accent.value.copy(palettes[n].accent);
    [shared.fogNear.value, shared.fogFar.value] = shot.fog;
    shared.sun.value.set(...shot.sun);
    shot.tick?.(shared.time.value, u);

    const isTall = camera.aspect < 1;
    const [from, to] = shot.camera(u, isTall);
    const reach = hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]) * 0.05;
    camera.position.set(from[0] + eased.x * reach, from[1] - eased.y * reach * 0.6, from[2]);
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
    // Slide the picture aside to leave room for the caption.
    const sx = n > 0 && !isTall ? 0.34 : 0;
    const sy = n > 0 && isTall ? 0.3 : 0;
    camera.projectionMatrix.elements[8] = -sx;
    camera.projectionMatrix.elements[9] = -sy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    skyMat.uniforms.shot.value = n;
    skyMat.uniforms.local.value = u;
    skyMat.uniforms.center.value.set(sx + eased.x * -0.02, n === 0 ? 0.3 + u * 0.06 : sy + eased.y * 0.02);

    const cut = cuts.findIndex((c) => abs(p - c) < 0.03);
    ink.uniforms.wipe.value = cut < 0 ? 0 : (p - cuts[cut] + 0.03) / 0.06;
    if (cut >= 0) ink.uniforms.wipeColor.value.copy(palettes[cut + 1].sky);
    ink.uniforms.black.value = ease(clamp((p - 0.95) / 0.045));

    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post, camera);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  frame(performance.now());
  const visible = new IntersectionObserver(([e]) => {
    last = performance.now();
    renderer.setAnimationLoop(e.isIntersecting ? frame : null);
  });
  visible.observe(canvas);
  window.addEventListener("pointermove", onPointer, { passive: true });

  return () => {
    window.removeEventListener("pointermove", onPointer);
    observer.disconnect();
    visible.disconnect();
    renderer.setAnimationLoop(null);
    for (const root of [scene, post])
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    title.dispose();
    target.dispose();
    renderer.dispose();
  };
}
