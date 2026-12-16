import { useEffect, useRef } from "react";
import * as THREE from "three";
import { NEBULA_FRAG } from "./nebula";
import { pageProgress, routePosition, stations, watchStations } from "./stations";
import { buildStars, buildWorld, pathAt, STEP } from "./world";
import "../styles/Journey.css";

const FULLSCREEN = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * The world behind the page. Scrolling flies one camera along a winding route:
 * each section is a place with its own scenery, joined by gates you pass
 * through. A nebula is painted behind it at low resolution.
 */
const Journey = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the page background colour stays
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.autoClear = false;

    const small = window.innerWidth < 900;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const triangle = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    );
    const flatCam = new THREE.Camera();
    const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => {
      const mesh = new THREE.Mesh(
        triangle,
        new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN,
          fragmentShader,
          uniforms,
          depthTest: false,
          depthWrite: false,
        }),
      );
      mesh.frustumCulled = false;
      return new THREE.Scene().add(mesh);
    };

    const target = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const nebula = {
      uRes: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
      uVel: { value: 0 },
    };
    const nebulaScene = pass(NEBULA_FRAG, nebula);
    const screen = new THREE.Vector2();
    const blitScene = pass(
      `uniform sampler2D uMap; uniform vec2 uScreen;
       void main() { gl_FragColor = vec4(texture2D(uMap, gl_FragCoord.xy / uScreen).rgb * 0.8, 1.0); }`,
      { uMap: { value: target.texture }, uScreen: { value: screen } },
    );

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 30, 125);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
    const updateWorld = buildWorld(scene, stations.length);
    const stars = buildStars(small ? 450 : 1100);
    stars.mesh.renderOrder = -1;
    scene.add(stars.mesh);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1 : 1.5));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(screen);
      const s = small ? 0.25 : 0.33;
      target.setSize(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)));
      nebula.uRes.value.set(target.width, target.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);
    const unwatch = watchStations();

    const mouse = new THREE.Vector2(0.5, 0.5);
    const onMove = (e: PointerEvent) =>
      mouse.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    window.addEventListener("pointermove", onMove, { passive: true });

    const look = new THREE.Vector3();
    let t = 0;
    let speed = 0;
    let light = 1;
    let raf = 0;
    let frameNo = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const time = reduced ? 0 : (now - start) / 1000;

      const before = t;
      if (!reduced) t += (routePosition() - t) * (1 - Math.exp(-dt * 7));
      const rate = dt > 0 ? (t - before) / dt : 0; // stations per second
      speed += (THREE.MathUtils.clamp(rate / 1.6, -1, 1) - speed) * (1 - Math.exp(-dt * 5));
      const warp = Math.abs(speed);

      const m = nebula.uMouse.value;
      m.lerp(mouse, 1 - Math.exp(-dt * 4));

      // idle drift keeps the world breathing when you stop scrolling
      const z = -t * STEP - Math.sin(time * 0.25) * 0.8;
      pathAt(z, camera.position);
      pathAt(z - 22, look);
      camera.position.x += (m.x - 0.5) * 3;
      camera.position.y += (m.y - 0.5) * 2;
      camera.lookAt(look);
      camera.rotateZ(-speed * 0.14 + Math.sin(time * 0.17) * 0.02);
      camera.fov = 60 + warp * 26;
      camera.updateProjectionMatrix();

      stars.material.uniforms.uTravel.value = -z + time * 0.6;
      stars.material.uniforms.uStretch.value = 0.25 + warp * 22;
      // bright in motion and between places, dim when you settle to read
      const border = Math.abs((t % 1) - 0.5) * 2;
      const glow = Math.min(1, 0.3 + warp * 2.2 + border ** 4 * 0.4);
      light += (glow - light) * (1 - Math.exp(-dt * 2.5));
      updateWorld(time, z, light);

      // the nebula moves slowly, so repaint it every other frame
      if (frameNo++ % 2 === 0) {
        nebula.uTime.value = time;
        nebula.uScroll.value = pageProgress();
        nebula.uVel.value = warp;
        renderer.setRenderTarget(target);
        renderer.render(nebulaScene, flatCam);
        renderer.setRenderTarget(null);
      }
      renderer.clear();
      renderer.render(blitScene, flatCam);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      unwatch();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose();
      });
      target.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="journey" aria-hidden />;
};

export default Journey;
