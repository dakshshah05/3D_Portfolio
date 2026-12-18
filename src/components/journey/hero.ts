import * as THREE from "three";
import { liveThread } from "./silk";

/**
 * Tantu (Sanskrit: thread), the portfolio's own guide: a hooded courier in a
 * marigold jacket with a lit visor, and a thread spool on each
 * wrist. The body is sculpted as a distance field, turned into one smooth mesh,
 * then bound to a small skeleton.
 */

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------- sculpt (metres, arms out, facing +z) ---------- */

const cone = (px: number, py: number, pz: number, a: number[], b: number[], ra: number, rb: number) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const x = px - a[0], y = py - a[1], z = pz - a[2];
  const h = Math.min(Math.max((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0), 1);
  return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (ra + (rb - ra) * h);
};
const egg = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const k = Math.hypot(x / rx, y / ry, z / rz);
  const g = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return g < 1e-6 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g;
};
const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

const body = (sx: number, y: number, z: number) => {
  const x = Math.abs(sx); // the body is symmetric
  // torso
  let d = egg(x, y - 1.31, z, 0.185, 0.2, 0.118);
  d = blend(d, egg(x - 0.075, y - 1.36, z - 0.06, 0.1, 0.085, 0.065), 0.05);
  d = blend(d, egg(x, y - 1.1, z, 0.132, 0.17, 0.095), 0.1);
  d = blend(d, egg(x, y - 0.965, z, 0.155, 0.115, 0.112), 0.07);
  d = blend(d, cone(x, y, z, [0.03, 1.5, -0.02], [0.17, 1.455, -0.01], 0.058, 0.06), 0.06);
  d = blend(d, cone(x, y, z, [0, 1.46, -0.01], [0, 1.6, 0.005], 0.06, 0.052), 0.05);
  // jacket hem, a thin flared skirt over the hips
  const hemR = Math.hypot(x / 1.2, z / 0.94) - lerp(0.142, 0.125, clamp((y - 0.87) / 0.16, 0, 1));
  d = blend(d, Math.max(Math.abs(hemR) - 0.011, Math.abs(y - 0.945) - 0.085), 0.025);
  // arm: shoulder, upper arm, forearm, wrap
  let arm = egg(x - 0.2, y - 1.45, z, 0.078, 0.075, 0.074);
  arm = blend(arm, cone(x, y, z, [0.2, 1.45, 0], [0.45, 1.45, 0], 0.062, 0.045), 0.03);
  arm = blend(arm, egg(x - 0.31, y - 1.468, z + 0.004, 0.085, 0.046, 0.045), 0.03);
  arm = blend(arm, cone(x, y, z, [0.45, 1.45, 0], [0.53, 1.45, 0], 0.044, 0.048), 0.02);
  arm = blend(arm, cone(x, y, z, [0.53, 1.45, 0], [0.69, 1.45, 0], 0.048, 0.033), 0.02);
  arm = blend(arm, Math.max(Math.abs(x - 0.452) - 0.012, Math.hypot(y - 1.45, z) - 0.06), 0.012);
  // hand with relaxed fingers
  arm = blend(arm, egg(x - 0.75, y - 1.45, z, 0.056, 0.022, 0.042), 0.02);
  for (let f = 0; f < 4; f++) {
    const fz = -0.031 + f * 0.0205;
    const long = f === 0 || f === 3 ? 0.048 : 0.062;
    const finger = Math.min(
      cone(x, y, z, [0.785, 1.45, fz], [0.785 + long * 0.6, 1.443, fz], 0.0115, 0.0105),
      cone(x, y, z, [0.785 + long * 0.6, 1.443, fz], [0.785 + long, 1.42, fz], 0.0105, 0.009),
    );
    arm = blend(arm, finger, 0.008);
  }
  arm = blend(arm, cone(x, y, z, [0.73, 1.445, 0.035], [0.785, 1.43, 0.066], 0.014, 0.0105), 0.015);
  d = blend(d, arm, 0.055);
  // leg
  let leg = cone(x, y, z, [0.093, 0.93, 0], [0.105, 0.52, 0.008], 0.095, 0.058);
  leg = blend(leg, egg(x - 0.105, y - 0.72, z - 0.026, 0.066, 0.17, 0.062), 0.04);
  leg = blend(leg, egg(x - 0.105, y - 0.505, z - 0.018, 0.054, 0.06, 0.054), 0.03);
  leg = blend(leg, cone(x, y, z, [0.105, 0.5, 0.005], [0.108, 0.1, -0.012], 0.05, 0.04), 0.03);
  leg = blend(leg, egg(x - 0.108, y - 0.36, z + 0.03, 0.053, 0.125, 0.05), 0.04);
  leg = blend(leg, Math.max(Math.abs(y - 0.335) - 0.013, Math.hypot(x - 0.107, z + 0.004) - 0.07), 0.014);
  // boot
  leg = blend(leg, cone(x, y, z, [0.108, 0.055, -0.03], [0.116, 0.042, 0.14], 0.048, 0.04), 0.045);
  leg = Math.max(leg, 0.004 - y);
  d = blend(d, leg, 0.035);
  // head inside a deep hood with a soft point at the back
  const face = egg(x, y - 1.675, z - 0.018, 0.08, 0.112, 0.096);
  let hood = egg(x, y - 1.685, z + 0.012, 0.122, 0.15, 0.135);
  hood = blend(hood, cone(x, y, z, [0, 1.75, -0.06], [0, 1.765, -0.17], 0.075, 0.018), 0.09);
  hood = blend(hood, egg(x, y - 1.535, z + 0.01, 0.125, 0.05, 0.11), 0.06);
  hood = -blend(-hood, egg(x, y - 1.668, z - 0.125, 0.084, 0.118, 0.112), 0.02);
  return Math.min(blend(d, hood, 0.025), face);
};

