import { useEffect, useRef } from "react";
import "./styles/Cursor.css";
import gsap from "gsap";

const Cursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let hover = false;
    const cursor = cursorRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    // Resize canvas to cover screen
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const mousePos = { x: 0, y: 0 };
    const cursorPos = { x: 0, y: 0 };
    const trailPoints: { x: number; y: number }[] = [];
    const maxPoints = 25;
    type Web = { x: number; y: number; fromX: number; fromY: number; age: number; angles: number[]; reach: number[] };
    const webs: Web[] = [];

    // Track mouse coordinates
    const onMouseMove = (e: MouseEvent) => {
      mousePos.x = e.clientX;
      mousePos.y = e.clientY;

      trailPoints.push({ x: e.clientX, y: e.clientY });
      if (trailPoints.length > maxPoints) {
        trailPoints.shift();
      }
    };

    // A click fires a thread from the nearest bottom corner; it opens into a web
    const onClick = (e: MouseEvent) => {
      if (webs.length > 5) webs.shift();
      const n = 11;
      const start = Math.random() * Math.PI;
      webs.push({
        x: e.clientX,
        y: e.clientY,
        fromX: e.clientX < canvas.width / 2 ? 0 : canvas.width,
        fromY: canvas.height,
        age: 0,
        angles: Array.from({ length: n }, (_, i) => start + ((i + (Math.random() - 0.5) * 0.6) / n) * Math.PI * 2),
        reach: Array.from({ length: n }, () => 52 + Math.random() * 34),
      });
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("click", onClick);

    let animationId: number;
    let last = performance.now();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const loop = () => {
      // 1. Move circular cursor
      if (!hover) {
        const delay = 6;
        cursorPos.x += (mousePos.x - cursorPos.x) / delay;
        cursorPos.y += (mousePos.y - cursorPos.y) / delay;
        cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`;
      }

      // 2. Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 3. Draw cursor trail
      if (trailPoints.length > 1) {
        ctx.beginPath();
        ctx.moveTo(trailPoints[0].x, trailPoints[0].y);

        for (let i = 1; i < trailPoints.length - 1; i++) {
          const xc = (trailPoints[i].x + trailPoints[i + 1].x) / 2;
          const yc = (trailPoints[i].y + trailPoints[i + 1].y) / 2;
          ctx.quadraticCurveTo(trailPoints[i].x, trailPoints[i].y, xc, yc);
        }

        ctx.strokeStyle = "rgba(255, 185, 56, 0.35)"; // Accent glow color
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#ffb938";
        ctx.stroke();

        // Inner core
        ctx.beginPath();
        ctx.moveTo(trailPoints[0].x, trailPoints[0].y);
        for (let i = 1; i < trailPoints.length - 1; i++) {
          const xc = (trailPoints[i].x + trailPoints[i + 1].x) / 2;
          const yc = (trailPoints[i].y + trailPoints[i + 1].y) / 2;
          ctx.quadraticCurveTo(trailPoints[i].x, trailPoints[i].y, xc, yc);
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }

      // Decay trail points slowly to fade trail when stationary
      if (trailPoints.length > 0) {
        trailPoints.shift();
      }

      // 4. Webs shot by clicks
      ctx.shadowBlur = 0;
      ctx.lineCap = "round";
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (let i = webs.length - 1; i >= 0; i--) {
        const w = webs[i];
        w.age += dt;
        if (w.age > 1.9) {
          webs.splice(i, 1);
          continue;
        }
        const fade = 1 - Math.max(0, (w.age - 1.1) / 0.8);
        const fly = Math.min(w.age / 0.12, 1);
        const open = still ? 1 : 1 - (1 - Math.min(Math.max(w.age - 0.1, 0) / 0.28, 1)) ** 3;
        const sag = Math.max(0, w.age - 1.1) ** 2 * 26; // lets go and drops at the end
        ctx.strokeStyle = `rgba(255, 246, 230, ${0.75 * fade})`;
        if (!still) {
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = Math.max(0, 1 - w.age / 0.7);
          ctx.beginPath();
          ctx.moveTo(w.fromX, w.fromY);
          ctx.quadraticCurveTo((w.fromX + w.x) / 2, (w.fromY + w.y) / 2 + 30 * w.age, w.fromX + (w.x - w.fromX) * fly, w.fromY + (w.y - w.fromY) * fly);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const n = w.angles.length;
        const px = (k: number, r: number) => w.x + Math.cos(w.angles[k % n]) * w.reach[k % n] * r * open;
        const py = (k: number, r: number) => w.y + sag * (1 + r) + Math.sin(w.angles[k % n]) * w.reach[k % n] * r * open;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          ctx.moveTo(px(k, 0), py(k, 0));
          ctx.lineTo(px(k, 1), py(k, 1));
        }
        ctx.stroke();
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (const r of [0.2, 0.36, 0.53, 0.71, 0.9]) {
          ctx.moveTo(px(0, r), py(0, r));
          for (let k = 1; k <= n; k++) {
            const mx = (px(k - 1, r) + px(k, r)) / 2;
            const my = (py(k - 1, r) + py(k, r)) / 2;
            ctx.quadraticCurveTo(mx + (w.x - mx) * 0.22, my + (w.y + sag - my) * 0.22, px(k, r), py(k, r));
          }
        }
        ctx.stroke();
      }

      animationId = requestAnimationFrame(loop);
    };

    loop();

    // Setup Hover Listeners
    const hoverElements = document.querySelectorAll("[data-cursor]");
    const enterListeners: any[] = [];
    const leaveListeners: any[] = [];

    hoverElements.forEach((item) => {
      const element = item as HTMLElement;
      
      const onEnter = (e: MouseEvent) => {
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();

        if (element.dataset.cursor === "icons") {
          cursor.classList.add("cursor-icons");
          gsap.to(cursor, { x: rect.left, y: rect.top, duration: 0.1 });
          cursor.style.setProperty("--cursorH", `${rect.height}px`);
          hover = true;
        }
        if (element.dataset.cursor === "disable") {
          cursor.classList.add("cursor-disable");
        }
      };

      const onLeave = () => {
        cursor.classList.remove("cursor-disable", "cursor-icons");
        hover = false;
      };

      element.addEventListener("mouseover", onEnter);
      element.addEventListener("mouseout", onLeave);

      enterListeners.push(onEnter);
      leaveListeners.push(onLeave);
    });

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("click", onClick);
      
      hoverElements.forEach((item, index) => {
        item.removeEventListener("mouseover", enterListeners[index]);
        item.removeEventListener("mouseout", leaveListeners[index]);
      });
    };
  }, []);

  return (
    <>
      <canvas className="cursor-trail-canvas" ref={canvasRef} />
      <div className="cursor-main" ref={cursorRef}></div>
    </>
  );
};

export default Cursor;
