"use client";

import { useEffect, useState } from "react";
import { SINGULARITY_GAMES } from "@/lib/singularity-arcade.js";
import { audio, stopGameAudio } from "./singularity-game-runtime.js";
import { Icon } from "./icons";

const GROUP_LOADERS = {
  modern: () => import("./singularity-games-modern.js"),
  native: () => import("./singularity-games-native.js"),
  extra: () => import("./singularity-games-extra.js"),
};

export function SingularityArcadeStage({ gameId, favorite, onToggleFavorite, onClose }) {
  const game = SINGULARITY_GAMES.find((entry) => entry.id === gameId);
  const [Game, setGame] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [muted, setMuted] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    audio.setMuted(false);
    if (!game) return () => { active = false; stopGameAudio(); };
    const load = GROUP_LOADERS[game.module];
    Promise.resolve().then(() => {
      if (!load) throw new Error("This game module is unavailable.");
      return load();
    }).then((module) => {
      if (!active) return;
      const component = module[game.exportName];
      if (typeof component !== "function") throw new Error("The game entry is missing from its source module.");
      setGame(() => component);
    }).catch(() => {
      if (active) setLoadError("The game could not be loaded. You can retry or open the original site.");
    });
    return () => { active = false; stopGameAudio(); };
  }, [game, retryCount]);

  useEffect(() => {
    if (!game) return;
    const handleKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [game, onClose]);

  if (!game) return null;
  return <section className="singularity-arcade-viewer" role="dialog" aria-modal="true" aria-labelledby="singularity-arcade-title">
    <header className="singularity-arcade-toolbar">
      <div className="singularity-arcade-brand"><span className="singularity-arcade-orbit" aria-hidden="true">✦</span><div><strong id="singularity-arcade-title">{game.name}</strong><small>{game.category} · integrated from Singularity Arcade</small></div></div>
      <div className="singularity-arcade-actions">
        <button type="button" className={`icon-btn ${favorite ? "active" : ""}`} onClick={onToggleFavorite} aria-label={favorite ? "Remove game from favorites" : "Add game to favorites"} aria-pressed={favorite}><Icon name="heart" size={16} fill={favorite ? "currentColor" : "none"}/></button>
        <button type="button" className="icon-btn" onClick={() => { const next = !muted; setMuted(next); audio.setMuted(next); if (!next) audio.blip(); }} aria-label={muted ? "Enable game sounds" : "Mute game sounds"} aria-pressed={muted}><Icon name={muted ? "pause" : "music"} size={16}/></button>
        <a className="singularity-original-link" href="https://tinyurl.com/opiumdotbest" target="_blank" rel="noopener noreferrer">Original site <Icon name="arrowUpRight" size={13}/></a>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close game"><Icon name="close" size={17}/></button>
      </div>
    </header>
    <div className="singularity-arcade-details"><span>{game.description}</span><small>{game.controls}</small></div>
    <main className="singularity-arcade-stage" aria-busy={!Game && !loadError}>
      {Game ? <div className="singularity-game-surface"><Game/></div> : loadError ? <div className="singularity-game-state" role="alert"><Icon name="info" size={25}/><strong>Couldn’t start this game</strong><span>{loadError}</span><div><button className="btn primary" type="button" onClick={() => { setLoadError(""); setRetryCount((value) => value + 1); }}>Retry</button><a className="btn" href="https://tinyurl.com/opiumdotbest" target="_blank" rel="noopener noreferrer">Open original site <Icon name="arrowUpRight" size={13}/></a></div></div> : <div className="singularity-game-state" role="status"><span className="singularity-game-spinner" aria-hidden="true"/><strong>Loading game…</strong><span>The game code is being loaded on demand.</span></div>}
    </main>
  </section>;
}
