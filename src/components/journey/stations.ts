import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "../../data/projects";
import { smoother } from "../Navbar";

/** Sections on the side rail. `at` is where the trip to one ends, if not its top. */
export const stations = [
  { sel: ".landing-section", label: "Start" },
  { sel: "#about", label: "About" },
  { sel: ".whatIDO", label: "What I do" },
  { sel: ".career-section", at: "[data-island=career]", label: "Experience" },
  { sel: "#meet", at: "[data-island=meet]", label: "Meet me" },
  { sel: "#achievements", at: "[data-island=wins]", label: "Wins" },
  { sel: "#work", label: "Projects" },
  { sel: "#gallery", label: "Gallery" },
  { sel: "#github", at: "[data-island=github]", label: "GitHub" },
  { sel: ".techstack", at: "[data-island=tech]", label: "Tech stack" },
  { sel: "#contact", label: "Contact" },
];

/** Every island, in the order the camera reaches them. */
export const islands = ["career", "meet", "wins", ...projects.map((p) => p.title), "github", "tech", "contact"];

/** Scroll length of one project, in screen heights, and the part spent looking at it. */
export const PROJECT_LENGTH = 0.8;
export const PROJECT_STAY = 0.58;
export const PROJECTS_SCROLL = (projects.length - 1 + PROJECT_STAY) * PROJECT_LENGTH;

/** Where the hero's hand is on screen, in pixels, written every frame by the scene. */
export const heroScreen = { x: 0, y: 0, on: false };

/** Drag to look around: written by the projects section, read by the camera. */
export const gaze = { yaw: 0, held: false };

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
/** The camera is settled at an island from `from` to `to`; `open` is when text covers it. */
type Visit = { island: number; from: number; to: number; open: number };
let stops: Stop[] = [];
let visits: Visit[] = [];

const measure = () => {
  const y = scrollTop();
  const vh = window.innerHeight;
  // sections inside <Depth> are scaled while off screen; its outer box is not
  const topOf = (el: Element) => (el.closest(".depth") ?? el).getBoundingClientRect().top + y;

  stops = [];
  stations.forEach((s, index) => {
    const el = (s.at && document.querySelector(s.at)) || document.querySelector(s.sel);
    if (!el) return; // lazy or desktop-only sections may be missing
    const top = index === 0 ? 0 : topOf(el);
    if (!stops.length || top > stops[stops.length - 1].top) stops.push({ index, top });
  });

  visits = [];
  document.querySelectorAll<HTMLElement>("[data-island]").forEach((el) => {
    const id = el.dataset.island!;
    const from = topOf(el);
    const last = visits[visits.length - 1];
    if (last) last.to = Math.max(last.from + 1, from - vh);
    if (id === "projects") {
      projects.forEach((p, i) => {
        const start = from + i * PROJECT_LENGTH * vh;
        const to = start + PROJECT_STAY * PROJECT_LENGTH * vh;
        // the sections after the last project scroll in over its island
        visits.push({ island: islands.indexOf(p.title), from: start, to, open: i === projects.length - 1 ? to + vh * 0.4 : Infinity });
      });
    } else {
      const open = id === "contact" ? Infinity : from + el.offsetHeight - vh * 0.85;
      visits.push({ island: islands.indexOf(id), from, to: pageHeight() - vh, open });
    }
  });
};

/** Re-measure whenever ScrollTrigger does. Returns a cleanup function. */
export const watchStations = () => {
  measure();
  ScrollTrigger.addEventListener("refresh", measure);
  return () => ScrollTrigger.removeEventListener("refresh", measure);
};

const unit = (x: number) => Math.min(Math.max(x, 0), 1);

/**
 * Where the camera is. a -> b is the leg being flown (a is -1 before the first
 * island), `travel` how far along it we are, `stay` how far through the visit
 * to `a`, and `cover` how much page text lies over the scene.
 */
export const whereAmI = () => {
  const y = scrollTop();
  const vh = window.innerHeight;
  let i = visits.length - 1;
  while (i >= 0 && visits[i].from > y) i--;
  const here = visits[i];
  const next = visits[i + 1];
  if (!here) return { a: -1, b: next?.island ?? 0, travel: 0, stay: next ? unit(y / next.from) : 0, cover: 0 };
  const cover = unit((y - here.open) / (vh * 0.5)) * (1 - unit((y - here.to) / (vh * 0.5)));
  const stay = unit((y - here.from) / Math.max(here.to - here.from, 1));
  const travel = next ? unit((y - here.to) / Math.max(next.from - here.to, 1)) : 0;
  return { a: here.island, b: next?.island ?? here.island, travel, stay, cover };
};

/** Index of the section being read, for the side rail. */
export const currentStation = () => {
  const y = scrollTop() + window.innerHeight * 0.5;
  return stops.reduce((best, s) => (s.top <= y ? s.index : best), 0);
};

const flyToY = (target: () => number | undefined) => {
  const goal = target();
  if (goal === undefined) return;
  const top = Math.min(goal, pageHeight() - window.innerHeight);
  // tween scrollTop: smoother.scrollTo() mis-scales numbers when speed isn't 1
  const flight = gsap.to(smoother, {
    scrollTop: top,
    duration: gsap.utils.clamp(1, 3, Math.abs(top - scrollTop()) / 3500),
    ease: "power2.inOut",
    overwrite: true,
    // late-loading sections can move the target mid-flight: correct on arrival
    onComplete: () => {
      const now = target();
      if (now !== undefined && Math.abs(now - goal) > 20) flyToY(target);
    },
  });
  // scrolling by hand takes back control
  const stopFlight = () => flight.kill();
  window.addEventListener("wheel", stopFlight, { once: true, passive: true });
  window.addEventListener("touchstart", stopFlight, { once: true, passive: true });
};

/** Smoothly travel to a section, using its measured (untransformed) position. */
export const flyTo = (sel: string) => {
  const find = () => stops.find((s) => stations[s.index].sel === sel)?.top;
  if (smoother && find() !== undefined) flyToY(find);
  else document.querySelector(sel)?.scrollIntoView({ behavior: "smooth" });
};

/** Travel to one project's island. */
export const flyToProject = (i: number) =>
  flyToY(() => {
    const v = visits.find((s) => s.island === islands.indexOf(projects[i].title));
    return v && v.from + (v.to - v.from) * 0.4;
  });
