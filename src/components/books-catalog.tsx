"use client";

import { useEffect, useMemo, useState } from "react";
import type { Game } from "@/lib/types";
import { useGalaxy } from "./galaxy-provider";
import { AppErrorBoundary } from "./error-boundary";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";
import { SingularityGamesCatalog } from "./singularity-games-catalog.jsx";

const SOURCE = "/g"; // local proxy — hides the upstream game origin completely
const PAGE_SIZE = 24; // smaller initial page for a fast first paint on large libraries

export function BooksCatalog() {
  const { state, toggleFavorite, addRecentGame, logLaunch } = useGalaxy();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [active, setActive] = useState<Game | null>(null);
  const [gameLoaded, setGameLoaded] = useState(false);
  const [gameSlow, setGameSlow] = useState(false);
  const [gameError, setGameError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/books/gmes.json", { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setGames)
      .catch((e) => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const selectFilter = (value: string) => { setFilter(value); setVisible(PAGE_SIZE); };
  useEffect(() => {
    if (!active || gameLoaded) return;
    const timeout = window.setTimeout(() => setGameSlow(true), 18_000);
    return () => window.clearTimeout(timeout);
  }, [active, gameLoaded, reloadKey]);

  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", handler);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", handler); };
  }, [active]);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    games.forEach((game) => game.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag]) => tag);
  }, [games]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((game) => {
      const matchesQuery = !q || game.title.toLowerCase().includes(q) || game.tags.some((tag) => tag.toLowerCase().includes(q));
      const matchesFilter = filter === "all" || (filter === "favorites" ? state.favoriteGames.includes(game.file_name) : game.tags.includes(filter));
      return matchesQuery && matchesFilter;
    });
  }, [games, query, filter, state.favoriteGames]);

  const recent = useMemo(() => state.recentGames.map((id) => games.find((game) => game.file_name === id)).filter((game): game is Game => Boolean(game)).slice(0, 6), [games, state.recentGames]);
  const openGame = (game: Game) => { setGameLoaded(false); setGameSlow(false); setGameError(false); setActive(game); addRecentGame(game.file_name); logLaunch(game.title, `${SOURCE}/${game.file_name}`, "embedded"); };
  const randomGame = () => { if (games.length) openGame(games[Math.floor(Math.random() * games.length)]); };

  const card = (game: Game) => {
    const favorite = state.favoriteGames.includes(game.file_name);
    return (
      <article key={game.file_name} className="media-card">
        <img src={`/books/${game.thumb}`} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.parentElement?.classList.add("image-error"); }}/>
        <button className="card-hit" aria-label={`Play ${game.title}`} onClick={() => openGame(game)}/>
        <button className={`card-action ${favorite ? "active" : ""}`} aria-pressed={favorite} aria-label={favorite ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`} title={favorite ? "Remove from favorites" : "Add to favorites"} onClick={(e) => { e.stopPropagation(); toggleFavorite(game.file_name); }}><Icon name="heart" size={15} fill={favorite ? "currentColor" : "none"}/></button>
        <div className="media-overlay" aria-hidden="true"><span className="media-name">{game.title}</span><span className="media-tag">{game.tags.length ? game.tags.join(" · ") : game.origin}</span></div>
      </article>
    );
  };

  return (
    <>
      <SiteHeader/>
      <main className="page page-wide">
        <SingularityGamesCatalog />
        <div className="catalog-toolbar"><div><p className="eyebrow"><Icon name="book" size={13}/> The complete collection</p><h1 className="page-heading">All Books</h1><p className="page-subtitle">{games.length || "…"} games and interactive experiences, ready to play.</p></div><button className="btn" onClick={randomGame} disabled={!games.length}><Icon name="shuffle" size={16}/> Open a random game</button></div>
        <div className="catalog-toolbar">
          <label className="search-box"><Icon name="search" size={17}/><input value={query} onChange={(e) => { setQuery(e.target.value); setVisible(PAGE_SIZE); }} placeholder="Search Books or Tags" autoComplete="off"/></label>
          <div className="filter-row"><button className={`pill ${filter === "all" ? "active" : ""}`} onClick={() => selectFilter("all")}>All</button><button className={`pill ${filter === "favorites" ? "active" : ""}`} onClick={() => selectFilter("favorites")}><Icon name="heart" size={13}/> Favorites</button>{tags.map((tag) => <button key={tag} className={`pill ${filter === tag ? "active" : ""}`} onClick={() => selectFilter(tag)}>{tag}</button>)}</div>
        </div>
        {loading ? <div className="catalog-grid">{Array.from({length:12}).map((_,i) => <div key={i} className="media-card" style={{background:"linear-gradient(110deg,var(--color-surface-2),var(--color-surface-3),var(--color-surface-2))",backgroundSize:"200% 100%",animation:"shimmer 1.4s infinite"}}/>)}</div> : error ? <div className="empty-state"><Icon name="info" size={30}/><h3>Catalog unavailable</h3><p>Refresh the page to try loading the collection again.</p></div> : <>
          {recent.length > 0 && filter === "all" && !query && <><h2 className="section-label">Recently played</h2><div className="catalog-grid">{recent.map(card)}</div></>}
          <h2 className="section-label">{filter === "favorites" ? "Your Favorites" : filter === "all" ? "All Books" : filter} <span style={{opacity:.45}}>· {filtered.length}</span></h2>
          {filtered.length ? <><div className="catalog-grid">{filtered.slice(0, visible).map(card)}</div>{visible < filtered.length && <div className="load-more-row"><button className="btn" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Load more <Icon name="chevron" size={14} style={{transform:"rotate(90deg)"}}/></button></div>}</> : <div className="empty-state"><Icon name={filter === "favorites" ? "heart" : "search"} size={30}/><h3>{filter === "favorites" ? "No favorites yet" : "No games found"}</h3><p>{filter === "favorites" ? "Tap the heart on any game to keep it here." : "Try another title or tag."}</p></div>}
        </>}
      </main>
      {active && (
        <div className="viewer">
          <div className="viewer-bar">
            <button className="icon-btn" onClick={() => setActive(null)} title="Back to library" aria-label="Back to library"><Icon name="left" /></button>
            <button className="icon-btn" onClick={() => { setGameLoaded(false); setGameSlow(false); setReloadKey((k) => k + 1); }} title="Reload" aria-label="Reload game"><Icon name="reload" /></button>
            <span className="viewer-title">{active.title}</span>
            <button className={`icon-btn ${state.favoriteGames.includes(active.file_name) ? "active" : ""}`} onClick={() => toggleFavorite(active.file_name)} title="Favorite" aria-label="Toggle favorite"><Icon name="heart" size={17} fill={state.favoriteGames.includes(active.file_name) ? "currentColor" : "none"} /></button>
            <a className="btn" href={`${SOURCE}/${active.file_name}`} target="_blank" rel="noopener noreferrer">Open tab <Icon name="external" size={14} /></a>
          </div>
          <div className="viewer-stage-wrap">
            <AppErrorBoundary label={active.title} onRetry={() => { setGameLoaded(false); setReloadKey((k) => k + 1); }}>
              {!gameLoaded && (
                <div className="frame-loading">
                  <Icon name="game" size={28} />
                  {gameSlow ? (
                    <>
                      <span>This game is taking longer than expected.</span>
                      <span>The frame event cannot confirm whether the game is playable.</span>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                        <a className="btn" href={`${SOURCE}/${active.file_name}`} target="_blank" rel="noopener noreferrer">Open in new tab</a>
                        <button className="btn" onClick={() => { setGameSlow(false); setReloadKey((k) => k + 1); }}>Retry</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span>Loading {active.title}…</span>
                      <span className="loading-line" />
                    </>
                  )}
                </div>
              )}
              <iframe
                key={`${active.file_name}-${reloadKey}`}
                className="viewer-frame"
                src={`${SOURCE}/${active.file_name}`}
                title={active.title}
                sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-pointer-lock allow-presentation"
                allow="autoplay; fullscreen; gamepad"
                onLoad={() => setGameLoaded(true)}
              />
            </AppErrorBoundary>
          </div>
        </div>
      )}
    </>
  );
}
