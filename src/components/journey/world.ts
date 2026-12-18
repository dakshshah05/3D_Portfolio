import * as THREE from "three";
import { Kit, seeded } from "./kit";
import { machineFor } from "./machines";
import { Silk } from "./silk";
import { islands } from "./stations";

/** Centre of each island: a winding route through space. */
export const spots = islands.map(
  (_, k) => new THREE.Vector3(Math.sin(k * 1.9) * 20, Math.sin(k * 1.3) * 9, -k * 48),
);

type Island = {
  group: THREE.Group;
  accent: THREE.Color;
  grow: { value: number };
  spun: { value: number };
  run: ((time: number) => void) | void;
};

/** A slab of rock with a lit rim, and the machine standing on it. */
const buildIsland = (index: number): Island => {
  const { make, accent } = machineFor(islands[index]);
  const rnd = seeded(index * 37 + 11);
  const group = new THREE.Group();

  const base = new Kit();
  base.tube(0, -0.5, 0, 5.1, 0.5, "#1c2a52", { n: 6 }).tube(0, -0.02, 0, 4.85, 0.02, "#2a3c70", { n: 6 });
  base.tube(0, -0.58, 0, 5.16, 0.07, accent, { n: 6, glow: true });
  base.add(new THREE.CylinderGeometry(4.7, 2.6, 1.8, 7), 0, -1.55, 0, "#162042");
  base.add(new THREE.CylinderGeometry(2.8, 0.3, 3, 6), 0.3, -3.8, 0.2, "#101833");
  for (let i = 0; i < 7; i++) {
    const a = rnd() * 6.28;
    const r = 1.5 + rnd() * 2.4;
    base.add(new THREE.CylinderGeometry(0.75, 0.05, 1.4 + rnd() * 1.8, 5), Math.cos(a) * r, -2.8 - rnd(), Math.sin(a) * r, "#1a2448");
  }
  for (let i = 0; i < 5; i++) {
    const a = rnd() * 6.28;
    base.add(new THREE.OctahedronGeometry(0.22 + rnd() * 0.25).scale(1, 1.8, 1), Math.cos(a) * 3.9, -2.1 - rnd() * 0.8, Math.sin(a) * 3.9, accent, { glow: true });
  }
  group.add(base.build({ value: 1 }, index + 1));

  const grow = { value: 0 };
  const k = new Kit();
  let pieces = 0;
  const part = (x: number, y: number, z: number, draw: (kit: Kit) => void) => {
    const own = new Kit();
    draw(own);
    const g = own.build(grow, index * 20 + ++pieces);
    g.position.set(x, y, z);
    group.add(g);
    return g;
  };
  const run = make({ k, part, group, grow });
  group.add(k.build(grow, index + 40));

  // a web spun behind the machine on arrival, guyed to the rock
  const spun = { value: 0 };
  const turn = index % 2 ? -0.35 : 0.3;
  const frame = new THREE.Matrix4().compose(
    new THREE.Vector3(1.2, 3.9, -5.4),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, turn, rnd() * 3)),
    new THREE.Vector3(1, 1, 1),
  );
  const silk = new Silk().orb(frame, 5.6, index + 2);
  // and loose lines trailing from the rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.28 + 0.5;
    const b = a + 0.7 + rnd() * 0.5;
    const rim = (t: number, y: number) => new THREE.Vector3(Math.cos(t) * 4.9, y, Math.sin(t) * 4.9);
    silk.line(rim(a, -0.5), rim(b, -0.5), 0.7 + rnd(), 0.026, 12, 0, 0.5);
  }
  group.add(silk.build(spun, 0.05));
  group.position.copy(spots[index]);
  return { group, accent: new THREE.Color(accent), grow, spun, run };
};

