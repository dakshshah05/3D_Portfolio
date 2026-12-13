import * as THREE from "three";
import { DRACOLoader, GLTF, GLTFLoader } from "three-stdlib";
import { setCharTimeline, setAllTimeline } from "../../utils/GsapScroll";
import { decryptFile } from "./decrypt";

const recolor = (mesh: THREE.Mesh, props: Partial<THREE.MeshStandardMaterial>) => {
  const mat = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
  Object.assign(mat, props);
  mesh.material = mat;
};

const applyDakshLook = (mesh: THREE.Mesh) => {
  // GLTFLoader strips "." from node names (CAP.002 -> CAP002), so compare without dots
  const name = mesh.name.replace(/\./g, "");
  if (name === "CAP001") {
    // cap dome becomes a short, dark, slightly glossy hair volume
    recolor(mesh, { color: new THREE.Color("#1b120c"), roughness: 0.92, metalness: 0 });
  } else if (name === "CAP002") {
    mesh.visible = false;
  } else if (name === "BODYSHIRT") {
    // black polo
    recolor(mesh, { color: new THREE.Color("#141414"), roughness: 0.85 });
  } else if (name === "Pant") {
    // light-wash denim
    recolor(mesh, { color: new THREE.Color("#9fb6cf"), roughness: 0.9 });
  } else if (name === "Hair") {
    recolor(mesh, { color: new THREE.Color("#1b120c"), roughness: 0.65 });
  } else if (name === "Eyebrow") {
    recolor(mesh, { color: new THREE.Color("#3a2a20") });
  } else if (name === "Shoe") {
    recolor(mesh, { color: new THREE.Color("#f4f4f4") });
  }
};

const setCharacter = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
) => {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("/draco/");
  loader.setDRACOLoader(dracoLoader);

  const loadCharacter = () => {
    return new Promise<GLTF | null>(async (resolve, reject) => {
      try {
        const encryptedBlob = await decryptFile(
          "/models/character.enc?v=2",
          "MyCharacter12"
        );
        const blobUrl = URL.createObjectURL(new Blob([encryptedBlob]));

        let character: THREE.Object3D;
        loader.load(
          blobUrl,
          async (gltf) => {
            character = gltf.scene;
            await renderer.compileAsync(character, camera, scene);
            character.traverse((child: any) => {
              if (child.isMesh) {
                const mesh = child as THREE.Mesh;

                // Style the avatar after Daksh: no cap, short dark hair,
                // black polo, light-wash denim, warm medium skin tone.
                if (mesh.material) {
                  applyDakshLook(mesh);
                }

                child.castShadow = true;
                child.receiveShadow = true;
                mesh.frustumCulled = true;
              }
            });
            resolve(gltf);
            setCharTimeline(character, camera);
            setAllTimeline();
            character!.getObjectByName("footR")!.position.y = 3.36;
            character!.getObjectByName("footL")!.position.y = 3.36;

            // Monitor scale is handled by GsapScroll.ts animations

            dracoLoader.dispose();
          },
          undefined,
          (error) => {
            console.error("Error loading GLTF model:", error);
            reject(error);
          }
        );
      } catch (err) {
        reject(err);
        console.error(err);
      }
    });
  };

  return { loadCharacter };
};

export default setCharacter;
