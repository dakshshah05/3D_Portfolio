import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles/Manifesto.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Closing statement before Contact. The lines rise in from a mask and the
 * block drifts slightly with scroll; it never pins or fades out, so the page
 * doesn't go empty here.
 */
const Outro = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".outro-row > span",
        { yPercent: 115, rotate: 4 },
        {
          yPercent: 0,
          rotate: 0,
          stagger: 0.12,
          duration: 1.2,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 75%" },
        },
      );
      gsap.fromTo(
        ".outro-stage",
        { scale: 0.92, yPercent: 12 },
        {
          scale: 1,
          yPercent: -6,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div className="outro-wrap">
      <section className="outro" ref={root}>
        <div className="outro-stage">
          <p className="outro-small">( next chapter )</p>
          <h2 className="outro-big">
            <span className="outro-row">
              <span>Got an idea?</span>
            </span>
            <span className="outro-row">
              <span>
                <em>Let's build it.</em>
              </span>
            </span>
          </h2>
        </div>
      </section>
    </div>
  );
};

export default Outro;
