import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { achievements } from "../data/profile";
import "./styles/Achievements.css";

gsap.registerPlugin(ScrollTrigger);

/** Stack-scroll card stack: the section pins and each card slides over the last. */
const Achievements = () => {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".ach-card");
      gsap.set(cards, { yPercent: (i) => (i === 0 ? 0 : 120), rotate: (i) => (i % 2 ? 4 : -4) });
      gsap.set(cards[0], { rotate: 0 });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".ach-pin",
          start: "top top",
          end: () => `+=${cards.length * window.innerHeight * 0.6}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      cards.forEach((card, i) => {
        if (i === 0) return;
        tl.to(card, { yPercent: i * 2.5, rotate: 0, duration: 1, ease: "power2.out" }, i - 1).to(
          cards.slice(0, i),
          {
            scale: (j: number) => 1 - (i - j) * 0.05,
            filter: (j: number) => `brightness(${1 - (i - j) * 0.18})`,
            duration: 1,
          },
          i - 1
        );
      });
      tl.to(".ach-progress-bar", { scaleX: 1, ease: "none", duration: cards.length - 1 }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="achievements" ref={root} id="achievements">
      <div className="ach-pin">
        <div className="ach-side">
          <p className="mm-kicker">// receipts</p>
          <h2>
            Wins &amp; <em>certificates</em>
          </h2>
          <p className="ach-note">Keep scrolling — the cards stack up.</p>
          <div className="ach-progress">
            <div className="ach-progress-bar" />
          </div>
        </div>
        <div className="ach-stack">
          {achievements.map((a, i) => (
            <article
              className="ach-card"
              key={a.title}
              style={{ "--tone": a.tone, zIndex: i + 1 } as React.CSSProperties}
            >
              <div className="ach-top">
                <span className="ach-icon" aria-hidden>
                  {a.icon}
                </span>
                <span className="ach-date">{a.date}</span>
              </div>
              <h3>{a.title}</h3>
              <p className="ach-org">{a.org}</p>
              <p className="ach-blurb">{a.blurb}</p>
              <span className="ach-index">
                {String(i + 1).padStart(2, "0")} / {String(achievements.length).padStart(2, "0")}
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Achievements;
