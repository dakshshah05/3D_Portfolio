import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "../Work";

gsap.registerPlugin(ScrollTrigger);

// .dive-stage sets a 1000px perspective: a screen at z = 1000 reaches the lens
const GAP = 620;
const FIRST = -1500;

// off-centre position of each screen, in vw / vh; the last one is dead ahead
const SPOTS = [
  [-27, -12], [28, 10], [-25, 19], [26, -20], [-31, 2], [30, -4],
  [-22, -23], [24, 22], [-29, 14], [29, -14], [-26, -6],
];

/** Pinned fly-through: project screens hang in space and you travel between them. */
const ProjectDive = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const shots = gsap.utils.toArray<HTMLElement>(".dive-shot");
      const title = el.querySelector<HTMLElement>(".dive-title")!;
      const lastIndex = shots.length - 1;
      const total = -(FIRST - lastIndex * GAP) + 800;
      const cam = { z: 0 };
      const clamp = gsap.utils.clamp(0, 1);

      const render = () => {
        const spread = window.innerWidth < 900 ? 0.75 : 1;
        shots.forEach((shot, i) => {
          const z = FIRST - i * GAP + cam.z;
          const final = i === lastIndex;
          const far = clamp((z + 4200) / 1800);
          const near = clamp(final ? (800 - z) / 130 : (760 - z) / 420);
          const alpha = far * near;
          shot.style.visibility = alpha > 0.01 ? "visible" : "hidden";
          if (alpha <= 0.01) return;
          const [x, y] = final ? [0, 0] : SPOTS[i % SPOTS.length];
          const turn = final ? 0 : x > 0 ? -22 : 22;
          shot.style.opacity = String(alpha);
          shot.style.transform =
            `translate(-50%, -50%) translate3d(${x * spread}vw, ${y}vh, ${z}px) rotateY(${turn}deg)`;
        });
        title.style.transform = `translate(-50%, -50%) translateZ(${Math.min(cam.z * 0.75, 900)}px)`;
        title.style.opacity = String(clamp(1 - (cam.z - 250) / 750));
      };
      render();

      gsap.to(cam, {
        z: total,
        ease: "none",
        onUpdate: render,
        scrollTrigger: { trigger: el, start: "top top", end: "+=420%", pin: true, scrub: 0.5 },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    // stable wrapper for GSAP's pin-spacer
    <div className="dive-wrap">
      <section className="dive" ref={root}>
        <div className="dive-stage">
          {projects.map((p) => (
            // decorative here; the carousel right below is the interactive list
            <figure className="dive-shot" key={p.title} aria-hidden>
              <img src={p.image} alt="" decoding="async" />
              <figcaption>{p.title}</figcaption>
            </figure>
          ))}
          <h2 className="dive-title">
            {projects.length} projects.
            <br />
            Fly through them.
          </h2>
        </div>
      </section>
    </div>
  );
};

export default ProjectDive;
