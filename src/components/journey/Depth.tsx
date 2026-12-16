import { PropsWithChildren, useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ease = (x: number) => 1 - (1 - x) ** 3;

/**
 * Places a section in depth: it approaches from far away as it scrolls in and
 * flies past the viewer as it scrolls out. The outer box is never transformed,
 * so layout and ScrollTrigger measurements stay correct.
 */
const Depth = ({ children }: PropsWithChildren) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = outer.current!;
    const el = inner.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const clear = () => {
      el.style.transform = "";
      el.style.opacity = "";
    };
    const apply = (self: ScrollTrigger) => {
      const vh = window.innerHeight;
      const range = box.offsetHeight + vh;
      const travelled = self.progress * range;
      const into = Math.min(travelled / (vh * 0.7), 1);
      const out = Math.max(0, 1 - (range - travelled) / (vh * 0.5));
      if (into < 1) {
        const k = ease(into);
        el.style.transformOrigin = "50% 0";
        el.style.transform = `translateY(${(1 - k) * 12}vh) scale(${0.62 + 0.38 * k})`;
        el.style.opacity = String(Math.min(1, into * 1.5));
      } else if (out > 0) {
        el.style.transformOrigin = "50% 100%";
        el.style.transform = `scale(${1 + out * out * 0.9})`;
        el.style.opacity = String(1 - out);
      } else clear();
    };
    const st = ScrollTrigger.create({
      trigger: box,
      start: "top bottom",
      end: "bottom top",
      onUpdate: apply,
      onRefresh: apply,
    });
    // triggers inside must be measured without our transform
    ScrollTrigger.addEventListener("refreshInit", clear);
    return () => {
      ScrollTrigger.removeEventListener("refreshInit", clear);
      st.kill();
      clear();
    };
  }, []);

  return (
    <div className="depth" ref={outer}>
      <div ref={inner}>{children}</div>
    </div>
  );
};

export default Depth;
