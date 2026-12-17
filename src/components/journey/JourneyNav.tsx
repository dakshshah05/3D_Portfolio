import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { currentStation, flyTo, stations, WHOLE_PAGE } from "./stations";

/** The route as a side rail: shows where you are and flies you anywhere. */
const JourneyNav = () => {
  const [here, setHere] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: WHOLE_PAGE,
      onUpdate: () => {
        const n = currentStation();
        if (n !== current.current) setHere((current.current = n));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <nav className={`route${here === 0 ? " at-start" : ""}`} aria-label="Sections">
      {stations.map((s, k) => (
        <button
          key={s.label}
          className={k === here ? "is-here" : ""}
          aria-current={k === here ? "true" : undefined}
          onClick={() => flyTo(s.sel)}
          data-cursor="disable"
        >
          <span>{s.label}</span>
          <i aria-hidden />
        </button>
      ))}
    </nav>
  );
};

export default JourneyNav;
