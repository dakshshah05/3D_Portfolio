/**
 * Global micro-interactions, wired by data attributes so any component can opt in:
 *   data-tilt     → 3D tilt toward the pointer, with a moving glare
 *   data-magnetic → element is pulled toward the pointer (hover force)
 *   data-spot     → radial spotlight that follows the pointer (--mx / --my)
 * Returns a cleanup function.
 */
export function initInteractions(root: ParentNode = document): () => void {
  const fine = window.matchMedia("(pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cleanups: (() => void)[] = [];
  if (!fine || reduce) return () => {};

  root.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
    if (el.dataset.tiltBound) return;
    el.dataset.tiltBound = "1";
    const max = Number(el.dataset.tilt) || 10;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${
          (px - 0.5) * max
        }deg) translateZ(0)`;
        el.style.setProperty("--gx", `${px * 100}%`);
        el.style.setProperty("--gy", `${py * 100}%`);
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.transform = "";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      delete el.dataset.tiltBound;
    });
  });

  root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    if (el.dataset.magBound) return;
    el.dataset.magBound = "1";
    const strength = Number(el.dataset.magnetic) || 0.35;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    };
    const leave = () => {
      el.style.transform = "";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      delete el.dataset.magBound;
    });
  });

  root.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => {
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    el.addEventListener("pointermove", move);
    cleanups.push(() => el.removeEventListener("pointermove", move));
  });

  return () => cleanups.forEach((c) => c());
}
