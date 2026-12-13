"use client";

import { useState } from "react";
import { mapGitHubRepository } from "@/lib/github-catalog";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface Repo { fullName: string; description: string; url: string; owner: string; language: string | null; stars: number; pushedAt: string | null; license: string | null; defaultBranch: string; topics: string[] }
const PRESETS = [
  { label: "Rust projects", query: "language:Rust stars:>100" },
  { label: "Rust + WebAssembly", query: "rust wasm language:Rust" },
  { label: "Linux desktop apps", query: "linux desktop app language:Rust" },
  { label: "Terminal tools", query: "terminal TUI language:Rust" },
  { label: "WASM & browser", query: "webassembly language:Rust" },
  { label: "Creative coding", query: "creative coding graphics language:Rust" },
  { label: "Linux software", query: "linux desktop open source" },
];
const FEATURED = [
  { name: "Tauri", owner: "tauri-apps/tauri", note: "Build smaller cross-platform desktop applications with web frontends and native Rust components." },
  { name: "Bevy", owner: "bevyengine/bevy", note: "A data-driven game engine built in Rust, with an expressive ECS architecture." },
  { name: "Iced", owner: "iced-rs/iced", note: "A cross-platform GUI library for Rust inspired by Elm." },
  { name: "Helix", owner: "helix-editor/helix", note: "A modal text editor built in Rust, with tree-sitter and language-server support." },
  { name: "Lapce", owner: "lapce/lapce", note: "A fast code editor written in Rust, focused on native performance and remote workflows." },
  { name: "Leptos", owner: "leptos-rs/leptos", note: "A full-stack Rust web framework with fine-grained reactivity and WebAssembly support." },
];
const CSS = `
.gd-page{max-width:1240px;padding-bottom:48px}.gd-hero{position:relative;overflow:hidden;margin:25px 0 18px;padding:27px;border:1px solid var(--color-border);border-radius:21px;background:radial-gradient(ellipse at 85% 5%,#a187ff2b,transparent 40%),radial-gradient(ellipse at 0 100%,#57e0bb16,transparent 43%),var(--color-surface)}.gd-hero h1{max-width:800px;margin:6px 0 10px;font-size:clamp(32px,5vw,54px);letter-spacing:-.055em;line-height:1.04}.gd-hero p{max-width:760px;color:var(--color-text-muted);font-size:12px;line-height:1.7}.gd-eyebrow{display:flex;align-items:center;gap:7px;color:#a9e9d5;font-size:9px;letter-spacing:.15em}.gd-search{display:flex;gap:9px;margin-top:17px}.gd-search input{min-width:0;flex:1;padding:12px 14px;border:1px solid var(--color-border);border-radius:11px;background:#050a12a6;color:var(--color-text);font:11px/1.5 ui-monospace,SFMono-Regular,monospace}.gd-presets{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}.gd-chip{border:1px solid var(--color-border);border-radius:999px;background:#ffffff06;color:var(--color-text-muted);padding:7px 10px;font-size:9px;cursor:pointer}.gd-chip:hover{border-color:#9ddcca55;color:var(--color-text)}.gd-state{margin:12px 0;color:var(--color-text-muted);font-size:10px}.gd-state.error{color:#ffaaa5}.gd-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}.gd-card{display:flex;flex-direction:column;min-width:0;padding:14px;border:1px solid var(--color-border);border-radius:15px;background:linear-gradient(145deg,#b6a4ff0b,transparent 55%),var(--color-surface)}.gd-card h2{margin:0;font-size:12px;overflow-wrap:anywhere}.gd-card p{flex:1;min-height:45px;color:var(--color-text-muted);font-size:9px;line-height:1.6}.gd-meta{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0 12px}.gd-tag{padding:4px 7px;border:1px solid #ffffff12;border-radius:999px;background:#ffffff07;color:var(--color-text-muted);font-size:8px}.gd-open{display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--color-border);color:#a9e9d5;font-size:9px;text-decoration:none}.gd-section{margin-top:27px}.gd-section h2{font-size:16px}.gd-feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.gd-feature{padding:13px;border:1px solid var(--color-border);border-radius:13px;background:#ffffff05}.gd-feature a{color:var(--color-text);font-size:11px;font-weight:700;text-decoration:none}.gd-feature p{margin:6px 0 0;color:var(--color-text-muted);font-size:9px;line-height:1.6}.gd-notice{display:flex;gap:8px;margin-top:15px;padding:11px 13px;border:1px solid var(--color-border);border-radius:11px;color:var(--color-text-subtle);font-size:9px;line-height:1.7}.gd-notice svg{flex:none;color:#a9e9d5}@media(max-width:850px){.gd-grid,.gd-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:540px){.gd-grid,.gd-feature-grid{grid-template-columns:1fr}.gd-hero{padding:20px}.gd-search{flex-direction:column}.gd-search .btn{min-height:40px}}
`;

