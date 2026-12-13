import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { smoother } from "./Navbar";
import { profile } from "../data/profile";
import "./styles/MenuOverlay.css";

const links = [
  { label: "About", href: "#about", img: "/images/me/portrait.webp" },
  { label: "Meet me in 3D", href: "#meet", img: "/images/me/casual.webp" },
  { label: "Projects", href: "#work", img: "/images/goldenhour.webp" },
  { label: "Wins", href: "#achievements", img: "/images/owasp_ai.webp" },
  { label: "Dome", href: "#gallery", img: "/images/search_agent.webp" },
  { label: "GitHub", href: "#github", img: "/images/proofpilot.webp" },
  { label: "Contact", href: "#contact", img: "/images/maitri.webp" },
];

/** Fullscreen menu: circular clip reveal, staggered links, cursor-following image preview. */
const MenuOverlay = () => {
  const [open, setOpen] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLImageElement>(null);
  const tl = useRef<gsap.core.Timeline>();

  useEffect(() => {
    gsap.set(preview.current, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.8 });
    tl.current = gsap
      .timeline({ paused: true })
      .set(overlay.current, { visibility: "visible" })
      .fromTo(
        overlay.current,
        { clipPath: "circle(0% at calc(100% - 60px) 40px)" },
        { clipPath: "circle(150% at calc(100% - 60px) 40px)", duration: 0.9, ease: "power3.inOut" }
      )
      .fromTo(
        ".menu-link span",
        { yPercent: 110, rotate: 6 },
        { yPercent: 0, rotate: 0, stagger: 0.05, duration: 0.7, ease: "power3.out" },
        "-=0.35"
      )
      .fromTo(".menu-foot > *", { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.05 }, "-=0.4");
  }, []);

  useEffect(() => {
    if (open) {
      tl.current?.timeScale(1).play();
      smoother?.paused(true);
    } else {
      tl.current?.timeScale(1.6).reverse();
      smoother?.paused(false);
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    setTimeout(() => {
      if (smoother) smoother.scrollTo(href, true, "top top");
      else document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    }, 500);
  };

  const onMove = (e: React.MouseEvent) => {
    gsap.to(preview.current, { x: e.clientX, y: e.clientY, duration: 0.6, ease: "power3.out" });
  };

  return (
    <>
      <button
        className={`menu-btn ${open ? "is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        data-cursor="disable"
      >
        <span />
        <span />
      </button>
      <div className="menu-overlay" ref={overlay} onMouseMove={onMove} aria-hidden={!open}>
        <img className="menu-preview" ref={preview} alt="" />
        <nav className="menu-links">
          {links.map((l, i) => (
            <a
              key={l.href}
              href={l.href}
              className="menu-link"
              onClick={(e) => {
                e.preventDefault();
                go(l.href);
              }}
              onMouseEnter={() => {
                if (preview.current) preview.current.src = l.img;
                gsap.to(preview.current, { opacity: 1, scale: 1, rotate: (i % 2 ? 6 : -6), duration: 0.4 });
              }}
              onMouseLeave={() => gsap.to(preview.current, { opacity: 0, scale: 0.8, duration: 0.3 })}
              tabIndex={open ? 0 : -1}
              data-cursor="disable"
            >
              <em>{String(i + 1).padStart(2, "0")}</em>
              <span data-text={l.label}>{l.label}</span>
            </a>
          ))}
        </nav>
        <div className="menu-foot">
          <a href={`mailto:${profile.email}`} tabIndex={open ? 0 : -1}>{profile.email}</a>
          <a href={profile.github} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>LinkedIn</a>
          <a href={profile.resume} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>Resume</a>
        </div>
      </div>
    </>
  );
};

export default MenuOverlay;
