import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles/Manifesto.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Cinematic outro before Contact: the lines rise in, then the whole statement
 * pushes toward the camera and dissolves as the page moves on.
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
          scrollTrigger: { trigger: el, start: "top 65%" },
        },
      );
      // hold the line crisp for the first part of the pin, then push through it
      gsap
        .timeline({
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "+=120%",
            scrub: 0.5,
            pin: true,
          },
        })
        .to({}, { duration: 0.45 })
        .fromTo(
          ".outro-stage",
          { scale: 1, opacity: 1, filter: "blur(0px)" },
          { scale: 2.4, opacity: 0, filter: "blur(10px)", ease: "power2.in", duration: 0.55 },
        );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    // stable wrapper: GSAP pinning inserts a pin-spacer around the section,
    // which must stay inside a node React owns
    <div className="outro-wrap">
      <section className="outro" ref={root}>
        <div className="outro-stage">
          <p className="outro-small">( next chapter )</p>
          <h2 className="outro-big">
            <span className="outro-row">
              <span>Let's build</span>
            </span>
            <span className="outro-row">
              <span>
                <em>what's next.</em>
              </span>
            </span>
          </h2>
        </div>
      </section>
    </div>
  );
};

export default Outro;
