import { useEffect, useRef } from "react";
import {
  Chart,
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  DoughnutController,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend,
} from "chart.js";
import { skills } from "../data/profile";

Chart.register(
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  DoughnutController,
  ArcElement,
  ChartTooltip,
  Legend
);
Chart.defaults.font.family = "Geist, sans-serif";
Chart.defaults.color = "#b3a3c4";

/** Animate a chart in only when it scrolls into view. */
const useInView = (ref: React.RefObject<HTMLElement>, cb: () => () => void) => {
  useEffect(() => {
    if (!ref.current) return;
    let cleanup: (() => void) | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !cleanup) {
          cleanup = cb();
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export const SkillRadar = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useInView(canvas, () => {
    const chart = new Chart(canvas.current!, {
      type: "radar",
      data: {
        labels: skills.map((s) => s.name),
        datasets: [
          {
            label: "Comfort level",
            data: skills.map((s) => s.level),
            borderColor: "#ffb938",
            backgroundColor: "rgba(255, 185, 56, 0.18)",
            pointBackgroundColor: "#b98cff",
            pointBorderColor: "#fff",
            pointRadius: 4,
            pointHoverRadius: 7,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1400, easing: "easeOutQuart" },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: (ctx) => skills[ctx.dataIndex].info,
            },
          },
        },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { display: false, stepSize: 25 },
            grid: { color: "rgba(255,255,255,0.08)" },
            angleLines: { color: "rgba(255,255,255,0.08)" },
            pointLabels: { color: "#efe6f2", font: { size: 12, weight: 500 } },
          },
        },
      },
    });
    return () => chart.destroy();
  });
  return <canvas ref={canvas} aria-label="Skill radar chart" role="img" />;
};

const LANG_COLORS: Record<string, string> = {
  JavaScript: "#fbbf24",
  TypeScript: "#8f9bff",
  Python: "#ffb938",
  HTML: "#f472b6",
  CSS: "#b98cff",
  Other: "#7c6a90",
};

export const LanguageDonut = ({ data }: { data: Record<string, number> }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart<"doughnut"> | null>(null);
  const labels = Object.keys(data);

  useInView(canvas, () => {
    chartRef.current = new Chart(canvas.current!, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: labels.map((l) => data[l]),
            backgroundColor: labels.map((l) => LANG_COLORS[l] || LANG_COLORS.Other),
            borderColor: "rgba(18, 10, 28,1)",
            borderWidth: 3,
            hoverOffset: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        animation: { animateRotate: true, duration: 1400 },
        plugins: {
          legend: {
            position: "right",
            labels: { color: "#efe6f2", boxWidth: 10, boxHeight: 10, usePointStyle: true },
          },
          tooltip: {
            callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed} repos` },
          },
        },
      },
    });
    return () => chartRef.current?.destroy();
  });

  // Live data can arrive after the chart is drawn.
  useEffect(() => {
    const c = chartRef.current;
    if (!c) return;
    c.data.labels = labels;
    c.data.datasets[0].data = labels.map((l) => data[l]);
    c.data.datasets[0].backgroundColor = labels.map(
      (l) => LANG_COLORS[l] || LANG_COLORS.Other
    );
    c.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(data)]);

  return <canvas ref={canvas} aria-label="GitHub languages chart" role="img" />;
};
