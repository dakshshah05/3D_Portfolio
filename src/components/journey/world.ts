import * as THREE from "three";

/** Distance between two stations along the route. */
export const STEP = 70;

// Plain sRGB numbers: the journey renderer does no colour-space conversion.
const color = (hex: number) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
const TEAL = 0x2dd4bf;
const VIOLET = 0x8b6cf0;
const ROSE = 0xec5f9f;
const AMBER = 0xf0b95c;

/** The winding flight path. */
export const pathAt = (z: number, out = new THREE.Vector3()) =>
  out.set(Math.sin(z * 0.018) * 7, Math.sin(z * 0.013) * 4, z);

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const glow = {
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  depthTest: false,
} as const;

const lineMat = (hex: number, opacity: number) =>
  new THREE.LineBasicMaterial({ color: color(hex), opacity, ...glow });

const pointMat = (hex: number, size: number, opacity: number) =>
  new THREE.PointsMaterial({ color: color(hex), size, opacity, ...glow });

const geo = (xyz: number[]) =>
  new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));

type Place = {
  group: THREE.Group;
  /** p: -1..1 as the camera travels through the place */
  update?: (time: number, p: number) => void;
};

/** Nested polygons forming the doorway between two stations. */
const gate = (sides: number, hex: number): Place => {
  const group = new THREE.Group();
  const rings: THREE.LineLoop[] = [];
  for (let r = 0; r < 9; r++) {
    const pts: number[] = [];
    const radius = 8.5 + Math.sin((r / 8) * Math.PI) * 2;
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + Math.PI / sides;
      pts.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    }
    const ring = new THREE.LineLoop(geo(pts), lineMat(hex, 0.75));
    ring.position.z = (r - 4) * 2.4;
    rings.push(ring);
    group.add(ring);
  }
  return {
    group,
    update: (time) => rings.forEach((r, i) => (r.rotation.z = time * 0.08 + i * 0.09)),
  };
};

/** Layers of nodes wired together; the camera flies down the hollow middle. */
const neuralNet = (): Place => {
  const rnd = seeded(11);
  const group = new THREE.Group();
  const layers: THREE.Vector3[][] = [];
  for (let l = 0; l < 6; l++) {
    layers.push(
      Array.from({ length: 16 }, (_, n) => {
        const a = (n / 16) * Math.PI * 2 + rnd() * 0.3;
        const r = 10 + rnd() * 11;
        return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.7, (l - 2.5) * 11);
      }),
    );
  }
  const links: number[] = [];
  for (let l = 0; l < 5; l++)
    layers[l].forEach((n, i) => {
      [0, 1, 3].forEach((o) => {
        const m = layers[l + 1][(i + o) % 16];
        links.push(n.x, n.y, n.z, m.x, m.y, m.z);
      });
    });
  group.add(new THREE.LineSegments(geo(links), lineMat(VIOLET, 0.28)));
  group.add(new THREE.Points(geo(layers.flat().flatMap((v) => [v.x, v.y, v.z])), pointMat(TEAL, 0.34, 0.95)));
  return { group, update: (time) => (group.rotation.z = time * 0.02) };
};

/** A wireframe city: the career section flies along its main street. */
const city = (): Place => {
  const rnd = seeded(29);
  const group = new THREE.Group();
  const edges: number[] = [];
  const windows: number[] = [];
  const y = -10;
  for (let row = 0; row < 12; row++)
    for (const side of [-1, 1])
      for (let col = 0; col < 3; col++) {
        const w = 3 + rnd() * 2.5;
        const h = 7 + rnd() * 17 + col * 4;
        const x = side * (13 + col * 8);
        const z = (row - 5.5) * 6;
        const c = [
          [x - w / 2, z - w / 2],
          [x + w / 2, z - w / 2],
          [x + w / 2, z + w / 2],
          [x - w / 2, z + w / 2],
        ];
        c.forEach(([cx, cz], i) => {
          const [nx, nz] = c[(i + 1) % 4];
          edges.push(cx, y, cz, cx, y + h, cz, cx, y + h, cz, nx, y + h, nz, cx, y, cz, nx, y, nz);
        });
        const inner = x - (side * w) / 2;
        for (let wy = 1; wy < h - 1; wy += 1.4)
          for (let wz = -1; wz <= 1; wz++) if (rnd() > 0.55) windows.push(inner, y + wy, z + wz * 1.1);
      }
  group.add(new THREE.LineSegments(geo(edges), lineMat(TEAL, 0.38)));
  group.add(new THREE.Points(geo(windows), pointMat(0xffd9a0, 0.3, 0.8)));
  return { group };
};