/** Naive surface nets over the sculpt, skipping blocks that cannot touch the surface. */
const sculpt = (cell: number) => {
  const lo = [-0.9, -0.03, -0.26];
  const [nx, ny, nz] = [1.8, 1.93, 0.52].map((s) => Math.ceil(s / cell));
  const field = new Float32Array(nx * ny * nz).fill(1);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const B = 5;
  const half = (B / 2) * cell;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const mid = body(lo[0] + i * cell + half, lo[1] + j * cell + half, lo[2] + k * cell + half);
    const empty = Math.abs(mid) > half * 3.2;
    for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
      field[id(a, b, c)] = empty ? mid : body(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const index: number[] = [];
  const steps = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = id(i, j, k);
    let inside = 0;
    for (let c = 0; c < 8; c++) if (field[o + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? steps[2] : 0)] < 0) inside++;
    if (inside === 0 || inside === 8) continue;
    const sum = [0, 0, 0];
    let n = 0;
    for (let c = 0; c < 8; c++) for (let axis = 0; axis < 3; axis++) {
      if (c & (1 << axis)) continue;
      const at = [c & 1, (c >> 1) & 1, (c >> 2) & 1];
      const p = o + at[0] + at[1] * nx + at[2] * steps[2];
      const f0 = field[p];
      const f1 = field[p + steps[axis]];
      if (f0 < 0 === f1 < 0) continue;
      at[axis] += f0 / (f0 - f1);
      sum[0] += at[0]; sum[1] += at[1]; sum[2] += at[2];
      n++;
    }
    vert[o] = pos.length / 3;
    pos.push(lo[0] + (i + sum[0] / n) * cell, lo[1] + (j + sum[1] / n) * cell, lo[2] + (k + sum[2] / n) * cell);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const f0 = field[o] < 0;
      if (f0 === field[o + steps[axis]] < 0) continue;
      const u = steps[(axis + 1) % 3];
      const v = steps[(axis + 2) % 3];
      const q = [vert[o], vert[o - u], vert[o - u - v], vert[o - v]];
      if (q.some((n) => n < 0)) continue;
      if (f0) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, index };
};

/* ---------- skeleton ---------- */

