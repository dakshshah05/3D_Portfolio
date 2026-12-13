import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { createPortal } from "react-dom";
import { MdArrowOutward, MdClose } from "react-icons/md";
import { projects } from "./Work";
import "./styles/DomeGallery.css";

const COLS = 14;
const ROWS = [-26, 0, 26]; // latitude (deg)
const RADIUS = 620;

const TILE_W = 230;
const TILE_H = 150;
const PERSPECTIVE = 620; // must match .dome-stage perspective

const rad = (d: number) => (d * Math.PI) / 180;
/** Project a tile centre to stage-centred screen px, mirroring the CSS transforms. */
const project = (t: { lat: number; lon: number }, rx: number, ry: number) => {
  // tile: rotateY(lon) rotateX(lat) translateZ(-R) applied to the origin
  let x = 0;
  let y = 0;
  let z = -RADIUS;
  // rotateX(lat)
  [y, z] = [y * Math.cos(rad(t.lat)) - z * Math.sin(rad(t.lat)), y * Math.sin(rad(t.lat)) + z * Math.cos(rad(t.lat))];
  // rotateY(lon)
  [x, z] = [x * Math.cos(rad(t.lon)) + z * Math.sin(rad(t.lon)), -x * Math.sin(rad(t.lon)) + z * Math.cos(rad(t.lon))];
  // sphere: translateZ(R) rotateX(rx) rotateY(ry)
  [x, z] = [x * Math.cos(rad(ry)) + z * Math.sin(rad(ry)), -x * Math.sin(rad(ry)) + z * Math.cos(rad(ry))];
  [y, z] = [y * Math.cos(rad(rx)) - z * Math.sin(rad(rx)), y * Math.sin(rad(rx)) + z * Math.cos(rad(rx))];
  z += RADIUS;
  const depth = PERSPECTIVE - z;
  if (depth <= 40) return null;
  const s = PERSPECTIVE / depth;
  return { x: x * s, y: y * s, s };
};

type Tile = { lat: number; lon: number; p: (typeof projects)[number] };

const tiles: Tile[] = [];
let k = 0;
ROWS.forEach((lat, r) => {
  for (let c = 0; c < COLS; c++) {
    tiles.push({ lat, lon: (360 / COLS) * c + (r % 2 ? 360 / COLS / 2 : 0), p: projects[k++ % projects.length] });
  }
});

