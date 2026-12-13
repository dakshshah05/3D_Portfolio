import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { MdArrowOutward, MdLocationOn, MdSchool, MdBolt } from "react-icons/md";
import HoloPortrait from "./HoloPortrait";
import Tooltip from "./Tooltip";
import { SkillRadar, LanguageDonut } from "./Charts";
import { profile, skills } from "../data/profile";
import { useGitHub } from "../data/useGitHub";
import { projects } from "./Work";
import { initInteractions } from "./utils/interactions";
import "./styles/MeetMe.css";

gsap.registerPlugin(ScrollTrigger, SplitText);

const Counter = ({ to, label }: { to: number; label: string }) => {
  const el = useRef<HTMLSpanElement>(null);
  const val = useRef({ v: 0 });
  const entered = useRef(false);
  const target = useRef(to);
  target.current = to;

  const run = () =>
    gsap.to(val.current, {
      v: target.current,
      duration: 1.8,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => {
        if (el.current) el.current.textContent = Math.round(val.current.v).toString();
      },
    });

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: el.current,
      start: "top 90%",
      once: true,
      onEnter: () => {
        entered.current = true;
        run();
      },
    });
    return () => st.kill();
     
  }, []);

  // live data (e.g. GitHub) may arrive after the count already ran
  useEffect(() => {
    if (entered.current) run();
     
  }, [to]);

  return (
    <div className="mm-stat">
      <span className="mm-stat-num" ref={el}>
        0
      </span>
      <span className="mm-stat-label">{label}</span>
    </div>
  );
};

const Clock = () => {
  const fmt = () =>
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="mm-clock">{t}</span>;
};

const MeetMe = () => {
  const root = useRef<HTMLDivElement>(null);
  const { repos, languages } = useGitHub();
  const liveSites = repos.filter((r) => r.homepage).length;

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Text flow: words light up as the paragraph scrolls through
      const split = new SplitText(".mm-flow", { type: "words" });
      gsap.fromTo(
        split.words,
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.05,
          ease: "none",
          scrollTrigger: {
            trigger: ".mm-flow",
            start: "top 85%",
            end: "bottom 45%",
            scrub: true,
          },
        }
      );
      // Entrance reveal for bento cells
      gsap.from(".mm-cell", {
        y: 80,
        opacity: 0,
        rotateX: -12,
        transformOrigin: "50% 100%",
        stagger: 0.07,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: ".mm-grid", start: "top 80%" },
      });
      // Parallax on the headline
      gsap.to(".mm-head-big", {
        xPercent: -12,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
      });
    }, root);
    const off = initInteractions(root.current!);
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <section className="meetme section-container" id="meet" ref={root}>
      <div className="mm-head">
        <p className="mm-kicker">// the person behind the pixels</p>
        <h2 className="mm-head-big">
          Meet <em>Daksh</em> — in <span>3D</span>
        </h2>
      </div>

      <div className="mm-grid">
        <div className="mm-cell mm-portrait glass" data-spot>
          <span className="mm-badge">
            <span className="mm-live" /> Live 3D · built from my photo · move your cursor
          </span>
          <HoloPortrait />
        </div>

        <div className="mm-cell mm-bio glass" data-spot>
          <p className="mm-label">About</p>
          <p className="mm-flow">{profile.summary}</p>
        </div>

        <div className="mm-cell mm-now clay" data-tilt="8">
          <p className="mm-label">
            <MdBolt /> Right now
          </p>
          <h3>Head of Growth &amp; Operations</h3>
          <p className="mm-sub">Planigo · Bengaluru · since Aug 2025</p>
          <p className="mm-small">
            Growth with AI, automation and analytics — acquisition, retention and monetization.
          </p>
        </div>

        <div className="mm-cell mm-paper" data-tilt="14">
          <div className="polaroid">
            <img src="/images/me/casual.webp" alt="Daksh in a black polo and sunglasses" loading="lazy" />
            <span className="polaroid-cap">off-duty mode 😎</span>
            <span className="tape tape-a" />
            <span className="tape tape-b" />
          </div>
        </div>

        <div className="mm-cell mm-stats neo">
          <Counter to={repos.length} label="public repos" />
          <Counter to={projects.length} label="projects showcased" />
          <Counter to={liveSites} label="live deployments" />
          <Counter to={2} label="1st-place wins" />
        </div>

        <div className="mm-cell mm-edu clay" data-tilt="8">
          <p className="mm-label">
            <MdSchool /> Education
          </p>
          <h3>{profile.education.degree}</h3>
          <p className="mm-sub">
            {profile.education.school} · {profile.education.years}
          </p>
        </div>

        <div className="mm-cell mm-loc glass" data-spot>
          <p className="mm-label">
            <MdLocationOn /> {profile.location}
          </p>
          <Clock />
          <p className="mm-small">IST · usually replies within a day</p>
          <div className="mm-radar-dot" />
        </div>

        <div className="mm-cell mm-radar glass">
          <p className="mm-label">Skill map</p>
          <div className="mm-chart">
            <SkillRadar />
          </div>
        </div>

        <div className="mm-cell mm-langs glass">
          <p className="mm-label">GitHub languages · live</p>
          <div className="mm-chart">
            <LanguageDonut data={languages} />
          </div>
        </div>

        <div className="mm-cell mm-chips glass">
          <p className="mm-label">Hover a skill</p>
          <div className="mm-chip-wrap">
            {skills.map((s) => (
              <Tooltip key={s.name} content={s.info}>
                <span className="mm-chip">{s.name}</span>
              </Tooltip>
            ))}
          </div>
        </div>

        <a
          className="mm-cell mm-cta brutal"
          href={`mailto:${profile.email}`}
          data-magnetic="0.15"
          data-cursor="disable"
        >
          <span>Let's build something wild</span>
          <MdArrowOutward />
        </a>
      </div>
    </section>
  );
};

export default MeetMe;
