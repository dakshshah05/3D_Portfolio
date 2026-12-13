import { useEffect, useState } from "react";
import { fallbackRepos, profile } from "./profile";

export type Repo = {
  name: string;
  language: string | null;
  homepage: string | null;
  html_url?: string;
  stargazers_count?: number;
  pushed_at?: string;
};

const KEY = "gh-repos-v1";
let inflight: Promise<Repo[]> | null = null;

const load = (): Promise<Repo[]> => {
  const cached = sessionStorage.getItem(KEY);
  if (cached) return Promise.resolve(JSON.parse(cached));
  if (!inflight) {
    inflight = fetch(
      `https://api.github.com/users/${profile.githubUser}/repos?per_page=100&sort=pushed`
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((list: (Repo & { fork: boolean })[]) => {
        const repos = list
          .filter((r) => !r.fork && r.name !== profile.githubUser && r.name !== "test-repo")
          .map(({ name, language, homepage, html_url, stargazers_count, pushed_at }) => ({
            name,
            language,
            homepage,
            html_url,
            stargazers_count,
            pushed_at,
          }));
        sessionStorage.setItem(KEY, JSON.stringify(repos));
        return repos;
      })
      .catch(() => fallbackRepos);
  }
  return inflight;
};

/** Live GitHub repos, falling back to a baked-in list when rate-limited/offline. */
export const useGitHub = () => {
  const [repos, setRepos] = useState<Repo[]>(fallbackRepos);
  useEffect(() => {
    let alive = true;
    load().then((r) => alive && setRepos(r));
    return () => {
      alive = false;
    };
  }, []);

  const languages: Record<string, number> = {};
  repos.forEach((r) => {
    const l = r.language || "Other";
    languages[l] = (languages[l] || 0) + 1;
  });
  return { repos, languages };
};
