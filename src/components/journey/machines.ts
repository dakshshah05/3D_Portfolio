import * as THREE from "three";
import { Grow, Kit, seeded } from "./kit";

/**
 * One working miniature per place. Each is drawn on a floating island about
 * ten units across, faces +z, and returns a function that keeps it running.
 */

const C = {
  white: "#eef1f8", pale: "#c3cbe0", slate: "#5b678c", ink: "#1d2547", night: "#11162e",
  teal: "#2dd4bf", violet: "#8b6cf0", rose: "#ec5f9f", amber: "#f5b94f", sky: "#4ea8f5",
  red: "#ee5350", green: "#4cb86a", leaf: "#2f9160", wood: "#a86f46", cream: "#fbe9cf", cocoa: "#7a4631",
};

type Run = (time: number) => void;
export type Bench = {
  k: Kit;
  /** A separately moving piece with its own origin. */
  part: (x: number, y: number, z: number, draw: (k: Kit) => void) => THREE.Group;
  group: THREE.Group;
  grow: Grow;
};
export type Machine = (b: Bench) => Run | void;
type P3 = [number, number, number];

const TAU = Math.PI * 2;
const spin = (n: number, draw: (a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) draw((i / n) * TAU, i);
};
const loop = (time: number, seconds: number, offset = 0) => (((time / seconds + offset) % 1) + 1) % 1;
/** Scale in and out over a 0..1 journey. */
const inOut = (t: number) => Math.min(1, Math.min(t, 1 - t) * 8) || 0.001;

const tree = (k: Kit, x: number, z: number, s = 1) => {
  k.tube(x, 0, z, 0.09 * s, 0.5 * s, C.wood).tube(x, 0.4 * s, z, 0.5 * s, 0.8 * s, C.leaf, { top: 0.3 });
  k.tube(x, 0.95 * s, z, 0.36 * s, 0.75 * s, C.green, { top: 0 });
};
/** Window lights on the +z and -z faces of a building. */
const windows = (k: Kit, x: number, z: number, w: number, h: number, d: number, c: string, seed: number) => {
  const rnd = seeded(seed);
  for (let wy = 0.4; wy < h - 0.3; wy += 0.46)
    for (let wx = -w / 2 + 0.3; wx < w / 2 - 0.15; wx += 0.4)
      for (const face of [1, -1])
        if (rnd() > 0.3) k.box(x + wx, wy, z + (face * d) / 2, 0.2, 0.24, 0.05, c, { glow: true });
};

/* ---------- projects ---------- */

// A chakra turns behind a stone gate; pins mark places around it.
const india: Machine = ({ k, part }) => {
  k.box(0, 0, 0, 5.2, 0.3, 2.6, C.pale).box(0, 0.3, 0, 4.6, 0.25, 2.1, C.white);
  for (const s of [-1, 1]) k.box(s * 1.35, 0.55, 0.2, 1.1, 2.3, 1.3, "#f0c48d").box(s * 1.35, 2.2, 0.2, 1.25, 0.14, 1.45, C.cream);
  k.ring(0, 2, 0.2, 0.86, 0.17, C.cream, { arc: Math.PI });
  k.box(0, 2.85, 0.2, 4, 0.5, 1.4, "#f0c48d").box(0, 3.35, 0.2, 3.3, 0.28, 1.2, C.cream).box(0, 3.63, 0.2, 2.2, 0.24, 0.9, "#f0c48d");
  k.box(0, 0.55, 0.1, 0.4, 0.4, 0.4, C.ink).tube(0, 0.95, 0.1, 0.13, 0.32, C.amber, { top: 0, glow: true });
  const wheel = part(0, 3.5, -1.3, (w) => {
    w.ring(0, 0, 0, 2.5, 0.13, C.sky).ring(0, 0, 0, 2.22, 0.04, C.white).ball(0, 0, 0, 0.3, C.sky);
    spin(24, (a) => w.rod([0, 0, 0], [Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0], 0.035, C.sky));
  });
  const pins = [[-3.4, 1.6], [3.5, 1.2], [-2.7, -2.6], [3, -2.4], [0.1, 3.4]].map(([x, z], i) =>
    part(x, 1.1, z, (p) => {
      const c = [C.rose, C.amber, C.teal, C.violet, C.red][i];
      p.ball(0, 0, 0, 0.32, c).tube(0, -0.85, 0, 0.02, 0.85, c, { top: 12 }).ball(0, 0, 0.24, 0.12, C.white);
    }),
  );
  return (t) => {
    wheel.rotation.z = -t * 0.35;
    pins.forEach((p, i) => (p.position.y = 1.1 + Math.abs(Math.sin(t * 1.6 + i)) * 0.35));
  };
};

// Sun and wind charge a battery that keeps a small house lit.
const energy: Machine = ({ k, part }) => {
  k.box(-0.9, 0, 0.3, 2.5, 1.6, 2.1, C.white);
  for (const s of [-1, 1]) k.box(-0.9 + s * 0.72, 1.56, 0.3, 1.75, 0.14, 2.4, C.rose, { rot: [0, 0, -s * 0.62] });
  k.box(-1.6, 0.6, 1.36, 0.5, 0.55, 0.06, C.amber, { glow: true }).box(-0.2, 0.6, 1.36, 0.5, 0.55, 0.06, C.amber, { glow: true });
  k.box(-0.9, 0, 1.36, 0.46, 0.95, 0.08, C.ink);
  for (let i = 0; i < 3; i++)
    k.at(-3.1 + i * 1.5, 0, 3 - i * 0.12, 0, 1, () => {
      k.tube(0, 0, 0, 0.06, 0.5, C.slate).box(0, 0.45, 0, 1.3, 0.07, 1, C.ink, { rot: [0.5, 0, 0] });
      for (const x of [-0.3, 0.3]) k.box(x, 0.52, 0, 0.5, 0.04, 0.85, C.sky, { rot: [0.5, 0, 0] });
    });
  k.box(2.5, 0, 1.2, 1.2, 2, 1, C.ink).box(2.5, 2, 1.2, 0.5, 0.16, 0.4, C.slate);
  const cells = [0, 1, 2, 3].map((i) => part(2.5, 0.2 + i * 0.44, 1.74, (p) => p.box(0, 0, 0, 0.85, 0.32, 0.06, C.teal, { glow: true })));
  const rotors = [[1.6, -2, 4.6], [-2.9, -2.2, 3.7]].map(([x, z, h]) => {
    k.tube(x, 0, z, 0.17, h, C.white, { top: 0.5 }).box(x, h - 0.14, z + 0.1, 0.3, 0.3, 0.7, C.pale);
    return part(x, h, z + 0.55, (p) => {
      p.ball(0, 0, 0, 0.17, C.teal);
      spin(3, (a) => p.add(new THREE.BoxGeometry(0.24, 1.8, 0.05).translate(0, 1, 0), 0, 0, 0, C.white, { rot: [0, 0, a] }));
    });
  });
  tree(k, 3.5, -0.8);
  return (t) => {
    rotors.forEach((r, i) => (r.rotation.z = -t * (1.5 + i * 0.5)));
    cells.forEach((c, i) => c.scale.setScalar(loop(t, 4) * 5 > i + 0.5 ? 1 : 0.001));
  };
};

