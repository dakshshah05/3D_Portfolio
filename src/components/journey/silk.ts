import * as THREE from "three";
import { seeded } from "./kit";

/**
 * Webs. Threads are ribbons that always face the camera and never get thinner
 * than a pixel (they fade instead), lit like real silk: bright where the thread
 * runs across the light, nearly invisible where it doesn't.
 */

export const silkShared = { uTime: { value: 0 }, uPixel: { value: 0.001 } };

const FOG = { near: 40, far: 150 };

const VERT = `
  attribute vec3 aDir; attribute vec3 aInfo; // side, order, width
  uniform float uTime; uniform float uPixel; uniform float uSway;
  varying vec3 vT; varying float vA; varying float vOrder; varying float vSide; varying float vDepth;
  void main() {
    vec3 p = position;
    p += uSway * vec3(sin(uTime * 0.9 + p.y * 0.5), cos(uTime * 0.7 + p.x * 0.4) * 0.5, sin(uTime * 1.1 + p.x * 0.35 + p.y * 0.3));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vT = normalize(mat3(modelViewMatrix) * aDir);
    float thin = max(-mv.z, 0.1) * uPixel * 1.3;
    float w = max(aInfo.z, thin);
    vA = clamp(aInfo.z / w, 0.3, 1.0);
    mv.xyz += normalize(cross(vT, mv.xyz)) * aInfo.x * w * 0.5;
    vOrder = aInfo.y; vSide = aInfo.x; vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = `
  uniform float uGrow; uniform float uStrength;
  varying vec3 vT; varying float vA; varying float vOrder; varying float vSide; varying float vDepth;
  void main() {
    if (vOrder > uGrow) discard;
    vec3 t = normalize(vT);
    float a = dot(t, normalize(vec3(0.5, 0.75, 0.45)));
    float b = dot(t, normalize(vec3(-0.8, 0.2, -0.5)));
    float shine = pow(sqrt(max(1.0 - a * a, 0.0)), 26.0);
    float rim = pow(sqrt(max(1.0 - b * b, 0.0)), 18.0);
    vec3 col = vec3(0.86, 0.8, 0.88) * 0.5 + vec3(1.0, 0.95, 0.86) * shine * 0.9 + vec3(1.0, 0.68, 0.24) * rim * 0.45;
    col += vec3(1.0, 0.75, 0.35) * smoothstep(0.06, 0.0, uGrow - vOrder) * step(uGrow, 0.995); // the end being spun
    float far = 1.0 - smoothstep(${FOG.near.toFixed(1)}, ${FOG.far.toFixed(1)}, vDepth);
    float close = smoothstep(0.6, 3.0, vDepth);
    float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
    gl_FragColor = vec4(col, (0.34 + shine * 0.6 + rim * 0.25) * vA * far * close * edge * uStrength);
  }`;

const DEW_VERT = `
  attribute float aOrder; uniform float uTime; uniform float uPixel; uniform float uSway; uniform float uGrow;
  varying float vA;
  void main() {
    vec3 p = position;
    p += uSway * vec3(sin(uTime * 0.9 + p.y * 0.5), cos(uTime * 0.7 + p.x * 0.4) * 0.5, sin(uTime * 1.1 + p.x * 0.35 + p.y * 0.3));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.7 + position.x * 9.0 + position.y * 13.0);
    vA = step(aOrder, uGrow) * twinkle * (1.0 - smoothstep(25.0, 110.0, -mv.z)) * smoothstep(1.0, 4.0, -mv.z);
    gl_PointSize = clamp(0.09 / (max(-mv.z, 0.1) * uPixel), 1.5, 14.0);
    gl_Position = projectionMatrix * mv;
  }`;
const DEW_FRAG = `
  varying float vA;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = dot(q, q);
    if (r > 1.0) discard;
    // a water bead: bright spot at the top, light gathered at the bottom
    float spot = smoothstep(0.35, 0.0, length(q - vec2(-0.25, -0.35)));
    float pool = smoothstep(0.9, 0.2, length(q - vec2(0.15, 0.55))) * 0.45;
    vec3 col = vec3(0.45, 0.36, 0.55) + vec3(1.0, 0.96, 0.9) * spot + vec3(1.0, 0.7, 0.3) * pool;
    gl_FragColor = vec4(col, vA * (0.45 + spot * 0.55) * (1.0 - smoothstep(0.75, 1.0, r)));
  }`;

type Strand = { pts: THREE.Vector3[]; width: number; from: number; to: number };

export class Silk {
  private strands: Strand[] = [];
  private dew: number[] = [];
  private dewOrder: number[] = [];

  strand(pts: THREE.Vector3[], width = 0.03, from = 0, to = from) {
    this.strands.push({ pts, width, from, to });
    return this;
  }
  bead(p: THREE.Vector3, order = 0) {
    this.dew.push(p.x, p.y, p.z);
    this.dewOrder.push(order);
    return this;
  }
  /** A slack line hanging between two points. */
  line(a: THREE.Vector3, b: THREE.Vector3, sag: number, width = 0.03, steps = 14, from = 0, to = from) {
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const p = a.clone().lerp(b, t);
      p.y -= 4 * sag * t * (1 - t);
      return p;
    });
    return this.strand(pts, width, from, to);
  }

  /**
   * An orb web in the plane of `frame`: uneven spokes, guy lines running past the
   * rim, and one spiral whose every span sags toward the hub. `hole` (0..1)
   * leaves the middle open to fly through.
   */
  orb(frame: THREE.Matrix4, radius: number, seed: number, hole = 0.07, turns = 17) {
    const rnd = seeded(seed * 71 + 13);
    const spokes = 17;
    const angle = Array.from({ length: spokes }, (_, i) => ((i + (rnd() - 0.5) * 0.55) / spokes) * Math.PI * 2);
    const reach = angle.map(() => radius * (0.86 + rnd() * 0.3));
    const at = (a: number, r: number) =>
      new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, (r / radius) ** 2 * radius * 0.1).applyMatrix4(frame);

    for (let i = 0; i < spokes; i++) {
      const guy = i % 3 === 0 ? 1.55 : 1.04;
      this.strand([at(angle[i], radius * hole), at(angle[i], reach[i] * 0.5), at(angle[i], reach[i] * guy)], 0.034, 0, 0.3);
      // rim threads, bowed inward by the pull of the spiral
      const j = (i + 1) % spokes;
      const wrap = j ? angle[j] : angle[0] + Math.PI * 2;
      const rim: THREE.Vector3[] = [];
      for (let s = 0; s <= 5; s++) {
        const t = s / 5;
        const r = THREE.MathUtils.lerp(reach[i], reach[j], t) * (1 - 0.34 * t * (1 - t));
        rim.push(at(THREE.MathUtils.lerp(angle[i], wrap, t), r));
      }
      this.strand(rim, 0.03, 0.2, 0.4);
    }

    const steps = turns * spokes;
    let before = at(angle[0], radius * hole);
    for (let n = 0; n < steps; n++) {
      const i = n % spokes;
      const j = (i + 1) % spokes;
      const wrap = j ? angle[j] : angle[0] + Math.PI * 2;
      const r = (k: number, spoke: number) => reach[spoke] * (hole + (0.93 - hole) * (k / steps) ** 0.92);
      const order = 0.3 + 0.7 * (n / steps);
      if (rnd() < 0.025) { before = at(wrap, r(n + 1, j)); continue; } // a broken span here and there
      const pts = [before];
      const slack = 0.16 + rnd() * 0.12;
      for (let s = 1; s <= 4; s++) {
        const t = s / 4;
        const mid = THREE.MathUtils.lerp(r(n, i), r(n + 1, j), t) * (1 - slack * t * (1 - t));
        pts.push(at(THREE.MathUtils.lerp(angle[i], wrap, t), mid));
      }
      this.strand(pts, 0.017, order, order + 0.7 / steps);
      if (rnd() < 0.5) this.bead(pts[2], order);
      if (rnd() < 0.25) this.bead(pts[1], order);
      before = pts[4];
    }
    return this;
  }

  build(grow: { value: number }, sway = 0.05, strength = 1) {
    const pos: number[] = [];
    const dir: number[] = [];
    const info: number[] = [];
    const index: number[] = [];
    const d = new THREE.Vector3();
    for (const { pts, width, from, to } of this.strands) {
      const base = pos.length / 3;
      pts.forEach((p, i) => {
        d.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
        const order = from + (to - from) * (i / (pts.length - 1));
        for (const side of [-1, 1]) {
          pos.push(p.x, p.y, p.z);
          dir.push(d.x, d.y, d.z);
          info.push(side, order, width);
        }
        if (i) {
          const k = base + i * 2;
          index.push(k - 2, k - 1, k, k - 1, k + 1, k);
        }
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("aDir", new THREE.Float32BufferAttribute(dir, 3));
    geo.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 3));
    geo.setIndex(index);
    const uniforms = { ...silkShared, uGrow: grow, uSway: { value: sway }, uStrength: { value: strength } };
    const common = { transparent: true, depthWrite: false, uniforms };
    const group = new THREE.Group();
    const threads = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({ ...common, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }),
    );
    threads.frustumCulled = false;
    group.add(threads);
    if (this.dew.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.dew, 3));
      g.setAttribute("aOrder", new THREE.Float32BufferAttribute(this.dewOrder, 1));
      const dew = new THREE.Points(g, new THREE.ShaderMaterial({ ...common, vertexShader: DEW_VERT, fragmentShader: DEW_FRAG }));
      dew.frustumCulled = false;
      group.add(dew);
    }
    return group;
  }
}

/** One live thread whose ends move every frame. */
export const liveThread = (width: number, steps = 18) => {
  const ends = Array.from({ length: steps + 1 }, () => new THREE.Vector3());
  const strength = { value: 1 };
  const group = new Silk()
    .strand(ends.map((_, i) => new THREE.Vector3(0, i, 0)), width)
    .build({ value: 1 }, 0, 1);
  const mesh = group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  mesh.material.uniforms.uStrength = strength;
  const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
  const dir = mesh.geometry.attributes.aDir as THREE.BufferAttribute;
  const d = new THREE.Vector3();
  return {
    mesh,
    strength,
    /** From a to b; `shot` 0..1 is how much of it has been fired, curling at the tip. */
    set: (a: THREE.Vector3, b: THREE.Vector3, shot: number, time: number) => {
      const loose = 1 - shot;
      ends.forEach((p, i) => {
        const t = i / steps;
        p.lerpVectors(a, b, t * shot);
        const wave = Math.sin(t * Math.PI) * (loose * 1.2 + 0.03);
        p.x += Math.sin(t * 14 - time * 18) * wave;
        p.y += Math.cos(t * 12 - time * 15) * wave;
      });
      ends.forEach((p, i) => {
        d.subVectors(ends[Math.min(i + 1, steps)], ends[Math.max(i - 1, 0)]).normalize();
        for (const s of [0, 1]) {
          pos.setXYZ(i * 2 + s, p.x, p.y, p.z);
          dir.setXYZ(i * 2 + s, d.x, d.y, d.z);
        }
      });
      pos.needsUpdate = dir.needsUpdate = true;
    },
  };
};
