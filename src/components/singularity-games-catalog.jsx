"use client";

import { useCallback, useMemo, useState } from "react";
import { SINGULARITY_GAMES, SINGULARITY_GAME_ID } from "@/lib/singularity-arcade.js";
import { useGalaxy } from "./galaxy-provider";
import { AppErrorBoundary } from "./error-boundary";
import { Icon } from "./icons";
import { SingularityArcadeStage } from "./singularity-arcade-stage.jsx";

const CATEGORIES = ["All", "Favorites", "Arcade", "Puzzle", "Racing"];
const EMPTY_LIST = Object.freeze([]);

function gameRecentId(id) { return SINGULARITY_GAME_ID(id); }

export function SingularityGamesCatalog() {
  const { state, toggleFavorite, addRecentGame, logLaunch } = useGalaxy();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [playingId, setPlayingId] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const favorites = state.favoriteGames || EMPTY_LIST;
  const recents = state.recentGames || EMPTY_LIST;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SINGULARITY_GAMES.filter((game) => {
      const favorite = favorites.includes(gameRecentId(game.id));
      return (category === "All" || category === "Favorites" || game.category === category)
        && (category !== "Favorites" || favorite)
        && (!q || `${game.name} ${game.category} ${game.tag} ${game.description} ${game.controls}`.toLowerCase().includes(q));
    });
  }, [category, favorites, query]);
  const recentGames = useMemo(() => recents.map((id) => SINGULARITY_GAMES.find((game) => gameRecentId(game.id) === id)).filter(Boolean).slice(0, 4), [recents]);
  const open = useCallback((game) => {
    setPlayingId(game.id);
    addRecentGame(gameRecentId(game.id));
    logLaunch(game.name, `/books#singularity-arcade-${game.id}`, "integrated-game");
  }, [addRecentGame, logLaunch]);
  const close = useCallback(() => setPlayingId(""), []);
  const active = SINGULARITY_GAMES.find((game) => game.id === playingId);
  const card = (game) => {
    const favorite = favorites.includes(gameRecentId(game.id));
    return <article className="singularity-game-card" key={game.id} style={{ "--game-accent": game.accent }}>
      <div className="singularity-game-art" aria-hidden="true"><span><Icon name={game.category === "Puzzle" ? "code" : "game"} size={22}/></span></div>
      <div className="singularity-game-card-copy"><span className="singularity-game-badge">Integrated game · {game.category}</span><h3>{game.name}</h3><p>{game.description}</p><div className="singularity-game-meta"><span>{game.tag}</span><span>Local score</span></div><div className="singularity-game-card-actions"><button type="button" className="btn primary singularity-game-play" onClick={() => open(game)}><Icon name="play" size={13}/> Play</button><button type="button" className={`singularity-game-favorite ${favorite ? "active" : ""}`} onClick={() => toggleFavorite(gameRecentId(game.id))} aria-label={favorite ? `Remove ${game.name} from favorites` : `Add ${game.name} to favorites`} aria-pressed={favorite}><Icon name="heart" size={14} fill={favorite ? "currentColor" : "none"}/></button></div></div>
    </article>;
  };
  const toggleActiveFavorite = () => { if (active) toggleFavorite(gameRecentId(active.id)); };

  return <>
    <section id="singularity-arcade" className="singularity-catalog" aria-labelledby="singularity-catalog-title">
      <header className="catalog-toolbar singularity-catalog-heading"><div><p className="eyebrow"><Icon name="sparkles" size={13}/> Source integrated · original JavaScript game modules</p><h2 id="singularity-catalog-title">Singularity Arcade <span className="singularity-count">12</span></h2><p className="page-subtitle">Standalone canvas games from the Singularity source repository, loaded only when you start one.</p></div><a className="btn" href="https://tinyurl.com/opiumdotbest" target="_blank" rel="noopener noreferrer">Open original site <Icon name="arrowUpRight" size={13}/></a></header>
      <div className="singularity-catalog-controls"><label className="search-box"><Icon name="search" size={15}/><input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(12); }} placeholder="Search integrated games…" aria-label="Search Singularity Arcade"/></label><nav className="filter-row" aria-label="Singularity Arcade categories">{CATEGORIES.map((item) => <button type="button" key={item} className={`pill ${category === item ? "active" : ""}`} aria-pressed={category === item} onClick={() => { setCategory(item); setVisibleCount(12); }}>{item}</button>)}</nav></div>
      {recentGames.length > 0 && category === "All" && !query && <><h3 className="section-label">Recently played here</h3><div className="singularity-games-grid singularity-recents">{recentGames.map(card)}</div></>}
      <div className="singularity-games-grid">{filtered.slice(0, visibleCount).map(card)}</div>
      {filtered.length === 0 && <div className="empty-state"><Icon name={category === "Favorites" ? "heart" : "search"} size={26}/><h3>{category === "Favorites" ? "No saved arcade favorites" : "No matching games"}</h3><p>{category === "Favorites" ? "Tap a game’s heart to keep it here." : "Try another title or category."}</p></div>}
      {visibleCount < filtered.length && <div className="load-more-row"><button type="button" className="btn" onClick={() => setVisibleCount((value) => value + 12)}>Show more games</button></div>}
      <p className="singularity-source-note"><Icon name="info" size={13}/> These 12 games are bundled JavaScript modules from <a href="https://github.com/jaxsonwarren988-debug/singularity/tree/134bf1c8d9f4f3bcd85421b2e25263bde5dd643b" target="_blank" rel="noopener noreferrer">the Singularity repository at the inspected commit</a>. The repository tree had no license file; integration is at the request of the owner, who states they own the source site. Original site access was not verified.</p>
    </section>
    {active && <div className="viewer singularity-game-modal"><AppErrorBoundary label={active.name} onRetry={() => setPlayingId(active.id)}><SingularityArcadeStage key={active.id} gameId={active.id} favorite={favorites.includes(gameRecentId(active.id))} onToggleFavorite={toggleActiveFavorite} onClose={close}/></AppErrorBoundary></div>}
  </>;
}