// Books under a graduation cap, with notes being passed around.
const campus: Machine = ({ k, part }) => {
  const books: [string, number, number][] = [[C.violet, 4.2, 0.1], [C.teal, 3.7, -0.22], [C.rose, 3.3, 0.16]];
  books.forEach(([c, w, turn], i) =>
    k.at(0, i * 0.8, 0, turn, 1, () => {
      k.box(0, 0, 0, w, 0.12, 2.7, c).box(0, 0.64, 0, w, 0.12, 2.7, c);
      k.box(-w / 2 + 0.06, 0, 0, 0.14, 0.76, 2.7, c).box(0.05, 0.1, 0, w - 0.25, 0.56, 2.5, C.cream);
    }),
  );
  k.tube(0, 2.4, 0, 0.75, 0.55, C.ink).box(0, 2.95, 0, 2.4, 0.12, 2.4, C.ink, { rot: [0, 0.7, 0] }).ball(0, 3.1, 0, 0.1, C.amber);
  k.rod([0, 3.1, 0], [1.2, 3.08, 0.5], 0.03, C.amber).tube(1.2, 2.2, 0.5, 0.09, 0.9, C.amber, { top: 0.4 });
  k.tube(-3.2, 0, 2.2, 0.4, 0.8, C.sky);
  [C.amber, C.rose, C.green].forEach((c, i) => k.rod([-3.2, 0.3, 2.2], [-3.4 + i * 0.22, 1.5, 2.1 + i * 0.1], 0.05, c));
  const notes = [0, 1, 2, 3, 4].map((i) =>
    part(0, 0, 0, (p) => {
      p.box(0, -0.6, 0, 0.9, 1.2, 0.04, C.white);
      for (let l = 0; l < 4; l++) p.box(0, 0.3 - l * 0.24, 0.03, 0.6 - (l % 2) * 0.15, 0.06, 0.03, [C.teal, C.violet, C.rose][i % 3]);
    }),
  );
  return (t) =>
    notes.forEach((n, i) => {
      const a = t * 0.45 + (i / 5) * TAU;
      n.position.set(Math.cos(a) * 3.8, 2.5 + Math.sin(t + i * 2) * 0.6, Math.sin(a) * 3);
      n.rotation.set(0.15, -a + Math.PI / 2, Math.sin(t + i) * 0.2);
    });
};

// A flour mill with turning sails, silos and sacks.
const mill: Machine = ({ k, part }) => {
  k.tube(-0.8, 0, -0.4, 1.5, 3.4, C.cream, { top: 0.66 }).tube(-0.8, 3.4, -0.4, 1.15, 1.1, C.rose, { top: 0 });
  k.box(-0.8, 0, 1, 0.75, 1.2, 0.3, C.wood).box(-0.8, 2.1, 0.75, 0.45, 0.55, 0.2, C.amber, { glow: true });
  const sails = part(-0.8, 3.3, 1, (p) => {
    p.ball(0, 0, 0, 0.2, C.wood);
    spin(4, (a) => {
      p.add(new THREE.BoxGeometry(0.1, 2.5, 0.08).translate(0, 1.25, 0), 0, 0, 0, C.wood, { rot: [0, 0, a] });
      p.add(new THREE.BoxGeometry(0.62, 1.8, 0.04).translate(0.36, 1.5, 0), 0, 0, 0, C.white, { rot: [0, 0, a] });
    });
  });
  for (const [x, z, h] of [[2.1, -1, 2.6], [3.4, -0.2, 2]]) {
    k.tube(x, 0, z, 0.72, h, C.pale).ball(x, h, z, 0.72, C.teal, { sy: 0.6 });
    for (const y of [0.5, 1.1, 1.7]) k.ring(x, y, z, 0.73, 0.035, C.slate, { rot: [Math.PI / 2, 0, 0] });
  }
  for (const [x, z, y] of [[1.3, 2.2, 0], [2.3, 2, 0], [1.8, 2.1, 0.75]])
    k.ball(x, y + 0.42, z, 0.5, "#d9b07a", { sy: 0.9 }).tube(x, y + 0.78, z, 0.13, 0.2, C.wood, { top: 1.5 });
  spin(26, (a, i) => {
    const r = 3.7 + (i % 3) * 0.35;
    const [x, z] = [Math.cos(a * 0.5 + 1.7) * r, Math.sin(a * 0.5 + 1.7) * r];
    k.tube(x, 0, z, 0.03, 0.8, C.amber).ball(x, 0.95, z, 0.1, C.amber, { sy: 2.2 });
  });
  return (t) => void (sails.rotation.z = t * 0.7);
};

// A printer that turns registrations into ID cards, under the 17-colour wheel.
const cards: Machine = ({ k, part }) => {
  const goals = ["#e5243b", "#dda63a", "#4c9f38", "#c5192d", "#ff3a21", "#26bde2", "#fcc30b", "#a21942", "#fd6925", "#dd1367", "#fd9d24", "#bf8b2e", "#3f7e44", "#0a97d9", "#56c02b", "#00689d", "#19486a"];
  k.box(0, 0, -0.2, 3.8, 1.9, 2.4, C.white).box(0, 1.9, -0.5, 3.2, 0.35, 1.5, C.pale).box(0, 1, 1, 2.2, 0.3, 0.16, C.night);
  k.box(1.35, 1.45, 1.02, 0.7, 0.3, 0.06, C.teal, { glow: true }).box(-1.5, 1.5, 1.02, 0.2, 0.2, 0.06, C.rose, { glow: true });
  k.box(0, 0, 2, 2.4, 0.22, 1.4, C.slate);
  const wheel = part(0, 4.1, -0.6, (p) => {
    spin(17, (_, i) => {
      const s = new THREE.Shape();
      const [a, b] = [(i / 17) * TAU, ((i + 0.86) / 17) * TAU];
      s.absarc(0, 0, 1.6, a, b, false);
      s.absarc(0, 0, 0.85, b, a, true);
      p.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 6 }), 0, 0, 0, goals[i]);
    });
  });
  const idCard = (p: Kit, c: string) => {
    p.box(0, -0.05, 0, 1.8, 0.08, 1.15, C.white).box(-0.5, 0.02, 0.05, 0.5, 0.05, 0.6, c);
    for (const z of [-0.2, 0.05, 0.3]) p.box(0.35, 0.02, z, 0.8, 0.05, 0.1, C.slate);
  };
  const out = part(0, 1.15, 0, (p) => idCard(p, C.violet));
  part(0, 0.28, 2, (p) => [0, 1, 2].forEach((i) => p.at(0, i * 0.1, 0, i * 0.2 - 0.2, 1, () => idCard(p, C.teal))));
  return (t) => {
    wheel.rotation.z = t * 0.3;
    const p = loop(t, 3.4);
    const fall = Math.max(0, (p - 0.55) / 0.45) ** 2;
    out.position.set(0, 1.15 - fall * 0.55, 0.2 + Math.min(p / 0.55, 1) * 1.8);
  };
};

