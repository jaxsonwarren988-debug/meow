"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CLOUD_GAMING_CARDS } from "@/lib/lumen";
import type { Game } from "@/lib/types";
import { useGalaxy } from "./galaxy-provider";
import { AppErrorBoundary } from "./error-boundary";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

const SOURCE = "/g"; // local proxy — hides the upstream game origin completely

export function LumenPlay() {
  const { state, toggleFavorite, addRecentGame, logLaunch } = useGalaxy();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [tab, setTab] = useState<"console" | "cloud">("console");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Game | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/books/gmes.json")
      .then((r) => r.json())
      .then((d: Game[]) => setGames(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);

  const showcase = useMemo(() => {
    if (!games.length) return [];
    const q = query.trim().toLowerCase();
    if (q) return games.filter((g) => g.title.toLowerCase().includes(q) || g.tags.some((t) => t.toLowerCase().includes(q))).slice(0, 36);
    const recents = (state.recentGames || [])
      .map((id) => games.find((g) => g.file_name === id))
      .filter((g): g is Game => Boolean(g));
    const favs = (state.favoriteGames || [])
      .map((id) => games.find((g) => g.file_name === id))
      .filter((g): g is Game => Boolean(g));
    const seen = new Set<string>();
    const combined = [...recents, ...favs, ...games.slice(0, 32)].filter((g) => {
      if (seen.has(g.file_name)) return false;
      seen.add(g.file_name);
      return true;
    });
    return combined.slice(0, 28);
  }, [games, query, state.favoriteGames, state.recentGames]);

  const current = showcase[Math.min(selectedIdx, Math.max(0, showcase.length - 1))] || null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (active) {
        if (e.key === "Escape") setActive(null);
        return;
      }
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") setSelectedIdx((i) => Math.min(showcase.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setSelectedIdx((i) => Math.max(0, i - 1));
      else if (e.key === "Enter" && current && tab === "console") {
        setLoaded(false);
        setActive(current);
        addRecentGame(current.file_name);
        logLaunch(current.title, `${SOURCE}/${current.file_name}`, "lumen-play");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, addRecentGame, current, logLaunch, showcase.length, tab]);

  const [gameError, setGameError] = useState(false);

  const launchGame = (g: Game) => {
    setLoaded(false);
    setGameError(false);
    setActive(g);
    addRecentGame(g.file_name);
    logLaunch(g.title, `${SOURCE}/${g.file_name}`, "lumen-play");
  };

  // Watchdog: show friendly error card if a game never loads
  useEffect(() => {
    if (!active || loaded || gameError) return;
    const t = setTimeout(() => setGameError(true), 18000);
    return () => clearTimeout(t);
  }, [active, loaded, gameError]);

  return (
    <>
      <SiteHeader />
      <main className="ps5-shell">
        {current && tab === "console" && (
          <div className="ps5-backdrop" style={{ backgroundImage: `url("/books/${current.thumb}")` }} aria-hidden="true" />
        )}
        <div className="ps5-scrim" aria-hidden="true" />

        <div className="ps5-inner">
          <header className="ps5-top">
            <div className="ps5-brand">
              <Icon name="gamepad" size={20} />
              <strong>LUMEN-PLAY</strong>
              <span>ULTIMATE</span>
            </div>
            <div className="filter-row" role="tablist">
              <button type="button" role="tab" aria-selected={tab === "console"} className={`pill ${tab === "console" ? "active" : ""}`} onClick={() => setTab("console")}>Games ({games.length || "…"})</button>
              <button type="button" role="tab" aria-selected={tab === "cloud"} className={`pill ${tab === "cloud" ? "active" : ""}`} onClick={() => setTab("cloud")}>Cloud &amp; VMs ({CLOUD_GAMING_CARDS.length})</button>
              <Link className="pill" href="/books">Full Grid <Icon name="arrowUpRight" size={11} /></Link>
            </div>
            {tab === "console" && (
              <label className="search-box compact-search">
                <Icon name="search" size={14} />
                <input value={query} onChange={(e) => { setQuery(e.target.value); setSelectedIdx(0); }} placeholder="Search 555 games…" aria-label="Search games" />
              </label>
            )}
          </header>

          {tab === "console" ? (
            <>
              <div className="ps5-rail" role="listbox" aria-label="Game carousel">
                {showcase.map((g, i) => (
                  <button
                    key={g.file_name}
                    type="button"
                    role="option"
                    aria-selected={i === selectedIdx}
                    className={`ps5-tile ${i === selectedIdx ? "selected" : ""}`}
                    onClick={() => setSelectedIdx(i)}
                    onDoubleClick={() => launchGame(g)}
                  >
                    <img src={`/books/${g.thumb}`} alt={g.title} loading="lazy" />
                  </button>
                ))}
              </div>

              {current && (
                <section className="ps5-hero">
                  <div className="ps5-hero-copy">
                    <p className="eyebrow">{current.tags.length ? current.tags.join(" · ").toUpperCase() : "ARCADE"}</p>
                    <h1>{current.title}</h1>
                    <p className="ps5-sub">
                      {current.author ? `By ${current.author} · ` : ""}Press <strong>Play</strong> or <code>Enter</code> to launch · Use <code>←</code> <code>→</code> to browse
                    </p>
                    <div className="ps5-actions">
                      <button type="button" className="btn primary ps5-play-btn" onClick={() => launchGame(current)}>
                        <Icon name="play" size={16} /> Play Game
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => toggleFavorite(current.file_name)}
                      >
                        <Icon name="heart" size={15} fill={state.favoriteGames.includes(current.file_name) ? "currentColor" : "none"} />
                        {state.favoriteGames.includes(current.file_name) ? "Favorited" : "Favorite"}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          if (!games.length) return;
                          const pick = games[Math.floor(Math.random() * games.length)];
                          launchGame(pick);
                        }}
                      >
                        <Icon name="shuffle" size={14} /> Surprise Me
                      </button>
                    </div>
                  </div>
                  <div className="ps5-cover-card">
                    <img src={`/books/${current.thumb}`} alt={current.title} />
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="ps5-cloud-grid" aria-label="Cloud gaming and virtual machines">
              {CLOUD_GAMING_CARDS.map((card) => (
                <a
                  key={card.id}
                  className="surface ps5-cloud-card"
                  href={card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logLaunch(card.name, card.url, "cloud")}
                  style={{ ["--card-accent" as string]: card.color }}
                >
                  <span className="store-tag">{card.tag}</span>
                  <h3>{card.name}</h3>
                  <p>{card.sub}</p>
                  <span className="ps5-cloud-cta">Launch <Icon name="external" size={13} /></span>
                </a>
              ))}
            </section>
          )}
        </div>

        {active && (
          <div className="viewer">
            <div className="viewer-bar">
              <button className="icon-btn" onClick={() => setActive(null)} aria-label="Back to Lumen-Play"><Icon name="left" /></button>
              <span className="viewer-title">{active.title}</span>
              <a className="btn" href={`${SOURCE}/${active.file_name}`} target="_blank" rel="noopener noreferrer">Open tab <Icon name="external" size={13} /></a>
            </div>
            <div className="viewer-stage-wrap">
              <AppErrorBoundary label={active.title} onRetry={() => { setLoaded(false); setGameError(false); }}>
              {!loaded && !gameError && <div className="frame-loading"><Icon name="gamepad" size={28} /><span>Booting {active.title}…</span><span className="loading-line" /></div>}
              {gameError && (
                <div className="embed-fallback-stage">
                  <div className="embed-fallback-card surface">
                    <Icon name="gamepad" size={34} />
                    <h2>{active.title} couldn&apos;t boot</h2>
                    <p>The game file may have moved or block embedding.</p>
                    <div className="embed-fallback-actions">
                      <a className="btn primary" href={`${SOURCE}/${active.file_name}`} target="_blank" rel="noopener noreferrer">Open in tab</a>
                      <button type="button" className="btn" onClick={() => launchGame(active)}>Retry</button>
                      <button type="button" className="btn" onClick={() => setActive(null)}>Back</button>
                    </div>
                  </div>
                </div>
              )}
              <iframe className="viewer-frame" src={`${SOURCE}/${active.file_name}`} title={active.title} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-pointer-lock allow-presentation" allow="autoplay; fullscreen; gamepad" onLoad={() => { setLoaded(true); setGameError(false); }} />
              </AppErrorBoundary>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
