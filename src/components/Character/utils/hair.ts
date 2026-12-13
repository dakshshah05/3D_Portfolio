import * as THREE from "three";

/**
 * Adds a short, side-swept fringe (Daksh's hairstyle) on top of the avatar's
 * hair dome. Tufts are parented to the head bone so they follow head motion.
 */
export const addHairFringe = (character: THREE.Object3D) => {
  const dome = character.getObjectByName("CAP001") as THREE.Mesh | undefined;
  const head = character.getObjectByName("spine006");
  if (!dome || !head) return;

  character.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(dome);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const mat = new THREE.MeshStandardMaterial({ color: "#1b120c", roughness: 0.6, metalness: 0.05 });
  const group = new THREE.Group();
  const tufts = 6;
  for (let i = 0; i < tufts; i++) {
    const t = i / (tufts - 1); // 0 = left, 1 = right
    const geo = new THREE.SphereGeometry(1, 20, 14);
    const m = new THREE.Mesh(geo, mat);
    // elongated tuft sweeping across the forehead from left to right
    m.scale.set(size.x * 0.24, size.y * 0.16, size.z * 0.26);
    m.position.set(
      center.x + (t - 0.5) * size.x * 0.82,
      box.min.y + size.y * (0.5 + t * 0.08),
      center.z + size.z * (0.28 - Math.abs(t - 0.5) * 0.22)
    );
    m.rotation.z = -0.35 + t * 0.15;
    m.rotation.x = 0.5;
    m.castShadow = true;
    group.add(m);
  }
  // a little volume on top, swept to one side
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
  crown.scale.set(size.x * 0.4, size.y * 0.22, size.z * 0.42);
  crown.position.set(center.x - size.x * 0.06, box.max.y - size.y * 0.34, center.z + size.z * 0.04);
  crown.rotation.z = 0.12;
  group.add(crown);

  // convert from world space into the head bone's space
  head.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(head.matrixWorld).invert();
  group.applyMatrix4(inv);
  head.add(group);
};
