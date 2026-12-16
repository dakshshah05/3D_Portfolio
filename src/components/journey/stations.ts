import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { smoother } from "../Navbar";

/** Every section is a place on one continuous route through the 3D world. */
export const stations = [
  { sel: ".landing-section", label: "Start" },
  { sel: "#about", label: "About" },
  { sel: ".whatIDO", label: "What I do" },
  { sel: ".manifesto-wrap", label: "" },
  { sel: ".career-section", label: "Experience" },
  { sel: "#meet", label: "Meet me" },
  { sel: "#achievements", label: "Wins" },
  { sel: ".dive-wrap", label: "" },
  { sel: "#work", label: "Projects" },
  { sel: "#gallery", label: "Gallery" },
  { sel: "#github", label: "GitHub" },
  { sel: ".techstack", label: "Tech stack" },
  { sel: ".outro-wrap", label: "" },
  { sel: "#contact", label: "Contact" },
];

export const scrollTop = () => (smoother ? smoother.scrollTop() : window.scrollY);

/**
 * Full page height. Not document.scrollHeight: ScrollSmoother runs at speed 1.7,
 * so the scrollbar's range is shorter than the content it moves.
 */
export const pageHeight = () =>
  document.getElementById("smooth-content")?.offsetHeight ?? document.documentElement.scrollHeight;

/** 0 at the top of the page, 1 at the very bottom. */
export const pageProgress = () =>
  Math.min(Math.max(scrollTop() / Math.max(pageHeight() - window.innerHeight, 1), 0), 1);

/** Trigger end for "the whole page"; "max" stops early because of that same speed. */
export const WHOLE_PAGE = 1e6;

type Stop = { index: number; top: number };
let stops: Stop[] = [];

const measure = () => {
  const y = scrollTop();
  stops = [];
  stations.forEach((s, index) => {
    const el = document.querySelector(s.sel);
    if (!el) return; // lazy or desktop-only sections may be missing
    // sections inside <Depth> are scaled while off screen; its outer box is not
    const box = el.closest(".depth") ?? el;
    const top = index === 0 ? 0 : box.getBoundingClientRect().top + y;
    if (!stops.length || top > stops[stops.length - 1].top) stops.push({ index, top });
  });
  stops.push({ index: stations.length, top: pageHeight() });
};

/** Re-measure whenever ScrollTrigger does. Returns a cleanup function. */
export const watchStations = () => {
  measure();
  ScrollTrigger.addEventListener("refresh", measure);
  return () => ScrollTrigger.removeEventListener("refresh", measure);
};

/** Smoothly travel to a section, using its measured (untransformed) position. */
export const flyTo = (sel: string) => {
  const stop = stops.find((s) => stations[s.index]?.sel === sel);
  if (!smoother || !stop) {
    document.querySelector(sel)?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  // tween scrollTop: smoother.scrollTo() mis-scales numbers when speed isn't 1
  const top = Math.min(stop.top, pageHeight() - window.innerHeight);
  const flight = gsap.to(smoother, {
    scrollTop: top,
    duration: gsap.utils.clamp(1, 3, Math.abs(top - scrollTop()) / 3500),
    ease: "power2.inOut",
    overwrite: true,
    // late-loading sections can move the target mid-flight: correct on arrival
    onComplete: () => {
      const now = stops.find((s) => s.index === stop.index);
      if (now && Math.abs(now.top - stop.top) > 20) flyTo(sel);
    },
  });
  // scrolling by hand takes back control
  const stopFlight = () => flight.kill();
  window.addEventListener("wheel", stopFlight, { once: true, passive: true });
  window.addEventListener("touchstart", stopFlight, { once: true, passive: true });
};

/**
 * Position on the route, in stations (2.5 = halfway through the third).
 * Travel is quick across the border between two places and slow inside one.
 */
export const routePosition = () => {
  if (stops.length < 2) return 0;
  const y = scrollTop() + window.innerHeight * 0.5;
  let i = stops.length - 2;
  while (i > 0 && stops[i].top > y) i--;
  const a = stops[i];
  const b = stops[i + 1];
  const p = Math.min(Math.max((y - a.top) / Math.max(b.top - a.top, 1), 0), 1);
  const eased = 0.45 * p + 0.55 * (4 * (p - 0.5) ** 3 + 0.5);
  return a.index + (b.index - a.index) * eased;
};
