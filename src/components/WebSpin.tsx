import { useMemo } from "react";

const SPOKES = 16;
const RINGS = 13;

/** A web that spins itself as `percent` goes from 0 to 100. */
const WebSpin = ({ percent }: { percent: number }) => {
  const { spokes, rings } = useMemo(() => {
    // uneven like a real one, but the same on every visit
    const jitter = (i: number, k: number) => (Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1) - 0.5;
    const angle = Array.from({ length: SPOKES }, (_, i) => ((i + jitter(i, 1) * 0.5) / SPOKES) * Math.PI * 2);
    const reach = angle.map((_, i) => 1 + jitter(i, 2) * 0.25);
    const at = (i: number, r: number) => {
      const s = i % SPOKES;
      return [Math.cos(angle[s]) * r * reach[s], Math.sin(angle[s]) * r * reach[s]];
    };
    const spokes = angle.map((_, i) => {
      const [x, y] = at(i, 760);
      return `M0 0L${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    const rings = Array.from({ length: RINGS }, (_, n) => {
      const r = 34 + (n / RINGS) ** 1.25 * 560;
      let d = "";
      for (let i = 0; i <= SPOKES; i++) {
        const [x, y] = at(i, r + ((i % SPOKES) / SPOKES) * 20);
        if (!i) d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        else {
          const [a, b] = at(i - 1, r);
          d += `Q${(((a + x) / 2) * 0.84).toFixed(1)} ${(((b + y) / 2) * 0.84).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
      }
      return d;
    });
    return { spokes, rings };
  }, []);

  return (
    <svg className="web-spin" viewBox="-640 -400 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {spokes.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={{ strokeDashoffset: 1 - Math.min(percent / 35, 1) }} />
      ))}
      {rings.map((d, i) => (
        <path
          key={`r${i}`}
          d={d}
          pathLength={1}
          className="web-ring"
          style={{ strokeDashoffset: 1 - Math.min(Math.max(((percent - 20) / 80) * RINGS - i, 0), 1) }}
        />
      ))}
    </svg>
  );
};

export default WebSpin;
