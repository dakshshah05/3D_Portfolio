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
    const ripples: { x: number; y: number; radius: number; alpha: number }[] = [];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; hue: number; r: number }[] = [];
    const palette = [168, 172, 262, 290, 330];

    // Track mouse coordinates
    const onMouseMove = (e: MouseEvent) => {
      mousePos.x = e.clientX;
      mousePos.y = e.clientY;

      trailPoints.push({ x: e.clientX, y: e.clientY });
      if (trailPoints.length > maxPoints) {
        trailPoints.shift();
      }
    };

    // Track click for splash cursor ripple
    const onClick = (e: MouseEvent) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 5,
        alpha: 1,
      });
      // Splash: a burst of colour droplets
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2 + Math.random() * 7;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 1.5,
          life: 1,
          hue: palette[Math.floor(Math.random() * palette.length)],
          r: 2 + Math.random() * 4,
        });
      }
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("click", onClick);

    let animationId: number;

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

        ctx.strokeStyle = "rgba(94, 234, 212, 0.35)"; // Accent glow color
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#5eead4";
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

      // 4. Draw click ripples (Splash Cursor)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(94, 234, 212, ${ripple.alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#5eead4";
        ctx.stroke();

        ripple.radius += 3;
        ripple.alpha -= 0.035;

        if (ripple.alpha <= 0) {
          ripples.splice(i, 1);
        }
      }

      // 5. Splash droplets
      ctx.shadowBlur = 0;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.25;
        p.life -= 0.022;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 68%, ${p.life})`;
        ctx.fill();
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
