import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Gradient bar at the top of the viewport that tracks page progress. */
const ScrollProgress = () => {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    return () => st.kill();
  }, []);
  return <div className="scroll-progress" ref={bar} aria-hidden />;
};

export default ScrollProgress;
