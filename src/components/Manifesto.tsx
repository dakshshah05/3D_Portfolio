import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles/Manifesto.css";

gsap.registerPlugin(ScrollTrigger);

// *word* renders in the serif italic accent face
const STATEMENT =
  "I build *intelligent* products where machine learning meets *craft* — systems that think, interfaces that feel *alive*, and code with a reason for every line.";

const Manifesto = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const inner = el.querySelector<HTMLElement>(".mf-inner")!;
    const eye = el.querySelector<HTMLElement>(".mf-eye")!;
    // centre of the letter we fly through, relative to .mf-inner, ignoring transforms
    const eyeAt = () => {
      let x = eye.offsetWidth / 2;
      let y = eye.offsetHeight * 0.6; // the bowl of an "o" sits below the line box centre
      let n: HTMLElement | null = eye;
      while (n && n !== inner) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      return { x, y };
    };
    const aim = () => {
      const { x, y } = eyeAt();
      inner.style.transformOrigin = `${x}px ${y}px`;
    };
    const words = el.querySelectorAll<HTMLElement>(".mf-word");
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=320%",
          invalidateOnRefresh: true,
          onRefresh: aim,
          scrub: 0.6,
          pin: true,
        },
      });
      tl.fromTo(
        words,
        { opacity: 0.12, filter: "blur(6px)", y: 18 },
        {
          opacity: 1,
          filter: "blur(0px)",
          y: 0,
          stagger: 0.08,
          ease: "power2.out",
          duration: 0.6,
        },
      )
        .fromTo(
          ".mf-line",
          { scaleX: 0 },
          { scaleX: 1, ease: "none", duration: 1.2 },
          0,
        )
        .fromTo(
          ".mf-kicker span",
          { yPercent: 110 },
          { yPercent: 0, duration: 0.4 },
          0,
        )
        .to(
          ".mf-orb",
          { scale: 1.6, opacity: 0.8, ease: "none", duration: 2 },
          0,
        )
        // the camera lines up with the "o" in "code" and flies through it
        .set(words, { filter: "none" }, 3)
        .to(".mf-kicker, .mf-foot", { opacity: 0, duration: 0.4 }, 3)
        .to(
          inner,
          {
            x: () => el.offsetWidth / 2 - inner.offsetLeft - eyeAt().x,
            y: () => el.offsetHeight / 2 - inner.offsetTop - eyeAt().y,
            duration: 1.1,
            ease: "power2.inOut",
          },
          3,
        )
        .to(inner, { scale: 110, duration: 2.4, ease: "expo.in" }, 3)
        .to(".mf-orb", { opacity: 0, duration: 1.4 }, 3)
        .to(inner, { opacity: 0, duration: 0.25, ease: "none" }, 5.15);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    // stable wrapper: GSAP pinning inserts a pin-spacer around the section,
    // which must stay inside a node React owns
    <div className="manifesto-wrap">
      <section className="manifesto" ref={root}>
        <div className="mf-orb" aria-hidden />
        <div className="mf-inner">
          <p className="mf-kicker">
            <span>( manifesto — 01 )</span>
          </p>
          <h2 className="mf-text" aria-label={STATEMENT.replace(/\*/g, "")}>
            {STATEMENT.split(" ").map((w, i) => {
              // "*alive*," -> accent "alive" + plain ","
              const m = w.match(/^\*(.+)\*(.*)$/);
              return (
                <span key={i} className={`mf-word${m ? " mf-accent" : ""}`}>
                  {m ? m[1] : w === "code" ? <>c<span className="mf-eye">o</span>de</> : w}
                  {m && m[2] && <span className="mf-punct">{m[2]}</span>}{" "}
                </span>
              );
            })}
          </h2>
          <div className="mf-foot">
            <span className="mf-line" />
            <span>Daksh Kumar Shah — Bengaluru</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Manifesto;
