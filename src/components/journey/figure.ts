import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Bone, Figure } from "./hero";

/**
 * The Spider-Man model ("Spiderman no way home" by GavrielBaryshnikov, CC BY 4.0,
 * https://sketchfab.com/3d-models/spiderman-no-way-home-4e33ff9ba0404d3abf60cc3e069b4dcd).
 * It comes without a skeleton, standing in an A-pose, so the joints below were
 * measured from its geometry (metres, facing +z).
 */
const HEIGHT = 1.73;

const side = (s: number): Bone[] => [
  { parent: 1, at: [0.17 * s, 1.37, -0.03], to: [0.37 * s, 1.15, 0.02], r: 0.055 },
  { parent: 3, at: [0.37 * s, 1.15, 0.02], to: [0.56 * s, 0.93, 0.21], r: 0.045 },
  { parent: 0, at: [0.1 * s, 0.93, 0], to: [0.12 * s, 0.51, 0.03], r: 0.08 },
  { parent: 5, at: [0.12 * s, 0.51, 0.03], to: [0.13 * s, 0.07, -0.01], r: 0.055 },
];
const BONES: Bone[] = [
  { parent: -1, at: [0, 1, 0], to: [0, 1.06, 0], r: 0.13 },
  { parent: 0, at: [0, 1.06, 0], to: [0, 1.42, 0], r: 0.15 },
  { parent: 1, at: [0, 1.46, 0], to: [0, 1.7, 0.01], r: 0.1 },
  ...side(1),
  ...side(-1),
];
BONES[8].parent = 7;
BONES[10].parent = 9;

export const loadFigure = async (): Promise<Figure> => {
  const gltf = await new GLTFLoader().loadAsync("/models/spiderman.glb");
  gltf.scene.updateMatrixWorld(true);
  const parts: Figure["parts"] = [];
  gltf.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    parts.push({ geo: mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), material: mesh.material as THREE.Material });
  });
  // stand it on the ground at the expected height, centred
  const box = new THREE.Box3();
  parts.forEach(({ geo }) => {
    geo.computeBoundingBox();
    box.union(geo.boundingBox!);
  });
  const s = HEIGHT / (box.max.y - box.min.y);
  const cx = (box.min.x + box.max.x) / 2;
  parts.forEach(({ geo }) => geo.translate(-cx, -box.min.y, 0).scale(s, s, s));
  return { parts, bones: BONES, mount: [0.29, -0.15] };
};
