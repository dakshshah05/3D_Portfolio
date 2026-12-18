import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { MdArrowOutward, MdCopyright } from "react-icons/md";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { heroScreen } from "./journey/stations";
import "./styles/Contact.css";

gsap.registerPlugin(ScrollTrigger);

const TITLE = "Contact";

/** A small web glued where a thread held the card. */
const Knot = ({ className }: { className: string }) => (
  <svg className={`contact-knot ${className}`} viewBox="-50 -50 100 100" aria-hidden>
    {Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const r = 40 + ((i * 7) % 5) * 3;
      return <path key={i} d={`M0 0L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`} />;
    })}
    {[12, 22, 32].map((r) => (
      <circle key={r} r={r} />
    ))}
  </svg>
);

/**
 * Contact arrives as a catch: the card hangs off screen, the hero fires two
 * threads at it and yanks it into place, the threads go slack and snap, and
 * the heading lowers itself on silk.
 */
const Contact = () => {
  const section = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = section.current!;
    const el = card.current!;
    const svg = lines.current!;
    const paths = Array.from(svg.querySelectorAll("path"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const letters = root.querySelectorAll<HTMLElement>(".contact-title span");
    const items = root.querySelectorAll<HTMLElement>(".contact-box > *");
    const knots = root.querySelectorAll<SVGElement>(".contact-knot");
    const web = { reach: 0, sag: 0, fade: 0 };
    const hand = { x: 0, y: 0 };
    const pull = { x: 0, y: 0 };

    // where the threads start: the hero's hand, or above the screen if out of view
    const source = () => {
      if (heroScreen.on) Object.assign(hand, { x: heroScreen.x, y: heroScreen.y });
      else Object.assign(hand, { x: window.innerWidth * 0.8, y: -40 });
    };
    // the card's two corners nearest the hand
    const grips = () => {
      const r = el.getBoundingClientRect();
      const right = hand.x > r.left + r.width / 2;
      const below = hand.y > r.top + r.height / 2;
      const x = right ? r.right : r.left;
      const y = below ? r.bottom : r.top;
      return Math.abs(hand.x - (r.left + r.width / 2)) > Math.abs(hand.y - (r.top + r.height / 2))
        ? [[x, r.top + r.height * 0.18], [x, r.bottom - r.height * 0.18]]
        : [[r.left + r.width * 0.2, y], [r.right - r.width * 0.2, y]];
    };
    const draw = () => {
      if (web.fade >= 1) {
        svg.style.opacity = "0";
        return;
      }
      svg.style.opacity = String(1 - web.fade);
      if (heroScreen.on) Object.assign(hand, { x: heroScreen.x, y: heroScreen.y });
      grips().forEach(([gx, gy], i) => {
        const ex = hand.x + (gx - hand.x) * web.reach;
        const ey = hand.y + (gy - hand.y) * web.reach;
        const len = Math.hypot(ex - hand.x, ey - hand.y);
        const mx = (hand.x + ex) / 2;
        const my = (hand.y + ey) / 2 + web.sag * len * 0.35 + (i ? 6 : -6) * (1 - web.reach);
        paths[i].setAttribute("d", `M${hand.x.toFixed(1)} ${hand.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      });
    };

    const ctx = gsap.context(() => {
      const hide = () => {
        source();
        // start beyond the screen, on the far side from the hand
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2 - Number(gsap.getProperty(el, "x"));
        const cy = r.top + r.height / 2 - Number(gsap.getProperty(el, "y"));
        const dx = cx - hand.x;
        const dy = cy - hand.y;
        const d = Math.hypot(dx, dy) || 1;
        const away = Math.max(window.innerWidth, window.innerHeight) * 0.95;
        pull.x = (dx / d) * away;
        pull.y = (dy / d) * away;
        gsap.set(el, { x: pull.x, y: pull.y, rotate: dx < 0 ? -14 : 14 });
        gsap.set(letters, { yPercent: -900, "--thread": 1 });
        gsap.set(items, { opacity: 0, y: 18 });
        gsap.set(knots, { scale: 0 });
        Object.assign(web, { reach: 0, sag: 0, fade: 0 });
        svg.style.opacity = "0";
      };
      hide();

      const tl = gsap.timeline({ paused: true, onUpdate: draw });
      tl.call(() => {
        source();
        const [[gx, gy]] = grips();
        window.dispatchEvent(
          new CustomEvent("hero-fire", {
            detail: { x: gsap.utils.clamp(0, window.innerWidth, gx), y: gsap.utils.clamp(0, window.innerHeight, gy) },
          }),
        );
      })
        .to(web, { reach: 1, duration: 0.22, ease: "power2.out" })
        // the yank, overshooting and swinging back
        .to(el, { x: 0, y: 0, duration: 1.05, ease: "back.out(1.5)" }, ">0.08")
        .to(el, { rotate: 0, duration: 1.4, ease: "elastic.out(1.1, 0.4)" }, "<")
        .to(web, { sag: 0.04, duration: 0.3 }, "<")
        // the threads go slack and let go, leaving their knots
        .to(web, { sag: 0.5, duration: 0.45, ease: "power1.in" }, ">-0.35")
        .to(knots, { scale: 1, duration: 0.5, ease: "back.out(2.5)", stagger: 0.08 }, "<")
        .to(web, { fade: 1, duration: 0.35 }, ">-0.15")
        // the heading lowers itself on silk, then the threads pull back up
        .to(letters, { yPercent: 0, duration: 0.9, ease: "bounce.out", stagger: 0.07 }, "<-0.3")
        .to(letters, { "--thread": 0, duration: 0.5, ease: "power2.in", stagger: 0.05 }, ">-0.2")
        .to(items, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.04 }, "<-0.4");

      ScrollTrigger.create({
        trigger: root,
        start: "top 55%",
        onEnter: () => tl.play(0),
        onLeaveBack: () => {
          tl.pause(0);
          hide();
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div className="contact-section section-container" id="contact" ref={section}>
      {createPortal(
        <svg className="contact-threads" ref={lines} aria-hidden>
          <path />
          <path />
        </svg>,
        document.body,
      )}
      <div className="contact-container" ref={card}>
        <Knot className="knot-a" />
        <Knot className="knot-b" />
        <h3 className="contact-title" aria-label={TITLE}>
          {TITLE.split("").map((c, i) => (
            <span key={i} aria-hidden>
              {c}
            </span>
          ))}
        </h3>
        <div className="contact-flex">
          <div className="contact-box">
            <h4>Connect</h4>
            <p>
              <a href="mailto:dakshshah215@gmail.com" data-cursor="disable">
                dakshshah215@gmail.com
              </a>
            </p>
            <p>
              <a href="tel:7665424588" data-cursor="disable">
                +91 7665424588
              </a>
            </p>
            <p>
              <a href="https://linkedin.com/in/daksh-kumar-shah" target="_blank" rel="noreferrer" data-cursor="disable">
                LinkedIn — daksh-kumar-shah
              </a>
            </p>
            <h4>Education</h4>
            <p>Bachelor of Computer Applications (BCA), Christ (Deemed to be University), Bengaluru — 2024–2027</p>
          </div>
          <div className="contact-box">
            <h4>Social</h4>
            <a href="https://github.com/dakshshah05" target="_blank" rel="noreferrer" data-cursor="disable" className="contact-social">
              GitHub <MdArrowOutward />
            </a>
            <a
              href="https://linkedin.com/in/daksh-kumar-shah"
              target="_blank"
              rel="noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              LinkedIn <MdArrowOutward />
            </a>
          </div>
          <div className="contact-box">
            <h2>
              Designed and Developed <br /> by <span>Daksh Kumar Shah</span>
            </h2>
            <h5>
              <MdCopyright /> 2026
            </h5>
            <p className="contact-credit">
              Spider-Man model:{" "}
              <a href="https://sketchfab.com/3d-models/spiderman-no-way-home-4e33ff9ba0404d3abf60cc3e069b4dcd" target="_blank" rel="noreferrer">
                "Spiderman no way home"
              </a>{" "}
              by GavrielBaryshnikov,{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                CC BY 4.0
              </a>
              , rigged and animated for this site.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