/** A slowly turning globe of points, passed on one side. */
const globe = (): Place => {
  const group = new THREE.Group();
  const pts: number[] = [];
  const n = 1500;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    pts.push(Math.cos(a) * r * 13, y * 13, Math.sin(a) * r * 13);
  }
  const ball = new THREE.Points(geo(pts), pointMat(VIOLET, 0.2, 0.85));
  ball.position.set(21, 3, 0);
  group.add(ball);
  return { group, update: (time) => ball.rotation.set(0.3, time * 0.12, 0) };
};

/** Double helix winding around the flight path. */
const helix = (): Place => {
  const group = new THREE.Group();
  const strands: number[] = [];
  const rungs: number[] = [];
  for (let i = 0; i < 260; i++) {
    const z = (i / 259 - 0.5) * 66;
    const x = Math.cos(i * 0.09) * 12;
    const y = Math.sin(i * 0.09) * 12;
    strands.push(x, y, z, -x, -y, z);
    if (i % 9 === 0) rungs.push(x, y, z, x * 0.72, y * 0.72, z, -x, -y, z, -x * 0.72, -y * 0.72, z);
  }
  group.add(new THREE.Points(geo(strands), pointMat(AMBER, 0.32, 0.9)));
  group.add(new THREE.LineSegments(geo(rungs), lineMat(ROSE, 0.45)));
  return { group, update: (time, p) => (group.rotation.z = time * 0.05 + p * 1.2) };
};

/** Empty screens untwisting into a corridor, behind the projects. */
const frames = (): Place => {
  const group = new THREE.Group();
  const list: THREE.LineLoop[] = [];
  for (let i = 0; i < 12; i++) {
    const f = new THREE.LineLoop(
      geo([-16, -9.5, 0, 16, -9.5, 0, 16, 9.5, 0, -16, 9.5, 0]),
      lineMat(i % 2 ? TEAL : VIOLET, 0.5),
    );
    f.position.z = (i - 5.5) * 5.6;
    list.push(f);
    group.add(f);
  }
  return { group, update: (_, p) => list.forEach((f, i) => (f.rotation.z = (i - 5.5) * 0.05 * (1 - p))) };
};

/** GitHub's contribution graph as terrain: a floor and ceiling of squares. */
const contributions = (): Place => {
  const rnd = seeded(53);
  const group = new THREE.Group();
  const shades = [0x0e4f4a, 0x14857a, 0x2dd4bf, 0x8ff5e4];
  const buckets: number[][] = shades.map(() => []);
  for (let x = -22; x <= 22; x++)
    for (let z = -26; z <= 26; z++) {
      const v = rnd();
      if (v < 0.25) continue;
      const shade = v > 0.95 ? 3 : v > 0.82 ? 2 : v > 0.55 ? 1 : 0;
      const dip = Math.sin(x * 0.28) * Math.cos(z * 0.2) * 1.4;
      buckets[shade].push(x * 1.7, -9 + dip, z * 1.35, x * 1.7, 12 - dip, z * 1.35);
    }
  buckets.forEach((b, i) => group.add(new THREE.Points(geo(b), pointMat(shades[i], 0.85, 0.8))));
  return { group };
};

/** Spiral galaxy, entered through its core. */
const galaxy = (): Place => {
  const rnd = seeded(71);
  const group = new THREE.Group();
  [TEAL, VIOLET, ROSE].forEach((hex, arm) => {
    const pts: number[] = [];
    for (let i = 0; i < 850; i++) {
      const r = 5 + rnd() ** 1.4 * 34;
      const a = r * 0.16 + (arm * Math.PI * 2) / 3 + (rnd() - 0.5) * 0.7;
      pts.push(Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * (26 - r * 0.4));
    }
    group.add(new THREE.Points(geo(pts), pointMat(hex, 0.24, 0.9)));
  });
  return { group, update: (time) => (group.rotation.z = -time * 0.035) };
};