export function GitHubDiscovery() {
  const [query, setQuery] = useState("language:Rust stars:>100");
  const [repos, setRepos] = useState<Repo[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [resultSource, setResultSource] = useState("server catalog");

  const search = async (requested = query) => {
    const clean = requested.trim();
    if (clean.length < 2 || clean.length > 80) { setError("Use a search between 2 and 80 characters."); return; }
    setQuery(clean); setBusy(true); setError(""); setSearched(true);
    try {
      let response = await fetch(`/api/catalog/github?q=${encodeURIComponent(clean)}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
      let payload = await response.json() as { items?: Repo[]; error?: string; retryAfterSeconds?: number };
      if (response.status === 502) {
        // A browser-side fallback keeps public discovery usable if a hosting runtime
        // cannot establish its outbound TLS chain. GitHub serves this public endpoint
        // with CORS; the query is still the user's explicit search text only.
        const params = new URLSearchParams({ q: clean, sort: "stars", order: "desc", per_page: "18" });
        response = await fetch(`https://api.github.com/search/repositories?${params}`, { headers: { Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(10_000) });
        const upstream = await response.json() as { items?: unknown[]; message?: string };
        if (!response.ok) throw new Error(response.status === 403 || response.status === 429 ? "GitHub’s public search limit was reached. Try again later." : upstream.message || `GitHub search failed (HTTP ${response.status}).`);
        const items = Array.isArray(upstream.items) ? upstream.items.map(mapGitHubRepository).filter((item): item is NonNullable<ReturnType<typeof mapGitHubRepository>> => item !== null) : [];
        setRepos(items); setResultSource("direct public GitHub API");
      } else {
        if (!response.ok) throw new Error(payload.error || `Search failed (HTTP ${response.status}).`);
        setRepos(Array.isArray(payload.items) ? payload.items : []); setResultSource("cached public GitHub catalog");
      }
    } catch (reason) {
      setRepos([]); setError(reason instanceof Error ? reason.message : "Could not search GitHub. Try again.");
    } finally { setBusy(false); }
  };

  return <><SiteHeader/><main className="page page-wide gd-page">
    <header className="gd-hero"><div className="gd-eyebrow"><Icon name="code" size={13}/> OPEN SOURCE · PROJECT DISCOVERY</div><h1>Find your next build.</h1><p>Explore GitHub projects across Rust, Linux desktop software, WebAssembly, terminal tools, and creative coding. Results are repository listings—not installs, endorsements, or code execution.</p>
      <form className="gd-search" onSubmit={(event) => { event.preventDefault(); void search(); }}><input value={query} maxLength={80} aria-label="Search GitHub repositories" placeholder="Rust WASM, Linux desktop, creative coding…"/><button className="btn primary" type="submit" disabled={busy}><Icon name="search" size={14}/>{busy ? "Searching…" : "Search GitHub"}</button></form>
      <div className="gd-presets" aria-label="Search topic shortcuts">{PRESETS.map((item) => <button type="button" className="gd-chip" key={item.label} disabled={busy} onClick={() => { setQuery(item.query); void search(item.query); }}>{item.label}</button>)}</div>
    </header>
    {error && <p className="gd-state error" role="alert">{error}</p>}
    {busy && <p className="gd-state" role="status">Searching GitHub’s public repository catalog…</p>}
    {searched && !busy && !error && <section><p className="gd-state">{repos.length ? `${repos.length} repositories · sorted by stars · ${resultSource} · query: ${query}` : `No repositories found for “${query}”. Try a broader topic.`}</p>{repos.length > 0 && <div className="gd-grid">{repos.map((repo) => <article className="gd-card" key={repo.fullName}><h2>{repo.fullName}</h2><p>{repo.description || "No description supplied by the repository."}</p><div className="gd-meta"><span className="gd-tag">{repo.language || "Language not set"}</span><span className="gd-tag">★ {repo.stars.toLocaleString()}</span>{repo.license && <span className="gd-tag">{repo.license}</span>}{repo.pushedAt && <span className="gd-tag">Updated {new Date(repo.pushedAt).toLocaleDateString()}</span>}{repo.topics.slice(0,3).map((topic) => <span className="gd-tag" key={topic}>{topic}</span>)}</div><a className="gd-open" href={repo.url} target="_blank" rel="noopener noreferrer">View source on GitHub <Icon name="arrowUpRight" size={13}/></a></article>)}</div>}</section>}
    <section className="gd-section"><h2>Rust &amp; creative coding starting points</h2><p className="page-subtitle">Curated project links to help you explore—check each project’s current license, release status, and platform support before using it.</p><div className="gd-feature-grid">{FEATURED.map((project) => <article className="gd-feature" key={project.owner}><a href={`https://github.com/${project.owner}`} target="_blank" rel="noopener noreferrer">{project.name} ↗</a><p>{project.note}</p></article>)}</div></section>
    <div className="gd-notice"><Icon name="shield" size={14}/><span><strong>Discovery, not installation.</strong> Search terms go to this app’s server endpoint, which queries GitHub’s public unauthenticated API with short-lived cache and rate limits. If the host cannot reach GitHub, the page retries against GitHub’s public CORS endpoint from your browser. Repository content is never run here. Omen has no connected GitHub account and does not install native Linux packages. Open a project on GitHub and review it yourself.</span></div>
  </main><style jsx global>{CSS}</style></>;
}