/** Towers on both sides of the route with lit windows, and roofs far below it. */
const buildCity = (count: number) => {
  const rnd = seeded(23);
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  const material = new THREE.MeshLambertMaterial({ color: "#10162a" });
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying vec3 vFace; varying float vSeed; varying float vTop;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vAt = (instanceMatrix * vec4(position, 1.0)).xyz; vFace = normal;
         vSeed = fract(instanceMatrix[3].x * 0.317 + instanceMatrix[3].z * 0.113); vTop = instanceMatrix[3].y;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vAt; varying vec3 vFace; varying float vSeed; varying float vTop;
         float cityHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + vSeed * 91.0) * 4375.85); }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `if (abs(vFace.y) < 0.5) {
           vec2 w = vec2(abs(vFace.x) > 0.5 ? vAt.z : vAt.x, vTop - vAt.y) / vec2(1.25, 1.9);
           vec2 cell = floor(w), f = fract(w);
           float sharp = 1.0 - smoothstep(0.25, 0.8, max(fwidth(w.x), fwidth(w.y)));
           float pane = smoothstep(0.14, 0.2, f.x) * smoothstep(0.86, 0.8, f.x) * smoothstep(0.2, 0.26, f.y) * smoothstep(0.8, 0.74, f.y);
           pane = mix(0.34, pane, sharp) * step(0.6, w.y);
           float lit = step(0.66 + vSeed * 0.2, cityHash(cell));
           float level = mix(0.25, lit * (0.35 + 0.65 * cityHash(cell + 7.0)), sharp);
           vec3 glow = mix(vec3(1.0, 0.78, 0.35), vec3(0.45, 0.65, 1.0), step(0.84, cityHash(cell + 3.0)));
           totalEmissiveRadiance += glow * pane * level * 0.75;
           totalEmissiveRadiance += vec3(1.0, 0.12, 0.1) * smoothstep(0.22, 0.0, vTop - vAt.y) * step(0.6, vSeed) * 0.8;
         }`,
      );
  };
  const city = new THREE.InstancedMesh(geo, material, count);
  const m = new THREE.Matrix4();
  const end = spots[spots.length - 1].z - 150;
  for (let i = 0; i < count; i++) {
    const z = 190 + (i / count) * (end - 190);
    const route = THREE.MathUtils.clamp(-z / 48, 0, spots.length - 1.001);
    const k = Math.floor(route);
    const x = THREE.MathUtils.lerp(spots[k].x, spots[k + 1].x, route - k);
    const y = THREE.MathUtils.lerp(spots[k].y, spots[k + 1].y, route - k);
    const below = i % 3 === 0;
    const off = below ? (rnd() - 0.5) * 60 : (i % 2 ? 1 : -1) * (37 + rnd() ** 1.5 * 60);
    const top = below ? y - 27 - rnd() * 16 : y - 12 + rnd() * 34;
    m.makeScale(7 + rnd() * 9, 120, 7 + rnd() * 9).setPosition(x + off, top, z);
    city.setMatrixAt(i, m);
  }
  city.frustumCulled = false;
  return city;
};