export type Bone = { parent: number; at: number[]; to: number[]; r: number };
const side = (s: number): Bone[] => [
  { parent: 1, at: [0.19 * s, 1.45, 0], to: [0.45 * s, 1.45, 0], r: 0.05 },
  { parent: 0, at: [0.45 * s, 1.45, 0], to: [0.84 * s, 1.45, 0], r: 0.04 },
  { parent: 0, at: [0.095 * s, 0.93, 0], to: [0.105 * s, 0.5, 0.005], r: 0.07 },
  { parent: 0, at: [0.105 * s, 0.5, 0.005], to: [0.108 * s, 0.05, 0.02], r: 0.045 },
];
const BONES: Bone[] = [
  { parent: -1, at: [0, 1, 0], to: [0, 1.06, 0], r: 0.13 },
  { parent: 0, at: [0, 1.12, 0], to: [0, 1.46, 0], r: 0.13 },
  { parent: 1, at: [0, 1.54, 0], to: [0, 1.75, 0], r: 0.11 },
  ...side(1),
  ...side(-1),
];
// left: 3 upper arm, 4 forearm, 5 thigh, 6 shin; right: 7..10
BONES[4].parent = 3; BONES[6].parent = 5;
BONES[8].parent = 7; BONES[10].parent = 9;
const restOf = (spec: Bone[]) => spec.map((b) => V(b.to[0] - b.at[0], b.to[1] - b.at[1], b.to[2] - b.at[2]).normalize());

const LOOK = `
  varying vec3 vRest;
  float tBand(float v, float a, float b) { float w = 0.0022; return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
  vec4 tantu(vec3 p, out float visor) {
    float ax = abs(p.x);
    vec3 plum = vec3(0.01, 0.01, 0.014), marigold = vec3(0.56, 0.018, 0.026), ivory = vec3(0.74, 0.5, 0.12), ink = vec3(0.006, 0.005, 0.008);
    vec3 c = marigold; float rough = 0.62; visor = 0.0;
    if (p.y > 1.36 && ax > 0.22) { // arm
      if (ax > 0.464) { c = ivory; rough = 0.42; c *= 0.62 + 0.38 * smoothstep(0.0, 0.25, abs(fract((ax + p.y * 0.35 + p.z * 0.25) * 44.0) - 0.5) * 2.0); }
      if (ax > 0.69) { c = plum; rough = 0.5; }
      c = mix(c, ink, tBand(ax, 0.438, 0.466));
    } else if (p.y < 0.87) { // legs
      c = plum; rough = 0.7;
      c = mix(c, marigold * 0.8, tBand(abs(p.z + 0.004), 0.0, 0.006) * step(0.12, ax) * step(0.35, p.y));
      if (p.y < 0.335) { c = ivory; rough = 0.42; c *= 0.62 + 0.38 * smoothstep(0.0, 0.25, abs(fract((p.y + p.x * 0.3) * 36.0) - 0.5) * 2.0); }
      if (p.y < 0.1) { c = ink * 2.2; rough = 0.45; }
      if (p.y < 0.026) { c = marigold; }
      c = mix(c, ink, tBand(p.y, 0.322, 0.35));
    } else if (p.y < 1.54) { // jacket
      c = mix(c, plum, smoothstep(0.118, 0.124, ax - (p.y - 1.1) * 0.06) * step(p.y, 1.36));
      c = mix(c, ink, tBand(ax, 0.0, 0.005) * step(0.0, p.z));
      float strap = p.x * 0.78 + (p.y - 1.22) * 0.62;
      c = mix(c, ivory, tBand(strap, -0.027, 0.027));
      c = mix(c, ink, tBand(strap, -0.02, 0.02));
      c = mix(c, ink, tBand(p.y, 0.865, 0.882));
    } else { // hood and mask
      float inner = length(vec3(p.x / 0.083, (p.y - 1.675) / 0.116, (p.z - 0.018) / 0.1));
      float masked = 1.0 - smoothstep(1.0, 1.04, inner);
      c = mix(mix(c, plum, smoothstep(0.02, 0.0, abs(ax) - 0.004) * step(p.z, 0.0) * 0.8), ink, masked);
      rough = mix(rough, 0.16, masked);
      float bend = p.y - 1.688 + ax * ax * 2.2;
      visor = masked * tBand(bend, -0.0115, 0.0115) * step(0.04, p.z);
    }
    return vec4(c, rough);
  }`;

