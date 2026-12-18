import { useEffect, useRef } from "react";
import * as THREE from "three";
import { NEBULA_FRAG } from "./nebula";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gaze, heroScreen, islands, pageProgress, watchStations, whereAmI } from "./stations";
import { buildHero, HERO_STAND, Motion } from "./hero";
import { loadFigure } from "./figure";
import { silkShared } from "./silk";
import { buildStars, buildWorld, spots } from "./world";
import "../styles/Journey.css";

const FULLSCREEN = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The world behind the page: a chain of floating islands, each carrying a
 * working miniature. Scrolling flies one camera from island to island and
 * circles the one you are visiting. A nebula is painted behind it.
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
      document.documentElement.classList.add("no-webgl"); // project cards show screenshots instead
      return;
    }
    renderer.toneMapping = THREE.NeutralToneMapping;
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

    renderer.shadowMap.enabled = !small;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#0c1430", 45, 170);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const studio = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    scene.environment = studio.texture;
    scene.environmentIntensity = 0.4;
    const camera = new THREE.PerspectiveCamera(36, 1, 0.3, 400);
    const world = buildWorld(scene, !small);
    const stars = buildStars(small ? 450 : 1100);
    stars.mesh.renderOrder = -1;
    scene.add(stars.mesh);

    // the hero appears once its model has loaded; the sculpted one stands in if it can't
    let hero: ReturnType<typeof buildHero> | null = null;
    let gone = false;
    loadFigure()
      .then((figure) => { if (!gone) hero = buildHero(scene, small, !small, figure); })
      .catch(() => { if (!gone) hero = buildHero(scene, small, !small); });

    // dims the scene while page text lies over it
    const cover = { value: 0 };
    const shade = { value: 0 };
    const veilScene = pass(
      `uniform float uCover; uniform float uShade; uniform vec2 uScreen;
       void main() {
         vec2 uv = gl_FragCoord.xy / uScreen;
         // headings sit on the left, or along the bottom on phones
         float side = 1.0 - smoothstep(0.12, 0.5, ${small ? "uv.y" : "uv.x"});
         gl_FragColor = vec4(0.015, 0.02, 0.04, max(uCover, side * uShade));
       }`,
      { uCover: cover, uShade: shade, uScreen: { value: screen } },
    );
    ((veilScene.children[0] as THREE.Mesh).material as THREE.Material).transparent = true;

    let quality = Math.min(window.devicePixelRatio, 1.5);
    let reach = 1;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(quality);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(screen);
      const s = small ? 0.25 : 0.33;
      target.setSize(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)));
      nebula.uRes.value.set(target.width, target.height);
      camera.aspect = w / h;
      // step back on narrow screens so a whole island still fits
      reach = clamp(1.5 / camera.aspect, 1, 1.75);
    };
    resize();
    window.addEventListener("resize", resize);
    const unwatch = watchStations();

    const mouse = new THREE.Vector2(0.5, 0.5);
    const onMove = (e: PointerEvent) =>
      mouse.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    window.addEventListener("pointermove", onMove, { passive: true });

    /* ---------- camera ---------- */
    type Shot = { eye: THREE.Vector3; look: THREE.Vector3; shift: THREE.Vector2 };
    const shot = (): Shot => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), shift: new THREE.Vector2() });
    const from = shot();
    const to = shot();
    const last3 = new THREE.Vector3();

    /** Circling island k; t runs 0..1 over the visit. */
    const visit = (k: number, t: number, out: Shot) => {
      const f = spots[k];
      const side = k % 2 ? -1 : 1;
      const yaw = side * lerp(-0.6, 0.5, t) + gaze.yaw;
      const d = lerp(20, 16.5, smoothstep(t, 0, 0.8)) * reach;
      out.look.set(f.x, f.y + 1.7, f.z);
      out.eye.set(f.x + Math.sin(yaw) * d, f.y + lerp(7.5, 4.6, t) * reach, f.z + Math.cos(yaw) * d);
      // keep the island clear of the text: beside it, or above it on phones
      if (small) out.shift.set(0, islands[k] === "contact" ? lerp(0.12, 0.25, t) : 0.17);
      else out.shift.set(-0.17, 0);
      return out;
    };
    /** The long approach from the top of the page to the first island. */
    const approach = (t: number, out: Shot) => {
      const f = spots[0];
      visit(0, 0, to);
      const e = smoothstep(t, 0.72, 1);
      out.eye.set(f.x + Math.sin(t * 5) * 14, f.y + 12, f.z + lerp(190, 70, t)).lerp(to.eye, e);
      out.look.set(f.x, f.y, out.eye.z - 60).lerp(to.look, e);
      out.shift.set(0, 0).lerp(to.shift, e);
      return out;
    };

    /* ---------- the hero's route ---------- */
    const SWINGS = 3; // per flight between two islands
    const heroAt = new THREE.Vector3();
    const anchor = new THREE.Vector3();
    const perch = new THREE.Vector3();
    const hook = new THREE.Vector3();
    const [v1, v2, v3] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const MOODS: Motion[] = ["sit", "dangle", "wave"];

    /** Where the hero waits on island k: on the rim, or hanging from a thread. */
    const rest = (k: number, time: number, at: THREE.Vector3, tie: THREE.Vector3): Motion => {
      const f = spots[k];
      const mood = islands[k] === "contact" ? "wave" : MOODS[k % 3];
      const side = k % 2 ? 1 : -1;
      const bob = Math.sin(time * 0.6 + k) * 0.18;
      if (mood === "dangle") {
        const s = reduced ? 0 : Math.sin(time * 1.1) * 0.13;
        tie.set(f.x + side * 5, f.y + 15, f.z + 1.5);
        at.set(tie.x + Math.sin(s) * 11.6, tie.y - Math.cos(s) * 11.6, tie.z);
      } else {
        at.set(f.x + side * 3.5, f.y + bob + (mood === "sit" ? 0.14 : HERO_STAND), f.z + (mood === "sit" ? 3.0 : 2.1));
        tie.copy(at).setY(at.y + 14);
      }
      return mood;
    };

    const moveHero = (at: ReturnType<typeof whereAmI>, time: number, dt: number) => {
      let motion: Motion = "swing";
      let [phase, grip, shot, yaw] = [0, 0, 1, 0];
      if (at.a < 0) {
        // opening: a wide pendulum across the screen, drifting back as you read on
        const turn = time * 1.15;
        const angle = Math.sin(turn) * (small ? 0.5 : 0.95);
        phase = 0.5 + 0.5 * Math.sin(turn) * Math.sign(Math.cos(turn) || 1);
        grip = Math.cos(turn) > 0 ? 0 : 1;
        shot = smoothstep(Math.abs(Math.cos(turn)), 0.02, 0.3);
        // on phones the avatar fills the middle, so swing above it
        const span = small ? camera.aspect * 11 : Math.min(camera.aspect * 7.2, 13);
        const drop = small ? 8.2 : 13.5;
        const away = 21 + smoothstep(at.stay, 0.03, 0.2) * 16;
        hook.set(0, 11.5, -away).applyMatrix4(camera.matrixWorld);
        v1.set(Math.sin(angle) * span, 11.5 - Math.cos(angle) * drop, -away).applyMatrix4(camera.matrixWorld);
        yaw = Math.cos(turn) * 1.15;
        // then down to the first island
        const land = smoothstep(at.stay, 0.8, 0.96);
        const mood = rest(0, time, perch, anchor);
        heroAt.lerpVectors(v1, perch, land);
        anchor.lerp(hook, 1 - land);
        if (land > 0.97) motion = mood;
        yaw *= 1 - land;
      } else if (at.travel <= 0.001 || reduced) {
        motion = rest(at.a, time, heroAt, anchor);
        yaw = camera.position.x > heroAt.x ? 0.35 : -0.35;
      } else {
        // leave a little before the camera and arrive a little before it
        const t = ease(clamp(at.travel * 1.12, 0, 1));
        const start = rest(at.a, time, v1, v2);
        const land = rest(at.b, time, perch, v3);
        const n = Math.min(Math.floor(t * SWINGS), SWINGS - 1);
        phase = t * SWINGS - n;
        grip = n % 2 ? 1 : 0;
        shot = smoothstep(phase, 0, 0.16);
        const sway = (n % 2 ? 1 : -1) * 4;
        const rise = Math.sin(Math.PI * t) * 7;
        heroAt.lerpVectors(v1, perch, t);
        heroAt.y += rise - Math.sin(Math.PI * phase) * 3.4;
        heroAt.x += sway * Math.sin(Math.PI * phase);
        anchor.lerpVectors(v1, perch, (n + 0.5) / SWINGS);
        anchor.y += 18 + Math.sin((Math.PI * (n + 0.5)) / SWINGS) * 7;
        anchor.x -= sway * 1.6;
        yaw = Math.PI + (n % 2 ? -0.5 : 0.5);
        if (t < 0.015) motion = start;
        else if (t > 0.985) [motion, yaw] = [land, 0];
        if (motion !== "swing" && motion !== "dangle") shot = 1;
      }
      // legs come out to stand on, to hang, and now and then mid-swing
      const legs = motion === "wave" || motion === "dangle" || (motion === "swing" && Math.sin(time * 0.45) > 0.55) ? 1 : 0;
      hero?.update({ time, dt, at: heroAt, anchor, motion, phase, grip: grip as 0 | 1, shot, yaw, eye: camera.position, still: reduced, legs });
      if (!reduced) shoot(at, time, motion);
      // tell the page where the hand is
      if (hero) {
        hero.palm(1, ndc).project(camera);
        heroScreen.on = Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 && ndc.z < 1;
        heroScreen.x = (ndc.x * 0.5 + 0.5) * window.innerWidth;
        heroScreen.y = (0.5 - ndc.y * 0.5) * window.innerHeight;
      }
    };

    // the page can ask the hero to fire at a point on screen
    const onFire = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      ndc.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      hero?.fire(new THREE.Vector3().copy(camera.position).addScaledVector(ndc, 1.2), (performance.now() - start) / 1000);
    };
    window.addEventListener("hero-fire", onFire);

    /* ---------- web shots ---------- */
    let lastShot = -99;
    let lastLeg = "";
    let splat: { at: number; x: number; y: number } | null = null;
    const ndc = new THREE.Vector3();
    const shoot = (at: ReturnType<typeof whereAmI>, time: number, motion: Motion) => {
      if (splat && time >= splat.at) {
        window.dispatchEvent(new CustomEvent("web-splat", { detail: { x: splat.x, y: splat.y } }));
        splat = null;
      }
      if (time - lastShot < 5) return;
      const leg = `${at.a}>${at.b}`;
      const midFlight = at.travel > 0.42 && at.travel < 0.62 && leg !== lastLeg;
      const opening = at.a < 0 && at.stay < 0.05 && time > 9 && time - lastShot > 9;
      const resting = motion !== "swing" && at.travel === 0 && time - lastShot > 7;
      if (!midFlight && !opening && !resting) return;
      lastShot = time;
      if (midFlight) lastLeg = leg;
      if (resting && Math.sin(time * 12.9) > -0.2) {
        // at an island: fire into the city instead, away from the text
        const f = spots[Math.max(at.a, 0)];
        hook.set(f.x + (heroAt.x > f.x ? 14 : -14), f.y + 9 + Math.sin(time) * 3, f.z - 8);
        hero?.fire(hook, time);
        return;
      }
      // straight at the viewer: the web lands on the screen
      const x = small ? 0.25 + Math.random() * 0.5 : 0.56 + Math.random() * 0.34;
      const y = small ? 0.12 + Math.random() * 0.25 : 0.15 + Math.random() * 0.5;
      ndc.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      hook.copy(camera.position).addScaledVector(ndc, 1.2);
      hero?.fire(hook, time);
      splat = { at: time + 0.13, x, y };
    };

    let warp = 0;
    let travelled = 0;
    let raf = 0;
    let frameNo = 0;
    let slow = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const real = (now - last) / 1000;
      const dt = clamp(real, 0, 0.1);
      last = now;
      const time = reduced ? 2 : (now - start) / 1000;

      // trade sharpness for smoothness on machines that can't keep up
      slow = real > 0.024 && real < 0.5 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 50 && quality > 0.75) {
        quality = Math.max(0.75, quality - 0.25);
        slow = 0;
        resize();
      }

      const at = whereAmI();
      if (reduced) {
        // no flying: cut from one island to the next
        const k = at.a < 0 ? 0 : at.travel > 0.5 ? at.b : at.a;
        Object.assign(at, { a: k, b: k, travel: 0, stay: 0.5, cover: at.a < 0 ? 0.6 : at.cover });
      }
      if (!gaze.held) gaze.yaw *= Math.exp(-dt * 2.2);

      let roll = 0;
      let wide = 0;
      const e = ease(at.travel);
      if (at.a < 0) approach(at.stay, from);
      else {
        visit(at.a, at.stay, from);
        if (at.travel > 0) {
          visit(at.b, 0, to);
          const arc = Math.sin(Math.PI * e);
          // look ahead before leaving, and climb over the island just visited
          from.eye.lerp(to.eye, e).y += arc * 11 * Math.sqrt(reach);
          from.look.lerp(to.look, ease(clamp(at.travel * 1.2, 0, 1)));
          if (arc > 0) from.look.lerp(heroAt, arc * 0.55); // keep the hero in frame
          from.shift.lerp(to.shift, e);
          roll = arc * 0.1 * Math.sign(spots[at.a].x - spots[at.b].x || 1);
          wide = arc * 16;
        }
      }

      const m = nebula.uMouse.value;
      m.lerp(mouse, 1 - Math.exp(-dt * 4));
      camera.position.copy(from.eye);
      if (!reduced) {
        camera.position.x += (m.x - 0.5) * 1.6;
        camera.position.y += (m.y - 0.5) * 1.1;
      }
      const speed = frameNo && dt > 0 ? last3.distanceTo(from.eye) / dt : 0;
      last3.copy(from.eye);
      warp += (clamp((speed - 6) / 70, 0, 1) - warp) * (1 - Math.exp(-dt * 5));
      travelled += dt * (0.6 + warp * 55);

      camera.up.set(0, 1, 0);
      camera.lookAt(from.look);
      camera.rotateZ(roll);
      camera.fov = 36 + wide;
      const [w, h] = [window.innerWidth, window.innerHeight];
      camera.setViewOffset(w, h, from.shift.x * w, from.shift.y * h, w, h);

      camera.updateMatrixWorld();
      moveHero(at, time, dt);
      silkShared.uTime.value = time;
      silkShared.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / screen.y;

      stars.material.uniforms.uTravel.value = reduced ? 0 : travelled;
      stars.material.uniforms.uStretch.value = 0.25 + warp * 20;
      cover.value += (at.cover * 0.88 - cover.value) * (1 - Math.exp(-dt * 8));
      shade.value += ((at.a < 0 ? 0 : 0.78) - shade.value) * (1 - Math.exp(-dt * 4));
      const near = at.a < 0 ? (at.stay > 0.86 ? 0 : -1) : at.travel > 0.5 ? at.b : at.a;
      world.update(time, dt, at.a, at.b, near, reduced);
      // build the islands ahead while the page is otherwise idle
      if (frameNo > 60 && frameNo % 12 === 0 && warp < 0.05) world.prepare();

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
      if (Math.max(cover.value, shade.value) > 0.005) renderer.render(veilScene, flatCam);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      gone = true;
      unwatch();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("hero-fire", onFire);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.MeshBasicMaterial | undefined;
        mat?.map?.dispose();
        mat?.dispose();
        mesh.customDepthMaterial?.dispose();
      });
      studio.dispose();
      target.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="journey" aria-hidden />;
};

export default Journey;
