import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./styles/HoloPortrait.css";

type Mode = "real" | "holo" | "mesh";

const vertex = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uDepthScale;
  uniform float uTime;
  uniform float uMode;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    float d = texture2D(uDepth, uv).r;
    vDepth = d;
    vec3 p = position;
    p.z += d * uDepthScale;
    // subtle breathing
    p.z += sin(uTime * 1.4) * 0.006 * d;
    // hologram glitch slices
    if (uMode > 0.5 && uMode < 1.5) {
      float band = step(0.985, fract(sin(floor(uv.y * 60.0) * 12.9898 + floor(uTime * 6.0)) * 43758.5453));
      p.x += band * 0.04;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uMode;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.35) discard;
    vec3 col = c.rgb;
    // pointer-driven key light: brighter on the side the cursor is on
    float light = 0.82 + 0.28 * vDepth * (0.6 + 0.4 * dot(normalize(vec2(vUv.x - 0.5, vUv.y - 0.5) + 0.0001), uPointer));
    col *= light;
    if (uMode > 0.5 && uMode < 1.5) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 holo = mix(vec3(0.05, 0.35, 0.45), vec3(0.37, 0.92, 0.83), lum);
      float scan = 0.75 + 0.25 * sin(vUv.y * 420.0 - uTime * 8.0);
      float sweep = smoothstep(0.0, 0.02, abs(fract(vUv.y - uTime * 0.18) - 0.5) - 0.48);
      col = holo * scan + (1.0 - sweep) * vec3(0.6, 1.0, 0.95) * 0.35;
      gl_FragColor = vec4(col, 0.92 * c.a);
      return;
    }
    gl_FragColor = vec4(col, c.a);
  }
`;

const HoloPortrait = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<Mode>("real");
  const [mode, setMode] = useState<Mode>("real");

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 0, 3.4);

    const loader = new THREE.TextureLoader();
    const map = loader.load("/images/me/portrait.webp");
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const depth = loader.load("/images/me/portrait_depth.webp");

    const aspect = 1054 / 1270;
    const h = 2.1;
    const geo = new THREE.PlaneGeometry(h * aspect, h, 220, 260);
    const uniforms = {
      uMap: { value: map },
      uDepth: { value: depth },
      uDepthScale: { value: 0.42 },
      uTime: { value: 0 },
      uMode: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };
    const solid = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const wire = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying vec2 vUv; varying float vDepth;
        void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < 0.35) discard;
          gl_FragColor = vec4(mix(vec3(0.37,0.92,0.83), vec3(0.65,0.55,0.98), vDepth), 0.55); }
      `,
      wireframe: true,
      transparent: true,
    });
    const bust = new THREE.Mesh(geo, solid);
    bust.position.y = -0.05;
    scene.add(bust);

    // Orbiting particle ring
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.05 + Math.random() * 0.35;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 2.0;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x5eead4,
      size: 0.012,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Pointer tracking (whole window, so he "looks" at you wherever the cursor is)
    const target = new THREE.Vector2();
    const current = new THREE.Vector2();
    const onMove = (e: MouseEvent) => {
      const r = mount.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      target.set(
        THREE.MathUtils.clamp((e.clientX - cx) / (window.innerWidth / 2), -1, 1),
        THREE.MathUtils.clamp((e.clientY - cy) / (window.innerHeight / 2), -1, 1)
      );
    };
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0] as unknown as MouseEvent);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onTouch, { passive: true });

    let visible = false;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting), {
      threshold: 0.01,
    });
    io.observe(mount);

    const onResize = () => {
      const w = mount.clientWidth;
      const hh = mount.clientHeight;
      renderer.setSize(w, hh);
      camera.aspect = w / hh;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const t = clock.getElapsedTime();
      current.lerp(target, 0.07);
      bust.rotation.y = current.x * 0.55;
      bust.rotation.x = current.y * 0.32;
      bust.position.x = current.x * 0.05;
      uniforms.uTime.value = t;
      uniforms.uPointer.value.set(current.x, -current.y);
      const m = modeRef.current;
      uniforms.uMode.value = m === "holo" ? 1 : m === "mesh" ? 2 : 0;
      bust.material = m === "mesh" ? wire : solid;
      particles.visible = m !== "real";
      particles.rotation.y = t * 0.25;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("resize", onResize);
      geo.dispose();
      solid.dispose();
      wire.dispose();
      pGeo.dispose();
      pMat.dispose();
      map.dispose();
      depth.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className={`holo-portrait holo-${mode}`}>
      <div className="holo-stage" ref={mountRef} />
      <div className="holo-floor" />
      <div className="holo-modes" role="tablist" aria-label="Portrait render mode">
        {(["real", "holo", "mesh"] as Mode[]).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? "active" : ""}
            onClick={() => setMode(m)}
            data-cursor="disable"
          >
            {m === "real" ? "Real" : m === "holo" ? "Hologram" : "Wireframe"}
          </button>
        ))}
      </div>
    </div>
  );
};

export default HoloPortrait;