const suit = () => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.6, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff6b5e") });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${LOOK}`)
      .replace(
        "#include <color_fragment>",
        `float visor; vec4 cloth = tantu(vRest, visor);
         vec2 weave = vRest.xy * 420.0; float fine = 1.0 - smoothstep(0.4, 1.4, length(fwidth(weave)));
         diffuseColor.rgb = cloth.rgb * (1.0 - fine * 0.22 * (sin(weave.x) * sin(weave.y) * 0.5 + 0.5));`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = cloth.a;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
         { // creases gather at the joints
           float elbow = exp(-pow((abs(vRest.x) - 0.42) * 14.0, 2.0)) * step(1.36, vRest.y);
           float knee = exp(-pow((vRest.y - 0.5) * 11.0, 2.0));
           float waist = exp(-pow((vRest.y - 1.07) * 10.0, 2.0)) * 0.8;
           float f = sin(vRest.x * 95.0 + sin(vRest.z * 40.0) * 1.6) * elbow + sin(vRest.y * 120.0 + sin(vRest.x * 45.0 + vRest.z * 22.0) * 1.8) * (knee + waist);
           normal = normalize(normal + vec3(0.12, 0.2, 0.0) * f);
         }`,
      )
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vec3(1.0, 0.8, 0.42) * visor * 3.2;");
  };
  return m;
};

/* ---------- poses: limb directions in body space, left then right ---------- */

type Pose = THREE.Vector3[]; // upper arm, forearm, thigh, shin ×2, then spine
const pose = (...d: [number, number, number][]): Pose => d.map((v) => V(...v).normalize());
// holding with the left hand
const REACH = pose([0.3, 0.95, 0.15], [-0.12, 1, 0.08], [0.12, -0.5, 0.85], [0.02, -0.85, -0.45], [-0.75, -0.2, 0.45], [-0.45, 0.35, 0.8], [-0.12, -0.75, 0.6], [0, -0.6, -0.8], [0, 1, 0.12]);
const TRAIL = pose([0.28, 0.95, 0.1], [-0.1, 1, 0.1], [0.14, -0.95, -0.2], [0.02, -0.8, -0.6], [-0.8, -0.35, -0.45], [-0.6, -0.5, 0.1], [-0.12, -0.9, 0.3], [0, -0.55, -0.85], [0, 1, 0.25]);
const DANGLE = pose([0.25, 0.97, 0.1], [-0.1, 1, 0.1], [0.1, -0.9, 0.35], [0.02, -0.9, -0.4], [-0.55, -0.75, 0.2], [0.1, -0.5, 0.75], [-0.08, -1, 0.02], [0, -0.97, -0.2], [0, 1, 0.04]);
const SIT = pose([0.45, -0.8, -0.35], [0.12, -0.98, -0.15], [0.16, -0.04, 1], [0.02, -1, 0.08], [-0.45, -0.8, -0.35], [-0.12, -0.98, -0.15], [-0.16, -0.04, 1], [-0.02, -1, 0.08], [0, 1, -0.16]);
const WAVE = pose([0.35, -0.9, 0.05], [0.5, -0.55, 0.45], [0.12, -1, 0.04], [0.04, -1, -0.04], [-0.88, 0.25, 0.2], [-0.25, 0.95, 0.15], [-0.14, -1, 0.06], [-0.04, -1, -0.05], [0, 1, 0]);

const SCALE = 1.8;
const HIP = 1;
const UP = V(0, 1, 0);

export type Motion = "swing" | "dangle" | "sit" | "wave";

/** A ready-made body to wear instead of the sculpted one, with its own joint positions. */
export type Figure = { parts: { geo: THREE.BufferGeometry; material: THREE.Material }[]; bones: Bone[]; mount: [number, number] };

/** Bind a ready-made body to its skeleton by distance to each bone. */
const skin = (geo: THREE.BufferGeometry, spec: Bone[]) => {
  const pos = geo.attributes.position;
  const count = pos.count;
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) {
    const [x, y, z] = [pos.getX(v), pos.getY(v), pos.getZ(v)];
    const pull = spec.map((b, i) => ({ i, w: ((cone(x, y, z, b.at, b.to, 0, 0) / b.r) + 0.2) ** -5 }))
      .filter(({ i }) => i < 3 || (i < 7 ? x > -0.015 : x < 0.015))
      .sort((a, b) => b.w - a.w)
      .slice(0, 4);
    const sum = pull.reduce((n, p) => n + p.w, 0);
    pull.forEach((p, n) => {
      skinIndex[v * 4 + n] = p.i;
      skinWeight[v * 4 + n] = p.w / sum;
    });
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  return geo;
};

/** The sculpted body of Tantu, skinned to the default skeleton. */
const sculpted = (small: boolean) => {
  const { pos, index } = sculpt(small ? 0.0115 : 0.0085);
  const count = pos.length / 3;
  const normal = new Float32Array(count * 3);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const e = 0.0025;
  for (let v = 0; v < count; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    const gx = body(x + e, y, z) - body(x - e, y, z);
    const gy = body(x, y + e, z) - body(x, y - e, z);
    const gz = body(x, y, z + e) - body(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    normal.set([gx / l, gy / l, gz / l], v * 3);
    const pull = BONES.map((b, i) => ({ i, w: (Math.max(cone(x, y, z, b.at, b.to, b.r, b.r), 0) + 0.022) ** -4 }))
      // one leg never drags the other
      .filter(({ i }) => i < 3 || (i < 7 ? x > -0.012 : x < 0.012))
      .sort((a, b) => b.w - a.w)
      .slice(0, 4);
    const sum = pull.reduce((n, p) => n + p.w, 0);
    pull.forEach((p, n) => {
      skinIndex[v * 4 + n] = p.i;
      skinWeight[v * 4 + n] = p.w / sum;
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geo.setIndex(index);
  return geo;
};

export const buildHero = (scene: THREE.Scene, small: boolean, shadows: boolean, figure?: Figure) => {
  const spec = figure?.bones ?? BONES;
  const REST = restOf(spec);
  const parts = figure?.parts ?? [{ geo: sculpted(small), material: suit() as THREE.Material }];

  const bones = spec.map(() => new THREE.Bone());
  spec.forEach((b, i) => {
    const p = b.parent < 0 ? [0, 0, 0] : spec[b.parent].at;
    bones[i].position.set(b.at[0] - p[0], b.at[1] - p[1], b.at[2] - p[2]);
    if (b.parent >= 0) bones[b.parent].add(bones[i]);
  });
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.position.y = -HIP; // the root turns about the hips
  rig.add(bones[0]);
  root.add(rig);
  root.scale.setScalar(SCALE);
  scene.add(root);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  parts.forEach(({ geo, material }) => {
    if (figure) skin(geo, spec);
    const mesh = new THREE.SkinnedMesh(geo, material);
    rig.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = shadows;
  });
  // where each hand ends, in its forearm's own space
  const tips = [4, 8].map((k) => V(...(spec[k].to as [number, number, number])).sub(V(...(spec[k].at as [number, number, number]))).multiplyScalar(0.9));

  // thread spools on the wrists
  const glow = new THREE.MeshBasicMaterial({ color: "#ffc23d", toneMapped: false });
  const metal = new THREE.MeshStandardMaterial({ color: "#1c1c22", metalness: 0.9, roughness: 0.28 });
  for (const [bone, s] of figure ? [] : [[4, 1], [8, -1]]) {
    const spool = new THREE.Group();
    for (const [x, r, t, mat] of [[0.2, 0.046, 0.009, metal], [0.222, 0.044, 0.0055, glow], [0.244, 0.043, 0.009, metal]] as const) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 28), mat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = x * s;
      ring.castShadow = shadows;
      spool.add(ring);
    }
    bones[bone].add(spool);
  }

  // four jointed legs folded against the back, unfolding on demand
  const legs = [-1, 1].flatMap((side) =>
    [0, 1].map((pair) => {
      const mount = new THREE.Group();
      mount.position.set(side * (0.07 + pair * 0.02), (figure?.mount[0] ?? 0.3) - pair * 0.13, figure?.mount[1] ?? -0.115);
      bones[1].add(mount);
      const lengths = [0.3, 0.42, 0.44];
      const joints: THREE.Group[] = [];
      let parent: THREE.Object3D = mount;
      lengths.forEach((len, n) => {
        const joint = new THREE.Group();
        if (n) joint.position.y = lengths[n - 1];
        parent.add(joint);
        const r = 0.036 - n * 0.008;
        const seg = new THREE.Mesh(
          n === 2 ? new THREE.ConeGeometry(r, len, 10).translate(0, len / 2, 0) : new THREE.CylinderGeometry(r * 0.8, r, len, 10).translate(0, len / 2, 0),
          metal,
        );
        seg.castShadow = shadows;
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 12, 10), n ? glow : metal);
        joint.add(seg, knuckle);
        joints.push(joint);
        parent = joint;
      });
      const out = V(side * 0.9, 0.55 - pair * 0.75, -0.42).normalize();
      const across = new THREE.Vector3().crossVectors(out, UP).normalize();
      const down = new THREE.Vector3().crossVectors(out, across);
      const open = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(down, out, across));
      const flatX = V(side, 0, 0);
      const flatY = V(0, -1, -0.15).normalize();
      const shut = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(flatX, flatY, new THREE.Vector3().crossVectors(flatX, flatY)),
      );
      return { mount, joints, open, shut, phase: side + pair * 2 };
    }),
  );
  let unfold = 0;

  const threads = [liveThread(0.05), liveThread(0.05), liveThread(0.045)];
  threads.forEach((t) => scene.add(t.mesh));
  const shotAt = V(0, 0, 0);
  let shotTime = -10;
  const aimDir = V(0, 0, 0);

  /* ---------- movement ---------- */
  const now: Pose = WAVE.map((d) => d.clone());
  const goal: Pose = WAVE.map((d) => d.clone());
  const turn = BONES.map(() => new THREE.Quaternion());
  const inv = new THREE.Quaternion();
  const lookQ = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const [a, b, hand] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  let heading = 0;
  let first = true;

  const mirror = (p: Pose, i: number) => (i === 8 ? p[8] : p[(i + 4) % 8]);

  return {
    root,
    /** World position of a hand: 0 left, 1 right. */
    palm: (i: 0 | 1, out: THREE.Vector3) => bones[i ? 8 : 4].localToWorld(out.copy(tips[i])),
    /** Fire a thread from the free hand at a point in the world. */
    fire: (target: THREE.Vector3, time: number) => {
      shotAt.copy(target);
      shotTime = time;
    },
    /**
     * at: hips. anchor: where the thread is tied. phase: 0..1 through one swing.
     * grip: 0 left hand, 1 right hand. shot: how much of the thread has been fired.
     */
    update: (o: {
      time: number; dt: number; at: THREE.Vector3; anchor: THREE.Vector3; motion: Motion;
      phase: number; grip: 0 | 1; shot: number; yaw: number; eye: THREE.Vector3; still: boolean; legs: number;
    }) => {
      const { time, dt, motion, phase, grip, still } = o;
      const held = motion === "swing" || motion === "dangle";
      const rate = still || first ? 1 : 1 - Math.exp(-dt * 9);

      // limbs
      for (let i = 0; i < 9; i++) {
        const pick = (p: Pose) => (grip && held ? mirror(p, i) : p[i]);
        const g = goal[i];
        if (motion === "swing") g.copy(pick(TRAIL)).lerp(pick(REACH), smoothstep(phase, 0.25, 0.8));
        else g.copy(pick(motion === "dangle" ? DANGLE : motion === "sit" ? SIT : WAVE));
        if (grip && held && i < 8) g.x *= -1;
      }
      if (motion === "wave") goal[5].x += Math.sin(time * 5) * 0.32 * smoothstep(Math.sin(time * 0.7), -0.3, 0.3);
      if (motion === "sit") {
        goal[3].z += Math.sin(time * 2.1) * 0.3;
        goal[7].z += Math.sin(time * 2.1 + 2.4) * 0.3;
      }
      if (motion === "dangle") {
        goal[2].z += Math.sin(time * 1.3) * 0.12;
        goal[6].z += Math.sin(time * 1.3 + 1.6) * 0.12;
      }
      goal[8].z += Math.sin(time * 1.6) * 0.012; // breathing
      // the free arm points at whatever it is shooting
      const since = time - shotTime;
      const free = held ? 1 - grip : 1;
      const aim = still ? 0 : smoothstep(since, 0, 0.08) * (1 - smoothstep(since, 0.55, 0.8));
      if (aim > 0) {
        aimDir.copy(shotAt).sub(root.position).applyQuaternion(inv.copy(root.quaternion).invert()).normalize();
        goal[free * 4].lerp(aimDir, aim).normalize();
        goal[free * 4 + 1].lerp(aimDir, aim).normalize();
      }
      now.forEach((d, i) => d.lerp(goal[i], rate).normalize());

      // root: hang in line with the thread, or stand upright
      const quick = still || first ? 1 : 1 - Math.exp(-dt * 6);
      a.subVectors(o.anchor, o.at).normalize();
      if (!held) a.copy(UP);
      else a.lerp(UP, 0.15).normalize();
      tilt.setFromUnitVectors(UP, a);
      heading += Math.atan2(Math.sin(o.yaw - heading), Math.cos(o.yaw - heading)) * quick;
      spin.setFromAxisAngle(UP, heading);
      tilt.multiply(spin);
      root.quaternion.slerp(tilt, quick);
      root.position.copy(o.at);

      // spine, head toward the viewer, then each limb
      turn[0].identity();
      turn[1].setFromUnitVectors(REST[1], now[8]);
      b.copy(o.eye).sub(root.position).applyQuaternion(inv.copy(root.quaternion).invert()).normalize();
      const yaw = clamp(Math.atan2(b.x, b.z), -1.1, 1.1) * (b.z > -0.35 ? 0.8 : 0.2);
      const nod = clamp(-Math.asin(clamp(b.y, -1, 1)), -0.5, 0.5) * 0.7;
      lookQ.setFromEuler(new THREE.Euler(nod, yaw, 0, "YXZ"));
      turn[2].slerp(lookQ, rate);
      for (let i = 3; i < 11; i++) turn[i].setFromUnitVectors(REST[i], now[i - 3]);
      BONES.forEach((bone, i) => {
        if (bone.parent < 0) bones[i].quaternion.copy(turn[i]);
        else bones[i].quaternion.copy(inv.copy(turn[bone.parent]).invert()).multiply(turn[i]);
      });
      // legs
      unfold += (o.legs - unfold) * (still ? 1 : 1 - Math.exp(-dt * 3.2));
      legs.forEach(({ mount, joints, open, shut, phase: ph }) => {
        const e = smoothstep(unfold, 0, 1);
        mount.visible = unfold > 0.02;
        mount.scale.setScalar(0.25 + 0.75 * e);
        mount.quaternion.slerpQuaternions(shut, open, e);
        const sway = still ? 0 : Math.sin(time * 2.2 + ph) * 0.12;
        joints[1].rotation.z = -(0.25 + 0.9 * e) - sway;
        joints[2].rotation.z = -(0.15 + 1.25 * e) + sway * 0.7;
        joints[1].rotation.z *= e > 0.01 ? 1 : 0;
      });
      root.updateMatrixWorld(true);

      // a thread fired at a target
      const fired = threads[2];
      const fly = clamp(since / 0.12, 0, 1);
      fired.strength.value = still || since < 0 ? 0 : 1.5 * (1 - smoothstep(since, 0.35, 0.75));
      fired.mesh.visible = fired.strength.value > 0.02;
      if (fired.mesh.visible) {
        hand.copy(tips[free]);
        bones[free ? 8 : 4].localToWorld(hand);
        fired.set(hand, shotAt, fly, time);
      }

      // thread from the gripping hand to its anchor
      threads.slice(0, 2).forEach((t, i) => {
        const live = held && i === grip;
        t.strength.value += ((live ? 1.6 : 0) - t.strength.value) * (still ? 1 : 1 - Math.exp(-dt * (live ? 30 : 5)));
        t.mesh.visible = t.strength.value > 0.02;
        if (!live) return;
        hand.copy(tips[i]);
        bones[i ? 8 : 4].localToWorld(hand);
        t.set(hand, o.anchor, o.shot, time);
      });

      first = false;
    },
  };
};

export const HERO_STAND = HIP * SCALE;
