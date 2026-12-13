"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { mapGitHubRepository } from "@/lib/github-catalog";
import { Icon } from "./icons";
import { useGalaxy } from "./galaxy-provider";

interface Repo { fullName: string; description: string; url: string; language: string | null; stars: number; license: string | null; pushedAt: string | null; topics: string[] }
const QUICK_SEARCHES = [
  ["Rust", "language:Rust stars:>100"],
  ["Web apps", "web app open source"],
  ["Productivity", "productivity app open source"],
  ["Design", "design tool open source"],
  ["Games", "game engine open source"],
  ["Plugins", "plugin framework open source"],
  ["Security", "security tools open source"],
  ["Linux desktop", "linux desktop app open source"],
  ["WebAssembly", "wasm language:Rust"],
  ["Creative coding", "creative coding graphics language:Rust"],
] as const;
const STARTERS = [
  { name: "Tauri", repo: "tauri-apps/tauri", description: "Build cross-platform desktop apps with web frontends and native Rust components.", language: "Rust" },
  { name: "Bevy", repo: "bevyengine/bevy", description: "A data-driven Rust game engine for ambitious interactive projects.", language: "Rust" },
  { name: "Helix", repo: "helix-editor/helix", description: "A modal text editor with tree-sitter and language-server support.", language: "Rust" },
  { name: "Leptos", repo: "leptos-rs/leptos", description: "A full-stack Rust web framework with WebAssembly support.", language: "Rust · WASM" },
  { name: "Iced", repo: "iced-rs/iced", description: "A cross-platform GUI library for Rust inspired by Elm.", language: "Rust · GUI" },
  { name: "Lapce", repo: "lapce/lapce", description: "A Rust code editor exploring native performance and remote workflows.", language: "Rust · Editor" },
];
const CSS = `
.gps{margin:28px 0 8px;padding:clamp(16px,2.5vw,25px);border:1px solid var(--color-border);border-radius:18px;background:radial-gradient(ellipse at 90% 0,#aa93ff14,transparent 42%),linear-gradient(135deg,#71dec20b,transparent 58%),var(--color-surface)}.gps-head{display:flex;justify-content:space-between;align-items:flex-start;gap:15px}.gps-head h2{margin:2px 0 6px;font-size:19px;letter-spacing:-.03em}.gps-head p{max-width:670px;margin:0;color:var(--color-text-muted);font-size:10px;line-height:1.65}.gps-kicker{display:flex;align-items:center;gap:6px;color:#a8ead7;font-size:8px;letter-spacing:.14em}.gps-search{display:flex;gap:8px;margin-top:14px}.gps-search input{flex:1;min-width:140px;padding:10px 12px;border:1px solid var(--color-border);border-radius:9px;background:#050911a8;color:var(--color-text);font:10px/1.5 ui-monospace,SFMono-Regular,monospace}.gps-search select{min-width:90px;padding:8px;border:1px solid var(--color-border);border-radius:9px;background:#10131d;color:var(--color-text);font-size:9px}.gps-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.gps-chip{padding:6px 9px;border:1px solid var(--color-border);border-radius:999px;background:#ffffff06;color:var(--color-text-muted);font-size:8px;cursor:pointer}.gps-chip:hover{color:var(--color-text);border-color:#a7e9d54d}.gps-state{margin:10px 0 0;color:var(--color-text-muted);font-size:9px}.gps-state.error{color:#ffaaa5}.gps-cancel,.gps-more{padding:5px 8px;border:1px solid var(--color-border);border-radius:7px;background:#ffffff06;color:var(--color-text);font-size:9px}.gps-more{display:block;margin:12px auto 0}.gps-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.gps-card{display:flex;flex-direction:column;gap:5px;min-width:0;padding:11px;border:1px solid var(--color-border);border-radius:11px;background:#ffffff04}.gps-card strong{font-size:10px}.gps-card p{flex:1;margin:0;color:var(--color-text-muted);font-size:9px;line-height:1.55}.gps-meta{color:var(--color-text-subtle);font-size:8px}.gps-topics{display:flex;flex-wrap:wrap;gap:4px}.gps-topics span{padding:3px 5px;border-radius:999px;background:#89baff12;color:#b7d4ff;font-size:7px}.gps-actions{display:flex;align-items:center;gap:8px;margin-top:4px;padding-top:7px;border-top:1px solid var(--color-border)}.gps-actions a{display:flex;align-items:center;justify-content:space-between;flex:1;color:#a8ead7;font-size:8px;text-decoration:none}.gps-actions button,.gps-saved button{padding:4px 7px;border:1px solid var(--color-border);border-radius:7px;background:#ffffff06;color:var(--color-text-muted);font-size:8px}.gps-saved{display:grid;gap:7px;margin-top:12px;padding-top:10px;border-top:1px solid var(--color-border);font-size:9px}.gps-saved>div{display:flex;gap:7px;flex-wrap:wrap}.gps-saved>div>span{display:flex;align-items:center;gap:5px;padding:4px 6px;border:1px solid var(--color-border);border-radius:8px}.gps-saved a{color:#a8ead7;text-decoration:none}.gps-privacy{display:flex;gap:6px;align-items:flex-start;margin:11px 0 0;color:var(--color-text-subtle);font-size:8px;line-height:1.6}.gps-privacy svg{flex:none;color:#a8ead7}@media(max-width:700px){.gps-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gps-head{flex-direction:column}}@media(max-width:700px){.gps-search{flex-wrap:wrap}.gps-search input{flex:1 1 100%}.gps-search select{flex:1}}@media(max-width:440px){.gps-grid{grid-template-columns:1fr}.gps-search{flex-direction:column}.gps-search select{width:100%}}
`;

