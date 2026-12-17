import * as THREE from "three";
import { Kit, seeded } from "./kit";
import { machineFor } from "./machines";
import { islands } from "./stations";

/** Centre of each island: a winding route through space. */
export const spots = islands.map(
  (_, k) => new THREE.Vector3(Math.sin(k * 1.9) * 20, Math.sin(k * 1.3) * 9, -k * 48),
);

type Island = {
  group: THREE.Group;
  accent: THREE.Color;
  grow: { value: number };
  run: ((time: number) => void) | void;
};

/** A slab of rock with a lit rim, and the machine standing on it. */
const buildIsland = (index: number): Island => {
  const { make, accent } = machineFor(islands[index]);
  const rnd = seeded(index * 37 + 11);
  const group = new THREE.Group();

  const base = new Kit();
  base.tube(0, -0.5, 0, 5.1, 0.5, "#2a3563", { n: 6 }).tube(0, -0.02, 0, 4.85, 0.02, "#3a4780", { n: 6 });
  base.tube(0, -0.58, 0, 5.16, 0.07, accent, { n: 6, glow: true });
  base.add(new THREE.CylinderGeometry(4.7, 2.6, 1.8, 7), 0, -1.55, 0, "#232b52");
  base.add(new THREE.CylinderGeometry(2.8, 0.3, 3, 6), 0.3, -3.8, 0.2, "#1b2244");
  for (let i = 0; i < 7; i++) {
    const a = rnd() * 6.28;
    const r = 1.5 + rnd() * 2.4;
    base.add(new THREE.CylinderGeometry(0.75, 0.05, 1.4 + rnd() * 1.8, 5), Math.cos(a) * r, -2.8 - rnd(), Math.sin(a) * r, "#283160");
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
  group.position.copy(spots[index]);
  return { group, accent: new THREE.Color(accent), grow, run };
};

export const buildWorld = (scene: THREE.Scene, shadows: boolean) => {
  const sky = new THREE.HemisphereLight("#dfe6ff", "#3a2d6b", 1.1);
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
    new THREE.MeshStandardMaterial({ color: "#39457c", roughness: 0.9, flatShading: true }),
    190,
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

  const trail: THREE.Vector3[] = [];
  for (let i = 1; i < spots.length; i++) {
    const mid = spots[i - 1].clone().lerp(spots[i], 0.5);
    mid.y -= 6;
    const leg = new THREE.QuadraticBezierCurve3(spots[i - 1], mid, spots[i]);
    trail.push(...leg.getPoints(26).slice(4, -3));
  }
  scene.add(
    new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(trail),
      new THREE.PointsMaterial({ color: "#8ff0e2", size: 0.28, transparent: true, opacity: 0.75, depthWrite: false }),
    ),
  );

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
  const palette = [[1, 1, 1], [0.62, 0.95, 0.9], [0.79, 0.72, 1]];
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
