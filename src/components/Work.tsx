import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, Project } from "../data/projects";
import { flyToProject, gaze, PROJECTS_SCROLL, PROJECT_LENGTH, PROJECT_STAY } from "./journey/stations";
import { smoother } from "./Navbar";
import "./styles/Work.css";

gsap.registerPlugin(ScrollTrigger);

const linkText = (p: Project) => (p.link.includes("github.com") ? "View the code" : "Visit the site");

/**
 * The projects, visited one island at a time. This section only pins the page
 * and shows the card for wherever the camera is; the islands themselves are
 * drawn by <Journey />.
 */
const Work = () => {
  const root = useRef<HTMLElement>(null);
  const [here, setHere] = useState(-1);
  const [open, setOpen] = useState<Project | null>(null);

  useEffect(() => {
    const el = root.current!;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: () => `+=${PROJECTS_SCROLL * window.innerHeight}`,
      pin: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const at = (self.progress * PROJECTS_SCROLL) / PROJECT_LENGTH;
        const i = Math.floor(at);
        const part = at - i;
        // no card while the camera is between two islands
        setHere(part <= PROJECT_STAY + 0.08 ? i : part > 0.88 ? i + 1 : -1);
      },
      onToggle: (self) => self.isActive && setHere((h) => Math.max(h, 0)),
    });
    return () => st.kill();
  }, []);

  // drag sideways to look around the island
  useEffect(() => {
    const el = root.current!;
    let x = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a, button")) return;
      gaze.held = true;
      x = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!gaze.held) return;
      gaze.yaw -= ((e.clientX - x) / window.innerWidth) * 5;
      x = e.clientX;
    };
    const up = () => (gaze.held = false);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    smoother?.paused(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => {
      smoother?.paused(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    // stable wrapper for GSAP's pin-spacer
    <div className="work-wrap" id="work" data-island="projects">
      <section className="work" ref={root} aria-label="Projects">
        <h2 className="work-heading">
          My <span>projects</span>
        </h2>
        {projects.map((p, i) => (
          <article className={`work-card${i === here ? " is-here" : ""}`} key={p.title} aria-hidden={i !== here}>
            <img src={p.image} alt="" loading="lazy" decoding="async" />
            <h3>{p.title}</h3>
            <p className="work-kind">{p.category}</p>
            <p className="work-tools">{p.tools}</p>
            <div className="work-actions">
              <button onClick={() => setOpen(p)} tabIndex={i === here ? 0 : -1} data-cursor="disable">
                Read more
              </button>
              <a href={p.link} target="_blank" rel="noreferrer" tabIndex={i === here ? 0 : -1} data-cursor="disable">
                {linkText(p)}
              </a>
            </div>
          </article>
        ))}
        <nav className="work-map" aria-label="Choose a project">
          {projects.map((p, i) => (
            <button
              key={p.title}
              className={i === here ? "is-here" : ""}
              aria-label={p.title}
              aria-current={i === here ? "true" : undefined}
              onClick={() => flyToProject(i)}
              data-cursor="disable"
            >
              <i aria-hidden />
            </button>
          ))}
        </nav>
        <p className="work-hint">Drag to look around</p>
      </section>

      {createPortal(
        <AnimatePresence>
      {open && (
        <div className="modal-root">
          {/* Blur Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            className="modal-backdrop"
          />

          {/* Expanded Card Modal */}
          <motion.div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={open.title}
            initial={{ opacity: 0, y: 60, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Close Button */}
            <button
              onClick={() => setOpen(null)}
              className="modal-close-btn"
              aria-label="Close modal"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            {/* Left Side: Image */}
            <div className="modal-image-side">
              <motion.img
                src={open.image}
                alt={open.title}
              />
              <div className="modal-image-gradient" />
            </div>

            {/* Right Side: Detailed Info */}
            <div className="modal-info-side">
              <motion.p
                className="modal-category"
              >
                {open.category}
              </motion.p>
              <motion.h3
                className="modal-title"
              >
                {open.title}
              </motion.h3>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ delay: 0.2 }}
                className="modal-scroll-content"
              >
                {open.content}

                <div className="project-detail-section">
                  <h4>Technologies Used</h4>
                  <p className="project-detail-tools">{open.tools}</p>
                </div>

                <a
                  href={open.link}
                  target="_blank"
                  rel="noreferrer"
                  className="modal-action-btn"
                >
                  {linkText(open)}
                </a>
              </motion.div>
            </div>
          </motion.div>
        </div>
      )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
};

export default Work;