export function GitHubProjectShelf() {
  const { state, update } = useGalaxy();
  const savedRepos = useMemo(() => new Set(state.savedGitHubRepos || []), [state.savedGitHubRepos]);
  const [query, setQuery] = useState("language:Rust stars:>100");
  const [results, setResults] = useState<Repo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [sort, setSort] = useState<"stars" | "updated" | "forks">("stars");
  const [language, setLanguage] = useState("any");
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const requestId = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const debounceTimer = useRef<number | null>(null);

  useEffect(() => () => { controller.current?.abort(); if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current); }, []);

  const search = async (value = query, requestedPage = 1, append = false) => {
    if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current);
    const clean = value.trim();
    if (clean.length < 2 || clean.length > 80) { setError("Enter a search between 2 and 80 characters."); return; }
    const id = ++requestId.current;
    controller.current?.abort();
    const activeController = new AbortController();
    controller.current = activeController;
    const timeout = window.setTimeout(() => activeController.abort(), 12_000);
    const searchQuery = language === "any" || /(?:^|\\s)language:/i.test(clean) ? clean : `${clean} language:${language}`;
    setQuery(clean); setBusy(true); setError("");
    if (!append) { setResults(null); setPage(0); setHasMore(false); }
    try {
      const apiParams = new URLSearchParams({ q: searchQuery, sort, page: String(requestedPage) });
      let response = await fetch(`/api/catalog/github?${apiParams}`, { headers: { Accept: "application/json" }, signal: activeController.signal });
      let payload = await response.json() as { items?: Repo[]; error?: string; totalCount?: number; hasMore?: boolean };
      let items: Repo[], count: number, more: boolean, resultSource: string;
      if (response.status === 502) {
        const params = new URLSearchParams({ q: searchQuery, sort, order: "desc", per_page: "18", page: String(requestedPage) });
        response = await fetch(`https://api.github.com/search/repositories?${params}`, { headers: { Accept: "application/vnd.github+json" }, signal: activeController.signal });
        const upstream = await response.json() as { items?: unknown[]; total_count?: number; message?: string };
        if (!response.ok) throw new Error(response.status === 403 || response.status === 429 ? "GitHub’s public search limit was reached. Try again later." : upstream.message || `GitHub returned HTTP ${response.status}.`);
        items = Array.isArray(upstream.items) ? upstream.items.map(mapGitHubRepository).filter((repo): repo is NonNullable<ReturnType<typeof mapGitHubRepository>> => repo !== null) : [];
        count = typeof upstream.total_count === "number" ? upstream.total_count : 0;
        resultSource = "GitHub public API";
        more = requestedPage * 18 < count;
      } else {
        if (!response.ok) throw new Error(payload.error || `Search failed (HTTP ${response.status}).`);
        items = Array.isArray(payload.items) ? payload.items : [];
        count = payload.totalCount || 0; more = Boolean(payload.hasMore); resultSource = "public GitHub catalog";
      }
      if (id !== requestId.current) return;
      setResults((previous) => append && previous ? [...previous, ...items] : items);
      setTotalCount(count); setHasMore(more); setPage(requestedPage); setSource(resultSource);
    } catch (reason) {
      if (id !== requestId.current) return;
      if (activeController.signal.aborted) setError("Search timed out or was canceled. Retry when you’re ready.");
      else setError(reason instanceof Error ? reason.message : "Could not search GitHub. Try again.");
    } finally {
      window.clearTimeout(timeout);
      if (id === requestId.current) setBusy(false);
    }
  };

  const projects: Repo[] = results === null ? STARTERS.map((project) => ({ fullName: project.repo, description: project.description, url: `https://github.com/${project.repo}`, language: project.language, stars: 0, license: null, pushedAt: null, topics: [] })) : results;
  const toggleRepoSaved = (repo: string) => update((current) => ({ ...current, savedGitHubRepos: savedRepos.has(repo) ? current.savedGitHubRepos.filter((item) => item !== repo) : [...current.savedGitHubRepos, repo].slice(-200) }));
  return <section id="open-source-projects" className="gps" aria-labelledby="gps-title">
    <div className="gps-head"><div><div className="gps-kicker"><Icon name="code" size={12}/> BUILT INTO THE APP STORE · OPEN SOURCE</div><h2 id="gps-title">Explore projects to build with</h2><p>Rust editors, desktop frameworks, game engines, WASM, Linux software, and creative coding. Search and preview repositories right here—no jumping out to install anything.</p></div></div>
    <form className="gps-search" onSubmit={(event) => { event.preventDefault(); void search(); }}><input value={query} maxLength={80} aria-label="Search open-source projects on GitHub" placeholder="Search Rust, Linux, WASM, creative coding…" onChange={(event) => { const value = event.target.value; setQuery(value); if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current); if (value.trim().length >= 2) debounceTimer.current = window.setTimeout(() => void search(value), 550); }}/><select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Filter by programming language"><option value="any">Any language</option><option value="Rust">Rust</option><option value="TypeScript">TypeScript</option><option value="JavaScript">JavaScript</option><option value="Python">Python</option><option value="Go">Go</option></select><select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Sort GitHub repositories"><option value="stars">Most stars</option><option value="updated">Recently updated</option><option value="forks">Most forks</option></select><button className="btn primary" type="submit" disabled={busy}><Icon name="search" size={13}/>{busy ? "Searching…" : "Search projects"}</button></form>
    <div className="gps-chips" aria-label="Project search shortcuts">{QUICK_SEARCHES.map(([name, searchQuery]) => <button type="button" className="gps-chip" disabled={busy} key={name} onClick={() => void search(searchQuery)}>{name}</button>)}</div>
    {error && <p className="gps-state error" role="alert">{error}</p>}
    {busy && <p className="gps-state" role="status">Searching public GitHub repositories… <button type="button" className="gps-cancel" onClick={() => { controller.current?.abort(); requestId.current++; setBusy(false); }}>Cancel</button></p>}
    {results !== null && !busy && !error && <p className="gps-state">{results.length} of {totalCount.toLocaleString()} repositories · {source} · “{query}”</p>}
    {!results?.length && results !== null && !busy && !error ? <p className="gps-state">No matches. Try a broader search.</p> : <div className="gps-grid">{projects.map((project) => <article key={project.fullName} className="gps-card"><strong>{project.fullName}</strong><p>{project.description || "No description supplied by this repository."}</p><span className="gps-meta">{project.language || "Open source"}{results !== null ? ` · ★ ${project.stars.toLocaleString()}${project.license ? ` · ${project.license}` : ""}` : " · Community project"}{project.pushedAt ? ` · Updated ${new Date(project.pushedAt).toLocaleDateString()}` : ""}</span>{project.topics?.length > 0 && <div className="gps-topics">{project.topics.slice(0, 4).map((topic) => <span key={topic}>{topic}</span>)}</div>}<div className="gps-actions"><a href={project.url} target="_blank" rel="noopener noreferrer">View repository <Icon name="arrowUpRight" size={12}/></a><button type="button" aria-pressed={savedRepos.has(project.fullName)} onClick={() => toggleRepoSaved(project.fullName)}>{savedRepos.has(project.fullName) ? "Saved ✓" : "Save"}</button></div></article>)}</div>}
    {results !== null && hasMore && !busy && <button className="gps-more" type="button" onClick={() => void search(query, page + 1, true)}>Load more repositories</button>}
    {savedRepos.size > 0 && <div className="gps-saved"><strong>Saved repositories · {savedRepos.size}</strong><div>{[...savedRepos].map((repo) => <span key={repo}><a href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer">{repo}</a><button type="button" aria-label={`Remove ${repo} from saved repositories`} onClick={() => toggleRepoSaved(repo)}>×</button></span>)}</div></div>}
    <p className="gps-privacy"><Icon name="shield" size={12}/> Search results are repository listings only. This site does not run project code, install Linux packages, or claim to verify each project’s safety. Review the source, license, and release details before using.</p>
    <style jsx global>{CSS}</style>
  </section>;
}
