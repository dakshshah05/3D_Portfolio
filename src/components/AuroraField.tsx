import { useEffect, useRef } from "react";
import { smoother } from "./Navbar";
import "./styles/AuroraField.css";

/**
 * A living WebGL backdrop behind the whole site: a slow, domain-warped nebula
 * with a faint perspective grid. It breathes on its own, brightens around the
 * cursor, ripples with scroll velocity and drifts in hue as you move down the
 * page. Rendered at reduced resolution and paused when the tab is hidden.
 */

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;     // 0..1
uniform float uScroll;   // page progress 0..1
uniform float uVel;      // smoothed scroll velocity, ~0..1

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05;

  // domain warping: the nebula folds into itself, faster when scrolling fast
  vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 - t + 4.2));
  vec2 r = vec2(fbm(p * 2.0 + 3.0 * q + vec2(1.7, 9.2) + t * 1.5),
                fbm(p * 2.0 + 3.0 * q + vec2(8.3, 2.8) - t * 1.2));
  float n = fbm(p * 1.8 + (3.0 + uVel * 3.0) * r);

  // palette drifts from teal (top of page) through violet to rose (bottom)
  vec3 teal = vec3(0.10, 0.62, 0.58);
  vec3 violet = vec3(0.38, 0.24, 0.78);
  vec3 rose = vec3(0.72, 0.20, 0.45);
  vec3 tint = mix(mix(teal, violet, smoothstep(0.0, 0.55, uScroll)), rose, smoothstep(0.55, 1.0, uScroll));
  vec3 col = mix(vec3(0.02, 0.03, 0.06), tint, smoothstep(0.35, 0.95, n) * 0.55);
  col += tint * pow(length(r), 3.0) * 0.08;

  // cursor light
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - m);
  col += tint * 0.22 * exp(-d * d * 7.0);

  // faint perspective floor grid near the bottom, scrolling with the page
  float horizon = 0.18;
  if (uv.y < horizon + 0.25) {
    float z = 1.0 / max(horizon + 0.25 - uv.y, 0.02);
    vec2 g = vec2((uv.x - 0.5) * z * 2.0, z + uScroll * 40.0 + uTime * 0.3);
    vec2 gl = abs(fract(g) - 0.5) / fwidth(g);
    float line = 1.0 - min(min(gl.x, gl.y), 1.0);
    col += tint * line * 0.10 * smoothstep(horizon + 0.25, 0.0, uv.y);
  }

  // vignette + film grain
  col *= 1.0 - 0.55 * dot(uv - 0.5, uv - 0.5) * 2.0;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.025;
  gl_FragColor = vec4(col, 1.0);
}
`;

const AuroraField = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    gl.getExtension("OES_standard_derivatives");

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      const head = type === gl.FRAGMENT_SHADER ? "#extension GL_OES_standard_derivatives : enable\n" : "";
      gl.shaderSource(s, head + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse"), uScroll = u("uScroll"), uVel = u("uVel");

    // half resolution is plenty for a soft field and keeps scrolling smooth
    const scale = window.innerWidth < 900 ? 0.3 : 0.4;
    const resize = () => {
      canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = 1 - e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vel = 0;
    let raf = 0;
    let running = true;
    const start = performance.now();

    // the field moves slowly, so ~30fps looks identical and halves GPU work
    let last = 0;
    const frame = (now = performance.now()) => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 32) return;
      last = now;
      const t = reduced ? 0 : (performance.now() - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const top = smoother ? smoother.scrollTop() : window.scrollY;
      const v = smoother ? Math.abs(smoother.getVelocity()) : 0;
      vel += (Math.min(v / 3000, 1) - vel) * 0.08;
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uScroll, max > 0 ? Math.min(top / max, 1) : 0);
      gl.uniform1f(uVel, vel);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);

    const onVis = () => {
      running = !document.hidden;
      cancelAnimationFrame(raf);
      if (running) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} className="aurora-field" aria-hidden />;
};

export default AuroraField;
