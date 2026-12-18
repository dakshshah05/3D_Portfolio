import { useEffect, useRef } from "react";

type Splat = { x: number; y: number; born: number; art: HTMLCanvasElement; size: number; spin: number };

/**
 * Webs that land on the screen itself. Each splat is drawn once to its own
 * canvas, then stamped with a quick hit, a slow drip and a fade.
 */
const paint = (size: number) => {
  const art = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio, 2);
  art.width = art.height = Math.ceil(size * 2 * dpr);
  const g = art.getContext("2d")!;
  g.scale(dpr, dpr);
  g.translate(size, size);
  const n = 15 + Math.floor(Math.random() * 5);
  const angle = Array.from({ length: n }, (_, i) => ((i + (Math.random() - 0.5) * 0.55) / n) * Math.PI * 2);
  const reach = angle.map(() => size * (0.62 + Math.random() * 0.36));
  const at = (k: number, r: number) => [Math.cos(angle[k % n]) * reach[k % n] * r, Math.sin(angle[k % n]) * reach[k % n] * r];

  const strokes = (shade: boolean) => {
    g.strokeStyle = shade ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.92)";
    g.lineCap = "round";
    // spokes, thick at the hub, splitting near their ends
    for (let k = 0; k < n; k++) {
      const [ex, ey] = at(k, 1);
      for (let w = 3.2; w > 0.6; w -= 1.3) {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(0, 0);
        const bend = (Math.random() - 0.5) * 0.08;
        g.quadraticCurveTo(ex * 0.5 - ey * bend, ey * 0.5 + ex * bend, ex * (w > 2 ? 0.55 : 1), ey * (w > 2 ? 0.55 : 1));
        g.stroke();
      }
      if (Math.random() < 0.6) {
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(ex * 0.72, ey * 0.72);
        const a = angle[k] + (Math.random() < 0.5 ? 0.22 : -0.22);
        g.lineTo(Math.cos(a) * reach[k] * 1.08, Math.sin(a) * reach[k] * 1.08);
        g.stroke();
      }
    }
    // rings sagging toward the hub
    [0.16, 0.3, 0.45, 0.6, 0.76, 0.9].forEach((r, ring) => {
      g.lineWidth = 1.7 - ring * 0.18;
      g.beginPath();
      for (let k = 0; k <= n; k++) {
        const [x, y] = at(k, r * (0.94 + ((k * 7 + ring) % 5) * 0.025));
        if (!k) g.moveTo(x, y);
        else {
          const [px, py] = at(k - 1, r);
          if (Math.random() < 0.06) g.moveTo(x, y); // torn
          else g.quadraticCurveTo(((px + x) / 2) * 0.8, ((py + y) / 2) * 0.8, x, y);
        }
      }
      g.stroke();
    });
  };
  g.save();
  g.translate(1.5, 2.5);
  g.filter = "blur(2px)";
  strokes(true);
  g.restore();
  strokes(false);
  // the gluey knot where it hit
  const glue = g.createRadialGradient(0, 0, 0, 0, 0, size * 0.13);
  glue.addColorStop(0, "rgba(255,255,255,0.95)");
  glue.addColorStop(0.6, "rgba(240,244,255,0.75)");
  glue.addColorStop(1, "rgba(240,244,255,0)");
  g.fillStyle = glue;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc((Math.random() - 0.5) * size * 0.08, (Math.random() - 0.5) * size * 0.08, size * (0.06 + Math.random() * 0.06), 0, Math.PI * 2);
    g.fill();
  }
  return art;
};

const ScreenWeb = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const splats: Splat[] = [];
    let raf = 0;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    window.addEventListener("resize", fit);

    const draw = () => {
      raf = 0;
      g.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const now = performance.now();
      for (let i = splats.length - 1; i >= 0; i--) {
        const s = splats[i];
        const age = (now - s.born) / 1000;
        if (age > 3.6) {
          splats.splice(i, 1);
          continue;
        }
        const hit = Math.min(age / 0.14, 1);
        const scale = hit < 1 ? 0.3 + 0.8 * hit : 1.1 - 0.1 * Math.min((age - 0.14) / 0.2, 1);
        const fade = 1 - Math.max(0, (age - 2.6) / 1);
        const drip = Math.max(0, age - 2.2) ** 2 * 30;
        g.save();
        g.globalAlpha = fade;
        g.translate(s.x * window.innerWidth, s.y * window.innerHeight + drip);
        g.rotate(s.spin);
        g.scale(scale, scale * (1 + drip / 900));
        g.drawImage(s.art, -s.size, -s.size, s.size * 2, s.size * 2);
        g.restore();
      }
      if (splats.length) raf = requestAnimationFrame(draw);
    };

    const onSplat = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      const size = Math.min(window.innerWidth, window.innerHeight) * (0.2 + Math.random() * 0.08);
      splats.push({ x, y, born: performance.now(), art: paint(size), size, spin: Math.random() * Math.PI });
      if (splats.length > 3) splats.shift();
      if (!raf) raf = requestAnimationFrame(draw);
    };
    window.addEventListener("web-splat", onSplat);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("web-splat", onSplat);
    };
  }, []);

  return <canvas ref={ref} className="screen-web" aria-hidden />;
};

export default ScreenWeb;