// Scales that keep weighing, answered by a chat bubble.
const legal: Machine = ({ k, part }) => {
  k.box(0, 0, 0, 4.4, 0.3, 2.8, C.pale).box(0, 0.3, 0, 3.4, 0.3, 2.1, C.white);
  k.lathe(0, 0.6, 0, [[0.01, 0], [0.7, 0], [0.62, 0.25], [0.22, 0.5], [0.15, 1.6], [0.2, 2.7], [0.32, 2.85], [0.14, 3.05], [0.01, 3.1]], C.amber);
  const beam = part(0, 3.7, 0, (p) => p.rod([-2.1, 0, 0], [2.1, 0, 0], 0.09, C.amber).ball(0, 0, 0, 0.26, C.amber).ball(-2.1, 0, 0, 0.13, C.amber).ball(2.1, 0, 0, 0.13, C.amber));
  const pans = [-1, 1].map((s) =>
    part(0, 0, 0, (p) => {
      spin(3, (a) => p.rod([0, 0, 0], [Math.cos(a) * 0.8, -1.5, Math.sin(a) * 0.8], 0.02, C.pale));
      p.lathe(0, -1.75, 0, [[0.01, 0], [0.55, 0.06], [0.95, 0.28], [0.88, 0.28], [0.5, 0.12], [0.01, 0.08]], C.amber);
      if (s < 0) p.box(0, -1.62, 0, 0.7, 0.22, 0.5, C.violet).box(0, -1.4, 0, 0.6, 0.2, 0.45, C.teal, { rot: [0, 0.3, 0] });
      else p.ball(0, -1.32, 0, 0.32, C.sky, { glow: true });
    }),
  );
  k.tube(3.1, 0, 2, 0.6, 0.2, C.wood);
  const gavel = part(3.9, 0.5, 2, (p) => p.rod([0, 0, 0], [-0.95, 0.2, 0], 0.07, C.wood).tube(-0.95, -0.15, 0, 0.24, 0.75, C.cocoa));
  const bubble = part(-3.2, 1.6, 1.8, (p) => {
    p.box(0, 0, 0, 1.6, 0.95, 0.3, C.violet).tube(-0.4, -0.3, 0, 0.02, 0.35, C.violet, { top: 10 });
    for (const x of [-0.4, 0, 0.4]) p.ball(x, 0.48, 0.16, 0.11, C.white, { glow: true });
  });
  return (t) => {
    const tip = Math.sin(t * 0.9) * 0.16;
    beam.rotation.z = tip;
    pans.forEach((p, i) => {
      const s = i ? 1 : -1;
      p.position.set(s * Math.cos(tip) * 2.1, 3.7 + s * Math.sin(tip) * 2.1, 0);
    });
    gavel.rotation.z = -Math.max(0, Math.sin(t * 2.2)) * 0.6;
    bubble.position.y = 1.6 + Math.sin(t * 1.4) * 0.15;
  };
};

// "Setu" means bridge: hearts cross from those who give to those who need.
const bridge: Machine = ({ k, part }) => {
  const rise = (x: number) => 1.5 + Math.cos((x / 3.6) * (Math.PI / 2)) * 0.8;
  for (const s of [-1, 1]) {
    k.box(s * 3.7, 0, 0, 1.5, 1.5, 2.4, C.slate).box(s * 3.7, 1.5, 0, 1.6, 0.14, 2.5, C.green);
    for (const z of [-0.95, 0.95]) {
      k.box(s * 1.9, 0, z, 0.26, 4.6, 0.26, C.rose);
      k.rod([s * 1.9, 4.5, z], [s * 3.9, 1.6, z], 0.04, C.white);
    }
    k.box(s * 1.9, 4.1, 0, 0.22, 0.22, 2, C.rose);
  }
  for (let x = -3; x <= 3.01; x += 0.5) k.box(x, rise(x) - 0.14, 0, 0.46, 0.14, 1.7, C.cream);
  for (const z of [-0.95, 0.95]) {
    let last: P3 = [-1.9, 4.5, z];
    for (let x = -1.43; x <= 1.91; x += 0.475) {
      const next: P3 = [x, 2.9 + (x / 1.9) ** 2 * 1.6, z];
      k.rod(last, next, 0.04, C.white).rod(next, [x, rise(x), z], 0.02, C.pale);
      last = next;
    }
  }
  for (let i = 0; i < 5; i++) k.ring(i * 1.1 - 2.2, 0.06, 0.4 * (i % 2), 0.5, 0.04, C.sky, { rot: [Math.PI / 2, 0, 0] });
  const people: [number, string][] = [[-3.9, C.teal], [-3.4, C.violet], [3.5, C.amber], [4, C.sky]];
  people.forEach(([x, c]) => k.tube(x, 1.64, 0.5, 0.2, 0.55, c, { top: 0.6 }).ball(x, 2.38, 0.5, 0.19, C.cream));
  const r = 0.34;
  const hearts = [C.rose, C.red, C.amber, C.violet].map((c) =>
    part(0, 0, 0, (p) =>
      p.cut(0, 0, 0, 0.16, c, (s) => {
        s.moveTo(0, -r);
        s.bezierCurveTo(-r * 1.6, r * 0.1, -r * 0.9, r * 1.15, 0, r * 0.45);
        s.bezierCurveTo(r * 0.9, r * 1.15, r * 1.6, r * 0.1, 0, -r);
      }),
    ),
  );
  return (t) =>
    hearts.forEach((h, i) => {
      const p = loop(t, 7, i / 4);
      const x = -3.2 + p * 6.4;
      h.position.set(x, rise(x) + 0.65 + Math.abs(Math.sin(t * 3 + i)) * 0.2, 0);
      h.rotation.y = t + i;
      h.scale.setScalar(inOut(p));
    });
};

