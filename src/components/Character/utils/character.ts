import * as THREE from "three";
import { DRACOLoader, GLTF, GLTFLoader } from "three-stdlib";
import { setCharTimeline, setAllTimeline } from "../../utils/GsapScroll";
import { decryptFile } from "./decrypt";
import { sculptFace } from "./faceSculpt";

const recolor = (mesh: THREE.Mesh, props: Partial<THREE.MeshStandardMaterial>) => {
  const mat = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
  Object.assign(mat, props);
  mesh.material = mat;
};

/** Repaint the purple irises dark brown, keeping the texture's shading. */
const browniris = (mat: THREE.MeshStandardMaterial) => {
  const src = mat.map?.image as CanvasImageSource & { width: number; height: number };
  if (!src || !src.width) return;
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    // iris pixels: noticeably saturated and blue/purple dominant
    if (max - min > 30 && b > g + 15) {
      const l = (r + g + b) / 3 / 255;
      d[i] = 40 + 95 * l;
      d[i + 1] = 22 + 55 * l;
      d[i + 2] = 12 + 30 * l;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = mat.map!.flipY;
  tex.colorSpace = mat.map!.colorSpace;
  tex.wrapS = mat.map!.wrapS;
  tex.wrapT = mat.map!.wrapT;
  tex.channel = mat.map!.channel;
  mat.map = tex;
  mat.needsUpdate = true;
};

const applyDakshLook = (mesh: THREE.Mesh) => {
  // GLTFLoader strips "." from node names (CAP.002 -> CAP002), so compare without dots
  const name = mesh.name.replace(/\./g, "");
  if (name === "CAP001") {
    // the cap dome is replaced by procedural hair (see hair.ts)
    mesh.visible = false;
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
  } else if (name === "Face002" || name === "Ear001" || name === "Neck" || name === "Hand") {
    // warm medium-brown skin (multiplies the pinkish base texture)
    recolor(mesh, { color: new THREE.Color().setRGB(0.95, 0.84, 0.76, THREE.SRGBColorSpace) });
  } else if (name === "EYEs001") {
    recolor(mesh, {});
    browniris(mesh.material as THREE.MeshStandardMaterial);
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
            sculptFace(character);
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