/** A draggable dome of project shots. You stand inside it; click a tile to zoom in. */
const DomeGallery = () => {
  const sphere = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Tile | null>(null);
  const zoomImg = useRef<HTMLImageElement>(null);
  const dragged = useRef(false);
  const openRef = useRef<(t: Tile, el: HTMLElement) => void>(() => {});

  useEffect(() => {
    const el = stage.current!;
    const rot = { x: -6, y: 0 };
    const vel = { x: 0, y: 0.06 };
    let dragging = false;
    let pressed = false;
    let start = { x: 0, y: 0 };
    let last = { x: 0, y: 0 };
    let raf = 0;
    let visible = false;

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const down = (e: PointerEvent) => {
      pressed = true;
      dragged.current = false;
      start = last = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!pressed) return;
      // only becomes a drag past a small threshold, so plain clicks still open tiles
      if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
        dragging = true;
        dragged.current = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add("grabbing");
      }
      if (!dragging) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      vel.y = dx * 0.12;
      vel.x = -dy * 0.08;
    };
    const up = (e: PointerEvent) => {
      // Browsers hit-test 3D tiles inside the smooth-scroll container unreliably,
      // so project every tile centre ourselves and take the nearest one.
      if (pressed && !dragging && e.type === "pointerup") {
        const stageRect = el.getBoundingClientRect();
        const cx = stageRect.left + stageRect.width / 2;
        const cy = stageRect.top + stageRect.height / 2;
        let best = -1;
        let bestD = Infinity;
        tiles.forEach((t, i) => {
          const p = project(t, rot.x, rot.y);
          if (!p) return;
          const sx = cx + p.x;
          const sy = cy + p.y;
          const hw = (TILE_W / 2) * p.s;
          const hh = (TILE_H / 2) * p.s;
          if (Math.abs(e.clientX - sx) > hw || Math.abs(e.clientY - sy) > hh) return;
          const d = Math.hypot(e.clientX - sx, e.clientY - sy) / p.s;
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (best >= 0) openRef.current(tiles[best], sphere.current!.children[best] as HTMLElement);
      }
      pressed = false;
      dragging = false;
      el.classList.remove("grabbing");
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      rot.y += vel.y;
      rot.x = Math.max(-22, Math.min(22, rot.x + vel.x));
      if (!dragging) {
        vel.y += (0.06 - vel.y) * 0.03; // ease back to idle spin
        vel.x *= 0.92;
      }
      if (sphere.current) {
        sphere.current.style.transform = `translateZ(${RADIUS}px) rotateX(${rot.x}deg) rotateY(${rot.y}deg)`;
        // Tiles behind the viewer break hit-testing and waste paint: hide them.
        const els = sphere.current.children;
        for (let i = 0; i < els.length; i++) {
          const front = Math.cos(((tiles[i].lon + rot.y) * Math.PI) / 180) > 0.05;
          const v = front ? "visible" : "hidden";
          const st = (els[i] as HTMLElement).style;
          if (st.visibility !== v) st.visibility = v;
        }
      }
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  // Immersive zoom-in: the clicked tile grows from its on-screen position
  const openTile = (t: Tile, from: HTMLElement) => {
    const r = from.getBoundingClientRect();
    setOpen(t);
    requestAnimationFrame(() => {
      if (!zoomImg.current) return;
      const target = zoomImg.current.getBoundingClientRect();
      gsap.fromTo(
        zoomImg.current,
        {
          x: r.left + r.width / 2 - (target.left + target.width / 2),
          y: r.top + r.height / 2 - (target.top + target.height / 2),
          scale: r.width / target.width,
          rotateY: 25,
        },
        { x: 0, y: 0, scale: 1, rotateY: 0, duration: 0.8, ease: "expo.out" }
      );
      gsap.fromTo(".dome-zoom-info > *", { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, delay: 0.25 });
    });
  };

  openRef.current = openTile;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section className="dome-section" id="gallery">
      <div className="dome-head">
        <p className="mm-kicker">// step inside</p>
        <h2>
          The <em>dome</em> gallery
        </h2>
        <p className="dome-hint">Drag to look around · click any frame to dive in</p>
      </div>
      <div className="dome-stage" ref={stage}>
        <div className="dome-sphere" ref={sphere}>
          {tiles.map((t, i) => (
            <button
              key={i}
              className="dome-tile"
              style={{
                transform: `rotateY(${t.lon}deg) rotateX(${t.lat}deg) translateZ(-${RADIUS}px)`,
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openTile(t, e.currentTarget);
                }
              }}
              aria-label={`Open ${t.p.title}`}
              data-cursor="disable"
            >
              <img src={t.p.image} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
        <div className="dome-vignette" />
      </div>

      {open &&
        createPortal(
        <div className="dome-zoom" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={open.p.title}>
          <div className="dome-zoom-inner" onClick={(e) => e.stopPropagation()}>
            <img ref={zoomImg} src={open.p.image} alt={open.p.title} />
            <div className="dome-zoom-info">
              <p className="mm-kicker">{open.p.category}</p>
              <h3>{open.p.title}</h3>
              <p className="dome-tools">{open.p.tools}</p>
              <a href={open.p.link} target="_blank" rel="noreferrer" className="dome-visit" data-cursor="disable">
                Visit project <MdArrowOutward />
              </a>
            </div>
            <button className="dome-close" onClick={() => setOpen(null)} aria-label="Close" data-cursor="disable">
              <MdClose />
            </button>
          </div>
        </div>
      , document.body)}
    </section>
  );
};

export default DomeGallery;