// A robot writing reports and posting them.
const robot: Machine = ({ k, part }) => {
  for (const x of [-2, 2]) k.box(x, 0, 1.3, 0.2, 1.35, 1.2, C.wood);
  k.box(0, 1.35, 1.3, 4.6, 0.16, 1.6, C.wood);
  k.box(0, 1.51, 1.75, 1.6, 0.06, 0.6, C.slate).box(-1.6, 1.51, 1.2, 0.8, 0.4, 0.9, C.white).box(-1.6, 1.91, 1.2, 0.7, 0.04, 0.8, C.teal);
  k.box(0, 1.1, -0.5, 1.9, 1.9, 1.3, C.white).box(0, 1.7, 0.16, 1, 0.8, 0.1, C.ink).box(0, 2, 0.22, 0.6, 0.1, 0.06, C.teal, { glow: true });
  k.tube(0, 3, -0.5, 0.25, 0.3, C.slate).tube(0, 0, -0.5, 0.75, 1.1, C.slate, { top: 0.7 });
  const head = part(0, 3.25, -0.5, (p) => {
    p.box(0, 0, 0, 2.1, 1.45, 1.5, C.white).box(0, 0.25, 0.72, 1.7, 0.95, 0.12, C.night);
    for (const x of [-0.42, 0.42]) p.ball(x, 0.75, 0.79, 0.17, C.teal, { glow: true });
    p.ring(0, 0.5, 0.79, 0.2, 0.03, C.teal, { arc: Math.PI, rot: [0, 0, Math.PI], glow: true });
    for (const x of [-1.1, 1.1]) p.tube(x, 0.7, 0, 0.3, 0.16, C.violet, { rot: [0, 0, x > 0 ? -1.57 : 1.57] });
    p.tube(0, 1.45, 0, 0.05, 0.5, C.slate).ball(0, 2.02, 0, 0.16, C.rose, { glow: true });
  });
  const arms = [-1, 1].map((s) =>
    part(s * 1.1, 2.6, -0.4, (p) =>
      p.ball(0, 0, 0, 0.28, C.violet).rod([0, 0, 0], [s * 0.25, -0.7, 0.8], 0.15, C.pale)
        .rod([s * 0.25, -0.7, 0.8], [-s * 0.45, -0.85, 2], 0.13, C.pale).ball(-s * 0.45, -0.85, 2, 0.22, C.white),
    ),
  );
  const mail = [0, 1, 2, 3].map(() =>
    part(0, 0, 0, (p) => {
      p.box(0, -0.28, 0, 0.95, 0.6, 0.07, C.white);
      for (const s of [-1, 1]) p.rod([s * 0.44, 0.28, 0.05], [0, 0, 0.05], 0.025, C.rose);
    }),
  );
  return (t) => {
    head.rotation.set(Math.sin(t * 0.9) * 0.06, Math.sin(t * 0.6) * 0.3, 0);
    arms.forEach((a, i) => (a.rotation.x = Math.sin(t * 9 + i * 3) * 0.06));
    mail.forEach((m, i) => {
      const p = loop(t, 6, i / 4);
      const a = p * 5 + 0.3;
      m.position.set(Math.cos(a) * (1.8 + p * 2.6), 2 + p * 4, Math.sin(a) * (1.5 + p * 2));
      m.rotation.set(0.2, -a + 1, 0.2);
      m.scale.setScalar(inOut(p));
    });
  };
};

// An ambulance on its round between the hospital and the people waiting.
const ambulance: Machine = ({ k, part }) => {
  const W = 3.1;
  const D = 2.2;
  for (const z of [-D, D]) k.box(0, 0, z, W * 2 + 1, 0.08, 1, C.ink);
  for (const x of [-W, W]) k.box(x, 0, 0, 1, 0.08, D * 2 + 1, C.ink);
  for (let x = -2.4; x <= 2.5; x += 0.8) for (const z of [-D, D]) k.box(x, 0.06, z, 0.4, 0.04, 0.07, C.white);
  k.box(-0.6, 0, -0.2, 2.2, 2.6, 1.9, C.white).box(-0.6, 2.6, -0.2, 1.6, 0.3, 1.3, C.pale).box(1.05, 0, 0, 1.2, 1.4, 1.5, C.pale);
  windows(k, -0.6, -0.2, 2.2, 1.7, 1.9, "#bfe8ff", 8);
  for (const [w, h] of [[0.85, 0.28], [0.28, 0.85]]) k.box(-0.6, 2.12 - h / 2, 0.78, w, h, 0.08, C.red, { glow: true });
  k.box(1.05, 0, 0.78, 0.6, 0.9, 0.06, C.teal, { glow: true });
  const waiting: [number, number, string][] = [[4, 1.5, C.red], [-4.1, 1.2, C.amber], [-2.4, -3.3, C.teal], [2.5, -3.3, C.amber]];
  const calls = waiting.map(([x, z, c]) =>
    part(x, 1, z, (p) => p.ball(0, 0, 0, 0.3, c).tube(0, -0.8, 0, 0.02, 0.8, c, { top: 11 }).ball(0, 0, 0.22, 0.11, C.white)),
  );
  const van = part(0, 0.08, 0, (p) => {
    p.box(0, 0.2, -0.15, 0.95, 0.95, 1.3, C.white).box(0, 0.2, 0.75, 0.9, 0.6, 0.6, C.white).box(0, 0.62, 0.62, 0.8, 0.36, 0.4, C.ink);
    for (const s of [-1, 1]) {
      p.box(s * 0.48, 0.55, -0.15, 0.04, 0.16, 1.2, C.red);
      for (const z of [-0.5, 0.65]) p.tube(s * 0.4, 0.2, z, 0.2, 0.16, C.night, { rot: [0, 0, -s * 1.57] });
    }
  });
  const lamps = [C.red, C.sky].map((c, i) => {
    const l = part(0, 0, 0, (p) => p.ball(0, 0, 0, 0.14, c, { glow: true }));
    van.add(l);
    l.position.set(i ? 0.25 : -0.25, 1.22, 0.2);
    return l;
  });
  // drive round the block; averaging two points on the road rounds the corners
  const total = (W + D) * 4;
  const road = (s: number) => {
    s = ((s % total) + total) % total;
    if (s < W * 2) return [-W + s, D];
    if ((s -= W * 2) < D * 2) return [W, D - s];
    if ((s -= D * 2) < W * 2) return [W - s, -D];
    return [-W, -D + (s - W * 2)];
  };
  return (t) => {
    const [a, b] = [road(t * 1.7 - 0.45), road(t * 1.7 + 0.45)];
    van.position.set((a[0] + b[0]) / 2, 0.08, (a[1] + b[1]) / 2);
    van.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    lamps.forEach((l, i) => l.scale.setScalar(Math.sin(t * 9) * (i ? 1 : -1) > 0 ? 1.25 : 0.5));
    calls.forEach((c, i) => (c.position.y = 1 + Math.abs(Math.sin(t * 2 + i)) * 0.3));
  };
};