export const buildWorld = (scene: THREE.Scene, shadows: boolean) => {
  const sky = new THREE.HemisphereLight("#e9eeff", "#1a2a6a", 1.1);
  const sun = new THREE.DirectionalLight("#fff3e2", 2.6);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  const rim = new THREE.PointLight("#ffffff", 110, 30, 1.7);
  scene.add(sky, sun, sun.target, rim);

  // drifting rocks, and a dotted trail from each island to the next
  const rnd = seeded(5);
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1),
    new THREE.MeshStandardMaterial({ color: "#26345e", roughness: 0.9, flatShading: true }),
    70,
  );
  const m = new THREE.Matrix4();
  const end = spots[spots.length - 1].z;
  for (let i = 0; i < rocks.count; i++) {
    const z = 170 + (i / rocks.count) * (end - 170);
    const near = spots[THREE.MathUtils.clamp(Math.round(-z / 48), 0, spots.length - 1)];
    const a = rnd() * 6.28;
    const r = 13 + rnd() * 30;
    const s = 0.25 + rnd() ** 3 * 2.4;
    m.makeRotationFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, 0));
    m.scale(new THREE.Vector3(s, s * (0.6 + rnd() * 0.5), s));
    m.setPosition(near.x + Math.cos(a) * r, near.y + Math.sin(a) * r * 0.7, z);
    rocks.setMatrixAt(i, m);
  }
  rocks.frustumCulled = false;
  scene.add(rocks);

  scene.add(buildCity(shadows ? 330 : 200));

  // slack silk bridges from island to island, and open webs to fly through
  const bridges = new Silk();
  for (let i = 1; i < spots.length; i++) {
    const from = spots[i - 1].clone().add(new THREE.Vector3(0, -0.5, -4.9));
    const to = spots[i].clone().add(new THREE.Vector3(0, -0.5, 4.9));
    const side = (p: THREE.Vector3, x: number) => p.clone().add(new THREE.Vector3(x, 0, 0));
    [-1.3, 0.1, 1.4].forEach((x, n) => bridges.line(side(from, x), side(to, x * 0.8), 5 + n * 0.8, 0.05, 30));
    for (let d = 1; d < 22; d++) {
      const t = d / 22;
      const p = from.clone().lerp(to, t);
      p.y -= 20 * t * (1 - t);
      bridges.bead(p);
    }
    if (i % 2) {
      const gate = spots[i - 1].clone().lerp(spots[i], 0.5).add(new THREE.Vector3(0, 7, 0));
      const frame = new THREE.Matrix4().makeTranslation(gate).multiply(new THREE.Matrix4().makeRotationZ(i));
      bridges.orb(frame, 19, i + 50, 0.52, 7);
    }
  }
  scene.add(bridges.build({ value: 1 }, 0.12));

  const built: (Island | undefined)[] = new Array(spots.length);
  const build = (i: number) => {
    if (i < 0 || i >= spots.length || built[i]) return;
    const island = (built[i] = buildIsland(i));
    scene.add(island.group);
  };

  return {
    /** Build one more island if any is missing; false when all are done. */
    prepare: () => {
      const next = spots.findIndex((_, i) => !built[i]);
      if (next >= 0) build(next);
      return next >= 0;
    },
    /** a -> b is the leg being flown; `near` is the island the light follows. */
    update: (time: number, dt: number, a: number, b: number, near: number, still: boolean) => {
      [a, b, b + 1].forEach(build);
      built.forEach((island, i) => {
        if (!island) return;
        const { group, grow } = island;
        group.visible = i >= a - 1 && i <= b + 1;
        // machines lock together on arrival and come apart again once left
        const goal = i === near || (i === a && a !== b && near > a) ? 1 : 0;
        if (still) grow.value = goal;
        else grow.value += THREE.MathUtils.clamp(goal - grow.value, -dt / 1.4, dt / 1.9);
        island.spun.value = still ? goal : THREE.MathUtils.clamp(island.spun.value + (goal ? dt / 2.6 : -dt / 1.2), 0, 1);
        if (!group.visible) return;
        group.position.y = spots[i].y + Math.sin(time * 0.6 + i) * 0.18;
        if (i === a || i === b) island.run?.(time);
      });
      const p = spots[Math.max(near, 0)];
      sun.target.position.copy(p);
      sun.position.set(p.x + 8, p.y + 16, p.z + 11);
      rim.position.set(p.x - 7, p.y + 5, p.z - 6);
      const tint = built[Math.max(near, 0)]?.accent;
      if (tint) rim.color.lerp(tint, 1 - Math.exp(-dt * 4));
    },
  };
};

/** Star field in view space: points at rest, long streaks at speed. */
export const buildStars = (count: number) => {
  const rnd = seeded(5);
  const pos: number[] = [];
  const end: number[] = [];
  const tint: number[] = [];
  const palette = [[1, 0.96, 0.9], [1, 0.82, 0.45], [1, 0.35, 0.35], [0.6, 0.75, 1]];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 5 + Math.sqrt(rnd()) * 75;
    const z = rnd() * 160;
    const c = palette[Math.floor(rnd() * 3)];
    for (const e of [0, 1]) {
      pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
      end.push(e);
      tint.push(...c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aEnd", new THREE.Float32BufferAttribute(end, 1));
  g.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTravel: { value: 0 }, uStretch: { value: 0.2 } },
    vertexShader: `
      attribute float aEnd; attribute vec3 aTint;
      uniform float uTravel; uniform float uStretch;
      varying vec3 vTint; varying float vA;
      void main() {
        float d = mod(position.z - uTravel, 160.0);
        vA = (1.0 - smoothstep(90.0, 160.0, d)) * smoothstep(1.0, 9.0, d) * (1.0 - aEnd * 0.85);
        vTint = aTint;
        gl_Position = projectionMatrix * vec4(position.xy, -(d + aEnd * uStretch) - 1.0, 1.0);
      }`,
    fragmentShader: `varying vec3 vTint; varying float vA;
      void main() { gl_FragColor = vec4(vTint, vA); }`,
  });
  const mesh = new THREE.LineSegments(g, material);
  mesh.frustumCulled = false;
  return { mesh, material };
};