/** The destination: a ringed planet that keeps growing until Contact. */
const planet = (): Place => {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(20, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true, // opaque in effect; sorts it after the stars it must cover
      vertexShader: `varying vec3 vN; varying vec3 vP;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalMatrix * normal; vP = mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP;
        void main() {
          vec3 n = normalize(vN);
          float rim = pow(1.0 - max(dot(n, normalize(-vP)), 0.0), 2.6);
          float lit = smoothstep(-0.5, 0.9, dot(n, normalize(vec3(-0.5, 0.75, 0.2))));
          vec3 tint = mix(vec3(0.55, 0.42, 0.94), vec3(0.95, 0.42, 0.62), n.x * 0.5 + 0.5);
          gl_FragColor = vec4(vec3(0.02, 0.02, 0.045) + tint * rim * lit * 1.3, 1.0);
        }`,
    }),
  );
  body.renderOrder = 2;
  const rnd = seeded(97);
  const dust: number[] = [];
  for (let i = 0; i < 3600; i++) {
    const band = rnd();
    const r = 27 + band * 13 + (band > 0.55 ? 2 : 0);
    const a = rnd() * Math.PI * 2;
    dust.push(Math.cos(a) * r, (rnd() - 0.5) * 0.3, Math.sin(a) * r);
  }
  const mat = pointMat(0xf3a6c8, 0.2, 0.85);
  mat.depthTest = true; // the far side of the ring hides behind the planet
  mat.fog = false;
  const ring = new THREE.Points(geo(dust), mat);
  ring.renderOrder = 3;
  const tilt = new THREE.Group();
  tilt.rotation.set(0.32, 0, 0.3);
  tilt.add(ring);
  group.add(body, tilt);
  return { group, update: (time) => (ring.rotation.y = time * 0.04) };
};

export const buildWorld = (scene: THREE.Scene, stationCount: number) => {
  const placed: { place: Place; holder: THREE.Group; z: number; reach: number }[] = [];

  const put = (place: Place, station: number, reach = 170) => {
    const z = -station * STEP;
    const holder = new THREE.Group();
    pathAt(z, holder.position);
    holder.lookAt(pathAt(z + 1));
    holder.add(place.group);
    scene.add(holder);
    placed.push({ place, holder, z, reach });
  };

  const tints = [TEAL, TEAL, VIOLET, TEAL, VIOLET, AMBER, TEAL, VIOLET, ROSE, TEAL, VIOLET, ROSE];
  const sides = [64, 6, 4, 64, 8, 3];
  for (let i = 1; i < stationCount - 1; i++) put(gate(sides[i % 6], tints[(i - 1) % 12]), i);

  put(neuralNet(), 3.5);
  put(city(), 4.5);
  put(globe(), 5.5);
  put(helix(), 6.5);
  put(frames(), 8.5);
  put(contributions(), 10.5);
  put(galaxy(), 11.5);
  put(planet(), stationCount + 0.75, 420);

  // scenery materials, so the world can step back while someone is reading
  const lit: { m: THREE.Material; base: number }[] = [];
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m?.transparent) lit.push({ m, base: m.opacity });
  });

  /** light: 0..1 brightness of the scenery */
  return (time: number, camZ: number, light: number) => {
    for (const { m, base } of lit) m.opacity = base * light;
    for (const { place, holder, z, reach } of placed) {
      const d = z - camZ;
      holder.visible = Math.abs(d) < reach;
      if (holder.visible) place.update?.(time, THREE.MathUtils.clamp(d / (STEP / 2), -1, 1));
    }
  };
};

/** Star field in view space: points at rest, long streaks at speed. */
export const buildStars = (count: number) => {
  const rnd = seeded(5);
  const pos: number[] = [];
  const end: number[] = [];
  const tint: number[] = [];
  const palette = [color(0xffffff), color(0x9ff3e6), color(0xc9b8ff)];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 5 + Math.sqrt(rnd()) * 75;
    const z = rnd() * 160;
    const c = palette[Math.floor(rnd() * 3)];
    for (const e of [0, 1]) {
      pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
      end.push(e);
      tint.push(c.r, c.g, c.b);
    }
  }
  const g = geo(pos);
  g.setAttribute("aEnd", new THREE.Float32BufferAttribute(end, 1));
  g.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 3));
  const material = new THREE.ShaderMaterial({
    ...glow,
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