// Server racks behind a shield that bugs keep bouncing off.
const shield: Machine = ({ k, part }) => {
  for (const x of [-2, 0, 2]) {
    k.box(x, 0, -1.4, 1.7, 3.8, 1.5, C.ink);
    for (let u = 0; u < 7; u++) {
      k.box(x, 0.25 + u * 0.49, -0.66, 1.4, 0.36, 0.1, C.slate);
      k.box(x - 0.5, 0.38 + u * 0.49, -0.6, 0.12, 0.1, 0.05, u % 3 ? C.teal : C.amber, { glow: true });
      k.box(x + 0.25, 0.4 + u * 0.49, -0.6, 0.6, 0.05, 0.05, C.violet, { glow: true });
    }
  }
  const plate = (p: Kit, r: number, d: number, z: number, c: string) =>
    p.cut(0, 0, z, d, c, (s) => {
      s.moveTo(0, r * 1.15);
      s.quadraticCurveTo(r * 0.5, r * 0.85, r * 0.92, r * 0.8);
      s.quadraticCurveTo(r, -r * 0.4, 0, -r * 1.2);
      s.quadraticCurveTo(-r, -r * 0.4, -r * 0.92, r * 0.8);
      s.quadraticCurveTo(-r * 0.5, r * 0.85, 0, r * 1.15);
    });
  const guard = part(0, 2.2, 1.6, (p) => {
    plate(p, 1.75, 0.2, 0, C.white);
    plate(p, 1.45, 0.16, 0.16, C.violet);
    p.box(0, -0.65, 0.36, 1, 0.8, 0.24, C.amber).ring(0, 0.15, 0.36, 0.33, 0.09, C.white, { arc: Math.PI }).ball(0, -0.2, 0.5, 0.11, C.ink);
  });
  const bugs = [0, 1, 2, 3, 4].map(() =>
    part(0, 0, 0, (p) => {
      p.ball(0, 0, 0, 0.3, C.red, { sy: 0.75 }).ball(0, 0.02, 0.28, 0.17, C.night);
      for (const s of [-1, 1]) for (const z of [-0.16, 0, 0.16]) p.rod([s * 0.2, 0, z], [s * 0.48, -0.18, z * 1.6], 0.025, C.night);
    }),
  );
  return (t) => {
    guard.rotation.y = Math.sin(t * 0.8) * 0.12;
    bugs.forEach((b, i) => {
      const p = loop(t, 3.2, i * 0.21);
      const a = (i - 2) * 0.42;
      // fly in, hit the shield, get thrown back
      const d = p < 0.5 ? 5.4 - p * 6.2 : 2.3 + (p - 0.5) * 6.8;
      b.position.set(Math.sin(a) * d * 1.1, 2 + Math.sin(i * 2.4) + Math.max(0, p - 0.5) * 2, 0.4 + Math.cos(a) * d * 0.75);
      b.rotation.set(p > 0.5 ? p * 14 : 0, a + Math.PI, 0);
      b.scale.setScalar(inOut(p));
    });
  };
};

// Claims wired to their evidence, checked by a magnifying glass.
const evidence: Machine = ({ k, part }) => {
  const at: P3[] = [[0, 2.9, 0], [-2.2, 4.1, -0.5], [2.1, 4.3, -0.3], [-2.7, 2, 0.5], [2.8, 2.3, 0.4], [-0.7, 4.9, -0.7], [0.9, 1.4, 0.9]];
  const tone = [C.violet, C.teal, C.amber, C.rose, C.teal, C.sky, C.green];
  at.forEach((p, i) => {
    k.ball(...p, i ? 0.36 : 0.62, tone[i]);
    if (i) k.rod(at[0], p, 0.05, C.white);
  });
  k.rod(at[1], at[5], 0.03, C.pale).rod(at[2], at[4], 0.03, C.pale).rod(at[3], at[6], 0.03, C.pale);
  k.box(-0.2, 0, -0.4, 3.4, 0.2, 2.4, C.violet).box(-0.2, 0.2, -0.4, 3.2, 0.3, 2.2, C.cream).box(-0.2, 0.5, -0.4, 3.4, 0.14, 2.4, C.violet);
  k.ring(-0.2, 0.68, -0.4, 0.55, 0.05, C.amber, { rot: [Math.PI / 2, 0, 0] });
  for (const [x, z, turn] of [[-3.3, 2, 0.3], [3.1, 2.3, -0.4]])
    k.at(x, 0, z, turn, 1, () => {
      k.box(0, 0, 0, 1.3, 0.08, 1.7, C.white);
      for (let i = 0; i < 4; i++) k.box(0, 0.06, -0.5 + i * 0.32, 0.9, 0.05, 0.09, i ? C.pale : C.rose);
    });
  const glass = part(0, 0, 0, (p) => {
    p.ring(0, 0, 0, 0.85, 0.12, C.white).rod([0.62, -0.62, 0], [1.6, -1.6, 0], 0.15, C.rose);
    p.ring(0, 0, 0, 0.68, 0.025, C.teal, { glow: true });
  });
  const stops = at.map((p) => new THREE.Vector3(...p));
  return (t) => {
    // rest on one source, then glide to the next
    const n = t / 2.2;
    const i = Math.floor(n) % stops.length;
    glass.position.lerpVectors(stops[i], stops[(i + 1) % stops.length], THREE.MathUtils.smoothstep(n % 1, 0.6, 1));
    glass.position.z += 1.1;
  };
};

// The cake designer's cake, on a slowly turning stand.
const cake: Machine = ({ k, part }) => {
  k.lathe(0, 0, 0, [[0.01, 0], [1.5, 0], [1.2, 0.2], [0.35, 0.45], [0.3, 1], [0.01, 1]], C.white);
  const layers: [number, number, number, string, string][] = [[1, 2.35, 1.15, C.cream, C.rose], [2.15, 1.7, 1, "#ffd3e2", C.white], [3.15, 1.05, 0.85, C.cream, C.cocoa]];
  const stand = part(0, 0, 0, (p) => {
    p.tube(0, 0.88, 0, 2.75, 0.14, C.white);
    layers.forEach(([y, r, h, body, ice]) => {
      p.tube(0, y, 0, r, h, body, { n: 48 }).tube(0, y + h - 0.12, 0, r + 0.06, 0.18, ice, { n: 48 });
      spin(Math.round(r * 9), (a, i) => {
        const len = 0.22 + ((i * 7) % 5) * 0.09;
        p.ball(Math.cos(a) * (r + 0.01), y + h - 0.12 - len / 2, Math.sin(a) * (r + 0.01), 0.12, ice, { sy: 1 + len * 3 });
        p.ball(Math.cos(a) * (r + 0.05), y + 0.08, Math.sin(a) * (r + 0.05), 0.11, C.white);
      });
    });
    spin(8, (a) => p.ball(Math.cos(a) * 2.02, 2.3, Math.sin(a) * 2.02, 0.17, C.red));
    spin(6, (a) => p.ball(Math.cos(a) * 1.36, 3.28, Math.sin(a) * 1.36, 0.15, C.red));
    spin(5, (a, i) => p.tube(Math.cos(a) * 0.6, 4.05, Math.sin(a) * 0.6, 0.06, 0.6, [C.teal, C.rose, C.amber, C.violet, C.sky][i]));
  });
  const flames = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * TAU;
    const f = part(0, 0, 0, (p) => p.ball(0, 0.12, 0, 0.09, C.amber, { sy: 2, glow: true }));
    stand.add(f);
    f.position.set(Math.cos(a) * 0.6, 4.68, Math.sin(a) * 0.6);
    return f;
  });
  const buns: [number, number, string][] = [[-3.5, 1.8, C.rose], [3.4, 2.1, C.amber], [3.8, -0.9, C.violet]];
  buns.forEach(([x, z, c]) => k.tube(x, 0, z, 0.32, 0.45, C.cocoa, { top: 1.35 }).ball(x, 0.55, z, 0.46, c, { sy: 0.85 }).ball(x, 0.98, z, 0.12, C.red));
  return (t) => {
    stand.rotation.y = t * 0.25;
    flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 11 + i * 2) * 0.25, 1));
  };
};

