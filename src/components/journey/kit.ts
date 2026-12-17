import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * A small modelling kit. Simple solids are collected and merged, so a whole
 * machine is two draw calls: one painted, one glowing. Every solid remembers
 * its own centre, which lets the shader hold the machine apart as loose pieces
 * drifting in orbit and lock them together as `grow` goes from 0 to 1.
 */

type Vec = [number, number, number];
type Options = { rot?: Vec; glow?: boolean };
type Part = { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; colour: THREE.Color; glow: boolean };
export type Grow = { value: number };

export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export class Kit {
  parts: Part[] = [];
  private space = new THREE.Matrix4();

  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, colour: string, o: Options = {}) {
    const matrix = this.space
      .clone()
      .multiply(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))),
          new THREE.Vector3(1, 1, 1),
        ),
      );
    this.parts.push({ geo, matrix, colour: new THREE.Color(colour), glow: !!o.glow });
    return this;
  }

  /** Draw inside a moved, turned and scaled space. */
  at(x: number, y: number, z: number, turn: number, size: number, draw: () => void) {
    const old = this.space;
    this.space = old
      .clone()
      .multiply(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)),
          new THREE.Vector3(size, size, size),
        ),
      );
    draw();
    this.space = old;
    return this;
  }

  // boxes and tubes stand on their y; balls and rings are centred on it
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, o?: Options) {
    const r = Math.min(0.09, Math.min(w, h, d) * 0.3);
    return this.add(new RoundedBoxGeometry(w, h, d, 1, r).translate(0, h / 2, 0), x, y, z, c, o);
  }
  tube(x: number, y: number, z: number, r: number, h: number, c: string, o: Options & { top?: number; n?: number } = {}) {
    const geo = new THREE.CylinderGeometry(r * (o.top ?? 1), r, h, o.n ?? 28).translate(0, h / 2, 0);
    return this.add(geo, x, y, z, c, o);
  }
  ball(x: number, y: number, z: number, r: number, c: string, o: Options & { sy?: number } = {}) {
    return this.add(new THREE.SphereGeometry(r, 20, 14).scale(1, o.sy ?? 1, 1), x, y, z, c, o);
  }
  ring(x: number, y: number, z: number, r: number, thick: number, c: string, o: Options & { arc?: number } = {}) {
    return this.add(new THREE.TorusGeometry(r, thick, 8, 44, o.arc ?? Math.PI * 2), x, y, z, c, o);
  }
  lathe(x: number, y: number, z: number, outline: [number, number][], c: string, o?: Options) {
    const pts = outline.map(([a, b]) => new THREE.Vector2(a, b));
    return this.add(new THREE.LatheGeometry(pts, 32), x, y, z, c, o);
  }
  cut(x: number, y: number, z: number, depth: number, c: string, draw: (s: THREE.Shape) => void, o?: Options) {
    const s = new THREE.Shape();
    draw(s);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      curveSegments: 10,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 1,
    });
    return this.add(geo.translate(0, 0, -depth / 2), x, y, z, c, o);
  }
  /** A straight rod between two points. */
  rod(a: Vec, b: Vec, r: number, c: string, o: Options = {}) {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const geo = new THREE.CylinderGeometry(r, r, dir.length(), 8).translate(0, dir.length() / 2, 0);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    return this.add(geo, ...a, c, o);
  }

  build(grow: Grow, seed = 3) {
    const group = new THREE.Group();
    for (const glow of [false, true]) {
      const parts = this.parts.filter((p) => p.glow === glow);
      if (!parts.length) continue;
      const mesh = new THREE.Mesh(merge(parts, seed), glow ? glowPaint(grow) : paint(grow));
      mesh.castShadow = mesh.receiveShadow = !glow;
      if (!glow) mesh.customDepthMaterial = shadowPaint(grow);
      mesh.frustumCulled = false; // loose pieces reach outside the bounding box
      group.add(mesh);
    }
    return group;
  }
}

const merge = (parts: Part[], seed: number) => {
  const rnd = seeded(seed + 101);
  const flat = parts.map((p) => {
    const g = (p.geo.index ? p.geo.toNonIndexed() : p.geo).applyMatrix4(p.matrix);
    g.computeBoundingBox();
    return g;
  });
  const total = flat.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const core = new Float32Array(total * 4);
  const high = Math.max(...flat.map((g) => g.boundingBox!.max.y), 0.1);
  const c = new THREE.Vector3();
  let at = 0;
  flat.forEach((g, i) => {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, at * 3);
    nor.set(g.attributes.normal.array, at * 3);
    g.boundingBox!.getCenter(c);
    // low pieces land first
    const order = THREE.MathUtils.clamp(c.y / high, 0, 1) * 0.7 + rnd() * 0.3;
    for (let v = at; v < at + n; v++) {
      parts[i].colour.toArray(col, v * 3);
      c.toArray(core, v * 4);
      core[v * 4 + 3] = order;
    }
    at += n;
    g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("aCore", new THREE.BufferAttribute(core, 4));
  return out;
};

const HEAD = `#include <common>
  attribute vec4 aCore; uniform float uGrow;
  float kitG() { float g = clamp((uGrow - aCore.w * 0.6) / 0.4, 0.0, 1.0); return 1.0 - pow(1.0 - g, 3.0); }
  vec3 kitTurn(vec3 v, float a) {
    vec3 k = normalize(sin(aCore.xyz * 7.3 + aCore.w * 40.0) + vec3(0.01, 0.4, 0.02));
    return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a));
  }`;
const NORMAL = `#include <beginnormal_vertex>
  objectNormal = kitTurn(objectNormal, (1.0 - kitG()) * 5.0);`;
const PLACE = `
  float kg = kitG(); float away = 1.0 - kg;
  vec3 out3 = normalize(vec3(aCore.x, 0.25, aCore.z) + sin(aCore.wxy * 31.0 + aCore.zyx * 9.0) * 0.9);
  vec3 transformed = aCore.xyz + out3 * away * vec3(6.0, 4.5, 6.0) + vec3(0.0, away * 2.2, 0.0)
    + kitTurn(position - aCore.xyz, away * 5.0) * mix(0.3, 1.0, kg);`;

const assemble = <M extends THREE.Material>(material: M, grow: Grow, key: string) => {
  material.onBeforeCompile = (s) => {
    s.uniforms.uGrow = grow;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", HEAD)
      .replace("#include <beginnormal_vertex>", NORMAL)
      .replace("#include <begin_vertex>", PLACE);
  };
  material.customProgramCacheKey = () => key;
  return material;
};

const paint = (grow: Grow) =>
  assemble(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.08 }), grow, "kit");
const glowPaint = (grow: Grow) =>
  assemble(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), grow, "kit-glow");
const shadowPaint = (grow: Grow) =>
  assemble(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), grow, "kit-depth");
