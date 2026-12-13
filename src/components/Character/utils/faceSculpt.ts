import * as THREE from "three";

/**
 * Reshapes the stock cartoon head toward Daksh's features by moving vertices
 * once at load time (bind pose, before skinning):
 *   - narrower, longer oval head with a tapered jaw and a slightly longer chin
 *   - smaller, closer-set ears
 *   - mouth narrowed and closed into a gentle smile (instead of the wide grimace)
 *   - upper eyelids lifted so the eyes read open and calm
 *   - flatter, straighter eyebrows
 * All head meshes share one rig space, so the same deformation keeps them aligned.
 */

const HEAD_MESHES = ["Face002", "Teeth001", "EYEs001", "Ear001", "Eyebrow", "Hair", "CAP001", "CAP002"];

const smooth = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const boxOf = (mesh: THREE.Mesh) => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!.clone();
};

export const sculptFace = (character: THREE.Object3D) => {
  const meshes: Record<string, THREE.Mesh> = {};
  character.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const key = m.name.replace(/\./g, "");
      // multi-primitive meshes come in as groups of meshes named <name>_1, <name>_2
      const base = key.replace(/_\d+$/, "");
      if (HEAD_MESHES.includes(base) && !meshes[key]) meshes[key] = m;
    }
  });
  const face = meshes["Face002"];
  const teeth = meshes["Teeth001"];
  const eyes = meshes["EYEs001"];
  if (!face || !teeth || !eyes) return;

  const faceBox = boxOf(face);
  const mouthBox = boxOf(teeth);
  const eyeBox = boxOf(eyes);

  const mouth = mouthBox.getCenter(new THREE.Vector3());
  const mouthHW = (mouthBox.max.x - mouthBox.min.x) / 2;
  const mouthHH = (mouthBox.max.y - mouthBox.min.y) / 2;
  const eyeY = (eyeBox.min.y + eyeBox.max.y) / 2;
  const eyeHH = (eyeBox.max.y - eyeBox.min.y) / 2;
  const eyeX = eyeBox.max.x * 0.5; // centre of each eye (|x|)
  const eyeHW = eyeBox.max.x * 0.5;
  const chinY = faceBox.min.y;
  const headCX = (faceBox.min.x + faceBox.max.x) / 2;
  const headCY = (faceBox.min.y + faceBox.max.y) / 2;
  const front = faceBox.min.z + (faceBox.max.z - faceBox.min.z) * 0.55;

  const p = new THREE.Vector3();

  const deform = (v: THREE.Vector3, isEar: boolean, isBrow: boolean, isFace: boolean) => {
    const x0 = v.x - headCX;
    const isFront = v.z > front - 0.4;

    // 1) mouth: narrower, closed into a soft smile
    if (isFront) {
      const u = x0 / (mouthHW * 1.3);
      const w0 = (v.y - mouth.y) / (mouthHH * 2.0);
      const r = Math.sqrt(u * u + w0 * w0);
      const w = 1 - smooth(0.55, 1.0, r);
      if (w > 0) {
        v.x = headCX + x0 * (1 - 0.32 * w);
        v.y = mouth.y + (v.y - mouth.y) * (1 - 0.58 * w) + 0.07 * w * u * u;
        v.z -= 0.05 * w; // lips sit a touch flatter
      }
    }

    // 2) open the eyes: lift the upper lids of the face mesh
    if (isFace && isFront) {
      const ux = (Math.abs(v.x - headCX) - eyeX) / (eyeHW * 1.15);
      const uy = (v.y - eyeY) / (eyeHH * 1.8);
      if (uy > 0 && uy < 1.2) {
        const w = (1 - smooth(0.6, 1.0, Math.abs(ux))) * (1 - smooth(0.7, 1.2, uy));
        v.y += 0.07 * w;
      }
    }

    // 3) oval head: taper the jaw below the eyes and lengthen the chin
    const t = THREE.MathUtils.clamp((eyeY - v.y) / (eyeY - chinY), 0, 1);
    const xs = 1 - 0.17 * Math.pow(t, 1.4);
    v.x = headCX + (v.x - headCX) * xs;
    v.y -= 0.1 * t * t;

    // 4) overall slimmer, slightly taller head
    v.x = headCX + (v.x - headCX) * 0.93;
    v.y = headCY + (v.y - headCY) * 1.03;

    // 4b) taller forehead / cranium: stretch everything above the brows upward
    const T = headCY + (eyeBox.max.y + 0.3 - headCY) * 1.03;
    if (v.y > T) v.y += (v.y - T) * 0.1;

    // 5) brows: a little thinner and flatter
    if (isBrow) {
      const browY = 13.64;
      v.y = browY + (v.y - browY) * 0.8;
    }

    // 6) smaller ears, pulled in toward the head
    if (isEar) {
      const side = Math.sign(v.x - headCX) || 1;
      const ec = new THREE.Vector3(headCX + side * 1.16, 13.15, 0.1);
      v.sub(ec).multiplyScalar(0.78).add(ec);
      v.x -= side * 0.1;
    }
  };

  Object.entries(meshes).forEach(([key, mesh]) => {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const isEar = key.startsWith("Ear");
    const isBrow = key.startsWith("Eyebrow");
    const isFace = key.startsWith("Face");
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      deform(p, isEar, isBrow, isFace);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    // the face's morph targets are relative offsets, so they stay valid
    pos.needsUpdate = true;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  });

  paintForehead(face, meshes["Eyebrow"]);
};

/**
 * The stock face texture has a dark hairline strip painted above the brows
 * (the cap used to hide it). Repaint every face triangle above the brows with
 * forehead skin so the new, higher hairline sits on skin.
 */
const paintForehead = (face: THREE.Mesh, brow?: THREE.Mesh) => {
  const mat = face.material as THREE.MeshStandardMaterial;
  const src = mat.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  const geo = face.geometry;
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!src || !src.width || !uv || !geo.index || !brow) return;

  brow.geometry.computeBoundingBox();
  const limit = brow.geometry.boundingBox!.max.y + 0.05;
  const pos = geo.attributes.position as THREE.BufferAttribute;

  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(src, 0, 0);

  // skin sample: the front-most face vertex just below the limit
  let best = -1;
  let bestZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < limit && y > limit - 0.12 && Math.abs(pos.getX(i)) < 0.15 && pos.getZ(i) > bestZ) {
      bestZ = pos.getZ(i);
      best = i;
    }
  }
  if (best < 0) return;
  const px = ctx.getImageData(
    Math.floor(uv.getX(best) * c.width),
    Math.floor(uv.getY(best) * c.height),
    1,
    1
  ).data;
  const skin = `rgb(${px[0]},${px[1]},${px[2]})`;

  ctx.fillStyle = skin;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  const idx = geo.index.array;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], d = idx[t + 2];
    // only triangles fully above the brows, and on the front half of the head
    if (pos.getY(a) < limit || pos.getY(b) < limit || pos.getY(d) < limit) continue;
    ctx.beginPath();
    ctx.moveTo(uv.getX(a) * c.width, uv.getY(a) * c.height);
    ctx.lineTo(uv.getX(b) * c.width, uv.getY(b) * c.height);
    ctx.lineTo(uv.getX(d) * c.width, uv.getY(d) * c.height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  const old = mat.map!;
  tex.flipY = old.flipY;
  tex.colorSpace = old.colorSpace;
  tex.wrapS = old.wrapS;
  tex.wrapT = old.wrapT;
  tex.channel = old.channel;
  tex.anisotropy = old.anisotropy;
  mat.map = tex;
  mat.needsUpdate = true;
};