// Breadth-first search, lighting the tree one node at a time.
const search: Machine = ({ k, part }) => {
  const nodes: P3[] = [];
  for (let d = 0; d < 4; d++)
    for (let i = 0; i < 2 ** d; i++) {
      const x = ((i + 0.5) / 2 ** d - 0.5) * 8;
      nodes.push([x, 5.3 - d * 1.5, Math.sin(x * 0.7) * 0.7 + (d === 3 ? (i % 2) * 0.7 - 0.35 : 0)]);
    }
  nodes.forEach((p, i) => {
    k.ball(...p, 0.3, C.slate);
    if (i) k.rod(nodes[(i - 1) >> 1], p, 0.045, C.pale);
  });
  const goal = 12;
  k.ring(...nodes[goal], 0.5, 0.05, C.amber, { glow: true });
  const lights = nodes.map((p, i) => part(...p, (l) => l.ball(0, 0, 0, 0.36, i === goal ? C.amber : C.teal, { glow: true })));
  const agent = part(0, 0, 0, (p) => p.ring(0, 0, 0, 0.58, 0.07, C.rose, { glow: true }));
  const spots = nodes.map((p) => new THREE.Vector3(...p));
  return (t) => {
    const n = loop(t, 11) * 17;
    lights.forEach((l, i) => l.scale.setScalar(i <= goal ? THREE.MathUtils.clamp((n - i) * 4, 0.001, 1) : 0.001));
    const i = Math.min(Math.floor(n), goal);
    agent.position.lerpVectors(spots[i], spots[Math.min(i + 1, goal)], i < goal ? THREE.MathUtils.smoothstep(n - i, 0.4, 1) : 0);
    agent.rotation.y = t * 2;
  };
};

/* ---------- the rest of the page ---------- */

// Offices joined by a network, with traffic moving between the roofs.
const office: Machine = ({ k, part }) => {
  const blocks: [number, number, number, number, number, string][] = [
    [0, -0.6, 2, 5, 1.9, C.white], [-2.6, 0.2, 1.7, 3.4, 1.7, C.violet], [2.5, 0.4, 1.8, 2.7, 1.7, C.teal], [-1.2, -3, 1.6, 2.4, 1.2, C.pale], [2.2, -2.6, 1.5, 3.8, 1.3, C.slate],
  ];
  blocks.forEach(([x, z, w, h, d, c], i) => {
    k.box(x, 0, z, w, h, d, c).box(x, h, z, w * 0.7, 0.16, d * 0.7, C.pale);
    windows(k, x, z, w, h, d, i === 1 || i === 2 ? C.white : C.amber, i + 4);
  });
  k.tube(0, 5.1, -0.6, 0.06, 1.1, C.slate).ball(0, 6.25, -0.6, 0.14, C.rose, { glow: true });
  tree(k, -3.6, 2.2);
  tree(k, 3.7, 2.1, 0.9);
  tree(k, 0.8, 2.9, 0.8);
  tree(k, -1.2, 2.6, 0.9);
  const roofs = blocks.map(([x, z, , h]) => new THREE.Vector3(x, h + 0.3, z));
  const lines = [[0, 1], [0, 2], [1, 3], [2, 4], [0, 4]].map(([a, b]) => {
    const mid = roofs[a].clone().lerp(roofs[b], 0.5).setY(Math.max(roofs[a].y, roofs[b].y) + 1);
    const curve = new THREE.QuadraticBezierCurve3(roofs[a], mid, roofs[b]);
    k.add(new THREE.TubeGeometry(curve, 20, 0.03, 5), 0, 0, 0, C.sky, { glow: true });
    return { curve, dot: part(0, 0, 0, (p) => p.ball(0, 0, 0, 0.14, C.rose, { glow: true })) };
  });
  const rings = [0, 1, 2].map(() => part(0, 6.25, -0.6, (p) => p.ring(0, 0, 0, 1, 0.025, C.rose, { rot: [Math.PI / 2, 0, 0], glow: true })));
  return (t) => {
    lines.forEach(({ curve, dot }, i) => curve.getPoint(loop(t, 2.6, i * 0.23), dot.position));
    rings.forEach((r, i) => r.scale.setScalar(Math.sin(loop(t, 3, i / 3) * Math.PI) * 1.6 + 0.001));
  };
};

// A camera that has just taken a picture of me.
const camera: Machine = ({ k, part, grow }) => {
  k.box(0, 0.5, 0, 4.4, 2.9, 1.6, C.white).box(0, 1, 0.02, 4.46, 1.5, 1.62, C.ink).box(0, 3.4, 0, 1.7, 0.6, 1.3, C.white);
  k.box(0, 3.5, 0.66, 1, 0.36, 0.06, C.sky, { glow: true }).tube(-1.6, 3.4, 0, 0.3, 0.24, C.rose).tube(1.5, 3.4, 0, 0.42, 0.3, C.slate);
  const lens: [number, number, string][] = [[1.3, 0.7, C.slate], [1.12, 1.3, C.ink], [1.2, 1.55, C.teal], [0.95, 1.6, C.night], [0.55, 1.63, C.violet]];
  lens.forEach(([r, d, c]) => k.tube(0, 1.75, 0.6, r, d, c, { rot: [Math.PI / 2, 0, 0] }));
  k.ball(0.35, 2.1, 2.25, 0.12, C.white, { glow: true });
  spin(3, (a) => k.rod([0, 0.5, 0], [Math.cos(a + 0.5) * 1.6, 0, Math.sin(a + 0.5) * 1.3], 0.1, C.slate));
  const map = new THREE.TextureLoader().load("/images/me/casual.webp", (tex) => {
    const img = tex.image as HTMLImageElement;
    const tall = img.height / img.width;
    tex.repeat.set(Math.min(1, tall), Math.min(1, 1 / tall));
    tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) * 0.75);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  const prints = [[-3.4, 2.9, 1.2, 0.5], [3.5, 2.3, 1.3, -0.5]].map(([x, y, z, turn]) => {
    const frame = part(x, y, z, (p) => p.box(0, -1.1, 0, 1.9, 2.3, 0.08, C.white));
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    photo.position.set(0, 0.2, 0.06);
    frame.add(photo);
    frame.rotation.y = turn;
    return { frame, photo, y };
  });
  return (t) =>
    prints.forEach(({ frame, photo, y }, i) => {
      frame.position.y = y + Math.sin(t * 1.1 + i * 2) * 0.2;
      frame.rotation.z = Math.sin(t * 0.8 + i) * 0.08;
      photo.visible = grow.value > 0.97;
    });
};

