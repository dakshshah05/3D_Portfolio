import { useEffect, useRef } from "react";
import { FaGithub } from "react-icons/fa";
import { MdArrowOutward } from "react-icons/md";
import { useGitHub, Repo } from "../data/useGitHub";
import { profile } from "../data/profile";
import { initInteractions } from "./utils/interactions";
import "./styles/GitHubCarousel.css";

const LANG_DOT: Record<string, string> = {
  JavaScript: "#fbbf24",
  TypeScript: "#60a5fa",
  Python: "#5eead4",
};

const pretty = (n: string) => n.replace(/[-_]/g, " ");

const RepoCard = ({ r }: { r: Repo }) => (
  <a
    className="gh-card"
    href={r.homepage || r.html_url || `${profile.github}/${r.name}`}
    target="_blank"
    rel="noreferrer"
    data-tilt="12"
    data-cursor="disable"
  >
    <div className="gh-card-top">
      <FaGithub />
      {r.homepage ? <span className="gh-live">live</span> : <span className="gh-src">source</span>}
    </div>
    <h4>{pretty(r.name)}</h4>
    <div className="gh-card-bottom">
      <span className="gh-lang">
        <i style={{ background: LANG_DOT[r.language || ""] || "#94a3b8" }} />
        {r.language || "Mixed"}
      </span>
      <MdArrowOutward />
    </div>
  </a>
);

/** Two infinite, opposite-direction rows of live GitHub repos. Hover pauses a row. */
const GitHubCarousel = () => {
  const { repos } = useGitHub();
  const root = useRef<HTMLElement>(null);
  const half = Math.ceil(repos.length / 2);
  const rows = [repos.slice(0, half), repos.slice(half)];

  useEffect(() => initInteractions(root.current!), [repos]);

  return (
    <section className="gh-section" ref={root} id="github">
      <div className="gh-head">
        <p className="mm-kicker">// straight from github.com/{profile.githubUser}</p>
        <h2>
          Everything I've <em>shipped</em>
        </h2>
        <a className="gh-all" href={profile.github} target="_blank" rel="noreferrer" data-magnetic="0.3" data-cursor="disable">
          All repos <MdArrowOutward />
        </a>
      </div>
      {rows.map((row, i) => (
        <div className={`gh-row ${i ? "gh-reverse" : ""}`} key={i}>
          <div className="gh-track" style={{ "--dur": `${row.length * 5}s` } as React.CSSProperties}>
            {[...row, ...row].map((r, j) => (
              <RepoCard r={r} key={`${r.name}-${j}`} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
};

export default GitHubCarousel;
