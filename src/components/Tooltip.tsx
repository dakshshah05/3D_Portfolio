import { PropsWithChildren, useEffect, useRef, useState } from "react";
import { createPopper, Instance, Placement } from "@popperjs/core";

type Props = PropsWithChildren<{ content: string; placement?: Placement }>;

/** Lightweight Popper.js tooltip: follows its anchor, flips at viewport edges. */
const Tooltip = ({ content, placement = "top", children }: Props) => {
  const anchor = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const popper = useRef<Instance | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!anchor.current || !tip.current) return;
    popper.current = createPopper(anchor.current, tip.current, {
      placement,
      modifiers: [
        { name: "offset", options: { offset: [0, 10] } },
        { name: "preventOverflow", options: { padding: 8 } },
        { name: "flip", options: { fallbackPlacements: ["bottom", "right", "left"] } },
      ],
    });
    return () => popper.current?.destroy();
  }, [placement]);

  useEffect(() => {
    if (open) popper.current?.update();
  }, [open]);

  return (
    <>
      <span
        ref={anchor}
        className="tt-anchor"
        tabIndex={0}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </span>
      <div ref={tip} role="tooltip" className={`tt ${open ? "tt-open" : ""}`}>
        {content}
        <div className="tt-arrow" data-popper-arrow />
      </div>
    </>
  );
};

export default Tooltip;