// The trophy shelf: two first places, a debugged bug and a NASA rocket.
const trophies: Machine = ({ k, part }) => {
  k.box(0, 0, 0, 2.2, 1.3, 2, C.white).box(-2.3, 0, 0.1, 2, 0.85, 1.8, C.violet).box(2.3, 0, 0.1, 2, 0.6, 1.8, C.teal);
  const cup = (p: Kit, s: number) => {
    const o: [number, number][] = [[0.01, 0], [0.7, 0], [0.7, 0.25], [0.3, 0.4], [0.16, 0.8], [0.3, 1.1], [0.85, 1.6], [1, 2.6], [0.92, 2.6], [0.75, 1.7], [0.01, 1.3]];
    p.lathe(0, 0, 0, o.map(([a, b]) => [a * s, b * s]), C.amber);
    for (const q of [-1, 1]) p.ring(q * 0.98 * s, 2 * s, 0, 0.42 * s, 0.08 * s, C.amber);
  };
  const main = part(0, 1.3, 0, (p) => cup(p, 1.05));
  const second = part(-2.3, 0.85, 0.1, (p) => cup(p, 0.65));
  const bug = part(2.3, 1.15, 0.1, (p) => {
    p.ball(0, 0, 0, 0.6, C.red, { sy: 0.75 }).ball(0, 0, 0.55, 0.32, C.night).box(0, 0.3, -0.05, 0.05, 0.18, 0.9, C.night);
    for (const s of [-1, 1]) for (const z of [-0.3, 0, 0.3]) p.rod([s * 0.4, 0, z], [s * 0.95, -0.42, z * 1.6], 0.05, C.night);
  });
  const rocket = part(0, 0, 0, (p) => {
    p.lathe(0, -1, 0, [[0.01, 0], [0.34, 0], [0.44, 0.7], [0.36, 1.5], [0.01, 2.2]], C.white).ring(0, 0.3, 0.4, 0.15, 0.05, C.sky);
    spin(3, (a) => p.box(Math.cos(a) * 0.5, -1.15, Math.sin(a) * 0.5, 0.4, 0.8, 0.08, C.rose, { rot: [0, -a, 0] }));
    p.tube(0, -1.1, 0, 0.26, 0.9, C.amber, { top: 0, rot: [Math.PI, 0, 0], glow: true });
  });
  const ribbon = [C.teal, C.rose, C.amber, C.violet, C.sky];
  const confetti = Array.from({ length: 14 }, (_, i) => part(0, 0, 0, (p) => p.box(0, 0, 0, 0.18, 0.18, 0.03, ribbon[i % 5])));
  return (t) => {
    main.rotation.y = t * 0.5;
    second.rotation.y = -t * 0.4;
    bug.rotation.y = Math.sin(t) * 0.5;
    const a = t * 0.8;
    rocket.position.set(Math.cos(a) * 4.1, 4.2 + Math.sin(a * 2) * 0.5, Math.sin(a) * 3);
    rocket.rotation.set(0, Math.PI - a, 0);
    rocket.rotateX(Math.PI / 2);
    confetti.forEach((c, i) => {
      const p = loop(t, 5, i / 14);
      c.position.set(Math.sin(i * 2.4) * 2.8, 6 - p * 5.6, Math.cos(i * 4.1) * 2);
      c.rotation.set(t * 2 + i, t * 1.4 + i, 0);
      c.scale.setScalar(inOut(p));
    });
  };
};

// Repositories as a skyline, still being built.
const skyline: Machine = ({ k, part }) => {
  const rnd = seeded(53);
  k.box(0, 0, 0, 7.4, 0.2, 5.4, C.ink);
  const tones = [C.amber, C.sky, C.teal];
  const tops: { g: THREE.Group; y: number }[] = [];
  for (let x = 0; x < 6; x++)
    for (let z = 0; z < 4; z++) {
      const c = tones[Math.floor(rnd() * 3)];
      const n = 1 + Math.round(rnd() ** 1.6 * 7);
      const [px, pz] = [(x - 2.5) * 1.18, (z - 1.5) * 1.22];
      for (let i = 0; i < n; i++) k.box(px, 0.2 + i * 0.5, pz, 0.9, 0.44, 0.9, i % 2 ? c : C.white);
      const y = 0.2 + n * 0.5;
      if (n > 2) tops.push({ y, g: part(px, y, pz, (p) => p.box(0, 0, 0, 0.9, 0.44, 0.9, c, { glow: true })) });
    }
  return (t) =>
    tops.forEach(({ g, y }, i) => {
      // a new block lands on each tower in turn
      const p = loop(t, 4, i * 0.17);
      g.position.y = y + (1 - Math.min(p * 2.5, 1)) ** 2 * 2.4;
      g.scale.setScalar(inOut(p));
    });
};

