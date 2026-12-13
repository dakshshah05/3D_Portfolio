import * as THREE from "three";

/**
 * Daksh's hair, built procedurally to replace the stock cap:
 * a thin shell fitted to the skull, with a natural hairline that sinks into the
 * skin, short tapered sides, and a quiff swept up and to one side at the front.
 * The mesh is parented to the head bone so it follows every head movement.
 */

const strandTexture = () => {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0f0906";
  ctx.fillRect(0, 0, w, h);
  // thousands of fine, slightly wavy strands running front (top of map) to back
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * w;
    const len = h * (0.25 + Math.random() * 0.6);
    const y0 = Math.random() * (h - len * 0.6);
    const l = 6 + Math.random() * 20;
    ctx.strokeStyle = `hsla(${22 + Math.random() * 10}, ${20 + Math.random() * 25}%, ${l}%, ${
      0.25 + Math.random() * 0.45
    })`;
    ctx.lineWidth = 0.6 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    const bend = (Math.random() - 0.3) * 40;
    ctx.bezierCurveTo(x + bend * 0.3, y0 + len * 0.33, x + bend * 0.8, y0 + len * 0.66, x + bend, y0 + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

const smooth = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export const addHair = (character: THREE.Object3D) => {
  const dome = character.getObjectByName("CAP001") as THREE.Mesh | undefined;
  const head = character.getObjectByName("spine006");
  if (!dome || !head) return;

  character.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(dome);
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());

  // Skull ellipsoid: the cap covered the top half, so its rim is near the equator.
  const center = new THREE.Vector3(mid.x, box.min.y + size.y * 0.12, mid.z - size.z * 0.02);
  const rx = size.x * 0.5 * 0.99;
  const ry = (box.max.y - center.y) * 0.97;
  const rz = size.z * 0.5 * 0.99;

  const U = 96; // around the head
  const V = 48; // crown -> hairline
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  // Trace the face mesh's open top edge (the cap used to hide it). For each
  // heading around the head we record how far down it reaches (phi) and how far
  // out it sits (r), so the hair edge lands exactly on it, wrapping the skin.
  const BINS = U;
  const edgePhi = new Array<number>(BINS).fill(NaN);
  const edgeR = new Array<number>(BINS).fill(NaN);
  const toPolar = (w: THREE.Vector3) => {
    const dx = (w.x - center.x) / rx;
    const dy = (w.y - center.y) / ry;
    const dz = (w.z - center.z) / rz;
    const r = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return { theta: Math.atan2(dx, dz), phi: Math.acos(THREE.MathUtils.clamp(dy / r, -1, 1)), r };
  };
  const face = character.getObjectByName("Face002") as THREE.SkinnedMesh | undefined;
  if (face?.geometry.index) {
    const idx = face.geometry.index.array;
    const count = new Map<number, number>();
    const nV = face.geometry.attributes.position.count;
    for (let t = 0; t < idx.length; t += 3) {
      for (let e = 0; e < 3; e++) {
        const a0 = idx[t + e];
        const b0 = idx[t + ((e + 1) % 3)];
        const key = Math.min(a0, b0) * nV + Math.max(a0, b0);
        count.set(key, (count.get(key) || 0) + 1);
      }
    }
    // group boundary edges into loops (union-find) and keep the topmost loop
    const parent = new Map<number, number>();
    const find = (x: number): number => {
      let r = x;
      while (parent.get(r) !== r) r = parent.get(r)!;
      parent.set(x, r);
      return r;
    };
    const union = (x: number, y: number) => {
      if (!parent.has(x)) parent.set(x, x);
      if (!parent.has(y)) parent.set(y, y);
      parent.set(find(x), find(y));
    };
    count.forEach((c, key) => {
      if (c === 1) union(Math.floor(key / nV), key % nV);
    });
    const tmp = new THREE.Vector3();
    const loops = new Map<number, { ys: number; n: number; pts: THREE.Vector3[] }>();
    parent.forEach((_, vi) => {
      face.getVertexPosition(vi, tmp);
      face.localToWorld(tmp);
      const root = find(vi);
      const L = loops.get(root) || { ys: 0, n: 0, pts: [] };
      L.ys += tmp.y;
      L.n++;
      L.pts.push(tmp.clone());
      loops.set(root, L);
    });
    let top: THREE.Vector3[] = [];
    let topY = -Infinity;
    loops.forEach((L) => {
      if (L.n > 12 && L.ys / L.n > topY) {
        topY = L.ys / L.n;
        top = L.pts;
      }
    });
    top.forEach((w) => {
      const pp = toPolar(w);
      const bin = Math.round(((pp.theta + Math.PI) / (Math.PI * 2)) * BINS) % BINS;
      if (isNaN(edgePhi[bin]) || pp.phi > edgePhi[bin]) {
        edgePhi[bin] = pp.phi;
        edgeR[bin] = pp.r;
      }
    });
  }
  // fill gaps by circular interpolation
  const fill = (arr: number[], fallback: number) => {
    const known = arr.map((v, i) => (isNaN(v) ? -1 : i)).filter((i) => i >= 0);
    if (!known.length) return arr.fill(fallback);
    for (let i = 0; i < BINS; i++) {
      if (!isNaN(arr[i])) continue;
      let l = i, r = i, dl = 0, dr = 0;
      while (isNaN(arr[(l + BINS) % BINS])) { l--; dl++; }
      while (isNaN(arr[r % BINS])) { r++; dr++; }
      const a1 = arr[(l + BINS) % BINS], b1 = arr[r % BINS];
      arr[i] = a1 + ((b1 - a1) * dl) / (dl + dr);
    }
    return arr;
  };
  fill(edgePhi, 1.6);
  fill(edgeR, 1.0);
  // light smoothing so the hairline is clean
  const smoothArr = (arr: number[]) =>
    arr.map((_, i) => (arr[(i - 2 + BINS) % BINS] + arr[(i - 1 + BINS) % BINS] * 2 + arr[i] * 3 + arr[(i + 1) % BINS] * 2 + arr[(i + 2) % BINS]) / 9);
  const ePhi = smoothArr(edgePhi);
  const eR = smoothArr(edgeR);

  for (let j = 0; j <= V; j++) {
    const v = j / V;
    for (let i = 0; i <= U; i++) {
      const u = i / U;
      const theta = u * Math.PI * 2 - Math.PI; // 0 = front (+z)
      const bin = i % BINS;
      // hair reaches a little past the traced edge to cover the painted strip
      const phiEdge = ePhi[bin] + 0.03;
      const phi = v * phiEdge;
      let k = 1.03;
      // quiff: lifted, swept to +x, kept on the top (no forelock)
      const dq = Math.pow((theta - 0.3) / 0.8, 2) + Math.pow((phi - 0.55) / 0.3, 2);
      k += 0.09 * Math.exp(-dq) * (1 - smooth(0.9, 1.25, phi));
      // general top volume
      k += 0.01 * Math.exp(-Math.pow(phi / 0.7, 2));
      const front = smooth(0.1, 0.8, Math.cos(theta));
      // front ridge: hair rises off the forehead and sweeps back (not a bowl fringe)
      k += 0.1 * front * Math.exp(-Math.pow((v - 0.8) / 0.11, 2));
      // side part on the left of the forehead, running back toward the crown
      k -= 0.035 * Math.exp(-Math.pow((theta + 0.6) / 0.05, 2)) * (1 - smooth(1.0, 1.4, phi)) * smooth(0.2, 0.6, v);
      // near the edge, hug the skin at the traced radius
      const hug = smooth(0.88, 1.0, v);
      k = k * (1 - hug) + eR[bin] * 1.025 * hug;
      const x = center.x + rx * Math.sin(phi) * Math.sin(theta) * k;
      const y = center.y + ry * Math.cos(phi) * k;
      const z = center.z + rz * Math.sin(phi) * Math.cos(theta) * k;
      positions.push(x, y, z);
      uvs.push(u * 3, v);
      // darken toward the hairline so it melts into the painted strip below
      const shade = 1 - 0.65 * smooth(0.75, 1.0, v);
      colors.push(shade, shade, shade);
    }
  }
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      const b = a + U + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const tex = strandTexture();
  tex.repeat.set(1, 1);
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: tex,
    bumpMap: tex,
    bumpScale: 1.5,
    roughness: 0.55,
    vertexColors: true,
    metalness: 0,
    side: THREE.FrontSide, // the tucked-in edge must not show its dark inside
  });
  const hair = new THREE.Mesh(geo, mat);
  hair.name = "DakshHair";
  hair.castShadow = true;

  // world space -> head bone space
  head.updateMatrixWorld(true);
  hair.applyMatrix4(new THREE.Matrix4().copy(head.matrixWorld).invert());
  head.add(hair);

  dome.visible = false;
  // the stock hair band under the cap would read as a headband: the shell replaces it
  const band = character.getObjectByName("Hair");
  if (band) band.visible = false;
};