// A motherboard with data running along its traces.
const computer: Machine = ({ k, part }) => {
  k.box(0, 0, 0, 8, 0.22, 6, "#14594f");
  k.box(-0.4, 0.22, 0, 2.6, 0.2, 2.6, C.slate).box(-0.4, 0.42, 0, 1.9, 0.35, 1.9, C.white).box(-0.4, 0.77, 0, 1.1, 0.05, 1.1, C.teal, { glow: true });
  for (let i = -4; i <= 4; i++)
    for (const s of [-1, 1]) k.box(-0.4 + i * 0.27, 0.22, s * 1.42, 0.1, 0.14, 0.24, C.amber).box(-0.4 + s * 1.42, 0.22, i * 0.27, 0.24, 0.14, 0.1, C.amber);
  for (let i = 0; i < 3; i++) {
    k.box(1.9 + i * 0.6, 0.22, -0.5, 0.16, 1.5, 3.6, i % 2 ? C.rose : C.violet);
    for (let j = 0; j < 4; j++) k.box(1.82 + i * 0.6, 0.6, -1.7 + j * 0.8, 0.1, 0.7, 0.55, C.night);
  }
  for (let i = 0; i < 4; i++) k.tube(-3.4, 0.22, -2.2 + i * 0.75, 0.25, 0.75, C.sky).tube(-3.4, 0.97, -2.2 + i * 0.75, 0.25, 0.04, C.white);
  k.box(-2.4, 0.22, 2.3, 2, 0.4, 0.7, C.ink).box(0.4, 0.22, 2.4, 1.6, 0.25, 0.6, C.night).box(2.6, 0.22, 2.3, 1.4, 0.6, 0.8, C.pale);
  k.box(-0.6, 0.22, -2.5, 3.2, 1.2, 0.7, C.ink);
  const fans = [-1.4, 0.2].map((x) => {
    k.ring(x, 0.85, -2.1, 0.5, 0.06, C.white);
    return part(x, 0.85, -2.1, (p) => spin(6, (a) => p.add(new THREE.BoxGeometry(0.18, 0.42, 0.04).translate(0, 0.24, 0), 0, 0, 0, C.teal, { rot: [0, 0, a] })));
  });
  const traces: [number, number][][] = [
    [[-0.4, 1.3], [-0.4, 1.8], [-2.4, 1.8], [-2.4, 2.1]], [[0, 1.3], [0, 1.9], [0.4, 1.9], [0.4, 2.2]], [[0.9, 0.6], [1.4, 0.6], [1.4, 1.7], [2.6, 1.7], [2.6, 2]],
    [[-1.7, 0.2], [-2.6, 0.2], [-2.6, -0.8], [-3.2, -0.8]], [[-1.7, -0.4], [-2.4, -0.4], [-2.4, -2], [-3.2, -2]], [[0.9, -0.4], [1.8, -0.4]],
  ];
  const pulses = traces.map((path) => {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    path.slice(1).forEach((b, i) => {
      const a = path[i];
      k.rod([a[0], 0.25, a[1]], [b[0], 0.25, b[1]], 0.035, C.teal, { glow: true });
      curve.add(new THREE.LineCurve3(new THREE.Vector3(a[0], 0.3, a[1]), new THREE.Vector3(b[0], 0.3, b[1])));
    });
    return { curve, dot: part(0, 0, 0, (p) => p.ball(0, 0, 0, 0.12, C.white, { glow: true })) };
  });
  const core = part(-0.4, 1.9, 0, (p) =>
    p.ring(0, 0, 0, 0.8, 0.04, C.teal, { glow: true }).ring(0, 0, 0, 0.6, 0.04, C.rose, { rot: [Math.PI / 2, 0, 0], glow: true }).ball(0, 0, 0, 0.3, C.violet, { glow: true }),
  );
  return (t) => {
    fans.forEach((f) => (f.rotation.z = t * 6));
    pulses.forEach(({ curve, dot }, i) => {
      const p = curve.getPointAt(loop(t, 1.8, i * 0.3));
      if (p) dot.position.copy(p);
    });
    core.rotation.set(t * 0.6, t * 0.9, 0);
    core.position.y = 2 + Math.sin(t * 1.3) * 0.15;
  };
};

// A postbox with the flag up, and messages already on their way.
const postbox: Machine = ({ k, part }) => {
  k.box(0, 0, 0, 0.5, 2, 0.5, C.wood).box(0, 0, 0, 1.4, 0.16, 1.4, C.slate);
  const arch = (w: number, h: number) => (s: THREE.Shape) => {
    s.moveTo(-w, 0);
    s.lineTo(-w, h);
    s.absarc(0, h, w, Math.PI, 0, true);
    s.lineTo(w, 0);
    s.lineTo(-w, 0);
  };
  k.cut(0, 2, 0, 3, C.rose, arch(1, 1)).cut(0, 2.12, 1.55, 0.08, C.night, arch(0.82, 0.9));
  k.box(0, 1.86, 2.15, 1.8, 0.1, 1.2, C.rose).box(-0.1, 2.02, 1.5, 1.2, 0.8, 0.3, C.white, { rot: [0, 0, 0.1] }).box(0.2, 2.02, 1.7, 1.1, 0.7, 0.08, C.cream, { rot: [0, 0, -0.12] });
  const flag = part(1.08, 2.9, -0.4, (p) => p.box(0, 0, 0, 0.1, 1.5, 0.14, C.amber).box(0, 1.05, 0.35, 0.1, 0.5, 0.7, C.amber));
  k.tube(-3, 0, -1, 0.7, 0.4, C.slate).tube(-3, 0.4, -1, 0.14, 1.5, C.pale);
  const dish = part(-3, 2, -1, (p) => {
    p.lathe(0, 0, 0, [[0.01, 0], [0.6, 0.12], [1.1, 0.45], [1.4, 0.95], [1.32, 0.95], [1.02, 0.52], [0.55, 0.22], [0.01, 0.1]], C.white, { rot: [1, 0, 0] });
    p.rod([0, 0, 0], [0, 0.75, 1.15], 0.05, C.slate).ball(0, 0.75, 1.15, 0.14, C.teal, { glow: true });
  });
  tree(k, 3.1, -1.6, 1.2);
  tree(k, 3.9, -0.3, 0.8);
  const planes = [C.white, C.teal, C.white, C.amber].map((c) =>
    part(0, 0, 0, (p) => {
      for (const s of [-1, 1]) {
        const g = new THREE.BufferGeometry();
        const v = [0, 0, 1.1, s * 0.75, 0.16, -0.7, 0, 0, -0.7, 0, 0, 1.1, 0, 0, -0.7, 0, -0.35, -0.7];
        g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        g.computeVertexNormals();
        p.add(g, 0, 0, 0, c);
      }
    }),
  );
  const next = new THREE.Vector3();
  const way = (p: number, i: number, out: THREE.Vector3) => {
    const a = p * 6 + i * 1.6;
    return out.set(Math.sin(a) * (0.6 + p * 4.2), 3 + p * 3.6 + Math.sin(a * 1.5) * 0.3, 1.2 + Math.cos(a) * (0.5 + p * 2.6));
  };
  return (t) => {
    flag.rotation.x = Math.sin(t * 2) * 0.06;
    dish.rotation.y = Math.sin(t * 0.5) * 0.8;
    planes.forEach((g, i) => {
      const p = loop(t, 9, i / 4);
      way(p, i, g.position);
      g.lookAt(g.parent!.localToWorld(way(p + 0.01, i, next)));
      g.scale.setScalar(inOut(p));
    });
  };
};

const machines: Record<string, { make: Machine; accent: string }> = {
  career: { make: office, accent: C.teal },
  meet: { make: camera, accent: C.violet },
  wins: { make: trophies, accent: C.amber },
  "Know About India": { make: india, accent: C.sky },
  "Smart Energy Monitoring System": { make: energy, accent: C.teal },
  "Campus Resources": { make: campus, accent: C.violet },
  "Hojai Food Pvt Ltd": { make: mill, accent: C.amber },
  "SDG Registration & ID Generator": { make: cards, accent: C.rose },
  "Legal Saathi": { make: legal, accent: C.violet },
  "Seva Setu": { make: bridge, accent: C.rose },
  "Aura AI": { make: robot, accent: C.teal },
  "GoldenHour Router": { make: ambulance, accent: C.red },
  "OWASP AI Security POC": { make: shield, accent: C.violet },
  "ProofPilot AI": { make: evidence, accent: C.sky },
  "Maitri — Homemade with Love": { make: cake, accent: C.rose },
  "Search Agent Visualizer": { make: search, accent: C.teal },
  github: { make: skyline, accent: C.sky },
  tech: { make: computer, accent: C.teal },
  contact: { make: postbox, accent: C.rose },
};

/** A project without its own machine still gets a place to visit. */
export const machineFor = (id: string) => machines[id] ?? machines.github;
