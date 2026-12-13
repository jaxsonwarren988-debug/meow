"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { loadBootWallpaperHint } from "@/lib/local-media";
import { getWallpaper } from "@/lib/wallpapers";
import { DEFAULT_PLUGINS, type BootStyle } from "@/lib/plugins";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";

function playBootChime(style: BootStyle) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = style === "macos" ? [174.61, 261.63, 329.63, 440, 523.25] : [220, 329.63, 440, 659.25, 880];
    const now = ctx.currentTime;
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = style === "macos" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.14 + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + 2.3);
    });
  } catch {}
}

function WarpCanvas({ phase, active }: { phase: number; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const count = Math.min(220, Math.max(90, Math.floor((w * h) / 8000)));
    const stars = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * w * 1.8,
      y: (Math.random() - 0.5) * h * 1.8,
      z: Math.random() * 1000 + 80,
      hue: Math.random() > 0.7 ? (Math.random() > 0.5 ? "#86efac" : "#7dd3fc") : Math.random() > 0.5 ? "#ffffff" : "#c4b5fd",
    }));

    const draw = () => {
      const ph = phaseRef.current; // 0..1 timeline
      const speed = 2 + ph * 34;
      ctx.fillStyle = "rgba(3,3,7,0.32)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      for (const s of stars) {
        const pz = s.z;
        s.z -= speed;
        if (s.z <= 12) {
          s.x = (Math.random() - 0.5) * w * 1.8;
          s.y = (Math.random() - 0.5) * h * 1.8;
          s.z = 1080;
          continue;
        }
        const sx = cx + (s.x / s.z) * 430;
        const sy = cy + (s.y / s.z) * 430;
        const px = cx + (s.x / pz) * 430;
        const py = cy + (s.y / pz) * 430;
        if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;
        const t = 1 - s.z / 1080;
        const alpha = Math.min(1, t * 1.2);
        ctx.globalAlpha = alpha;
        if (ph > 0.3) {
          ctx.strokeStyle = s.hue;
          ctx.lineWidth = Math.max(0.6, t * 2.6);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = s.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.6, t * 2.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [active]);

  return <canvas ref={ref} className="boot-warp-canvas" aria-hidden="true" />;
}

const LOG_LINES = [
  "omen kernel 6.12.0-omen ……… OK",
  "mounting /dev/omen …………… OK",
  "loading live wallpaper engine … OK",
  "starting desktop styles (mint · macos · lumen) … OK",
  "spawning Ciri AI, VFS sandbox & Omen-Play … OK",
  "applying plugins, spices & lux profile … OK",
  "ignition ………………………… OK",
];

export function Landing() {
  const router = useRouter();
  const { state, hydrated, update } = useGalaxy();
  const plugins = state.desktopLayout?.plugins || DEFAULT_PLUGINS;
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [flash, setFlash] = useState(false);
  const [hintLabel, setHintLabel] = useState("");
  const redirectedRef = useRef(false);
  const lastEnterRef = useRef(0);

  const bootStyle: BootStyle = plugins.bootStyle || "fusion";
  const osName = (plugins.osName || "Omen").trim() || "Omen";
  const badge = (plugins.menuBadge || "").trim() || "Ω";
  const letters = osName.toUpperCase().split("");
  const speed = plugins.bootSpeed || "normal";
  const duration = plugins.turboMode ? 1000 : speed === "fast" ? 1500 : speed === "cinematic" ? 4200 : 2900;

  const activeWallpaperLabel = useMemo(() => {
    const local = getWallpaper(state.wallpaper.id);
    return local?.name || state.wallpaper.remoteLabel || hintLabel || "Northern Lights";
  }, [hintLabel, state.wallpaper.id, state.wallpaper.remoteLabel]);

  useEffect(() => {
    const hint = loadBootWallpaperHint();
    if (hint?.label) {
      const t = setTimeout(() => setHintLabel(hint.label), 0);
      return () => clearTimeout(t);
    }
  }, []);

  const enter = useCallback(
    (dest: "/os" | "/play" | "/ai" | "/books", mode?: "os" | "website") => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      if (plugins.bootSound) playBootChime(bootStyle);
      setFlash(true);
      setExiting(true);
      if (mode && state.mode !== mode) update({ mode });
      setTimeout(() => router.push(dest), plugins.turboMode ? 60 : 340);
    },
    [bootStyle, plugins.bootSound, plugins.turboMode, router, state.mode, update]
  );

  useEffect(() => {
    router.prefetch("/os");
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 2.4);
      setProgress(Math.min(100, eased * 100));
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        setDone(true);
        if (flash === false) setFlash(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, router]);

  // Auto-boot when ready; double-tap Enter or click to skip
  useEffect(() => {
    if (!done || !hydrated || !plugins.autoBootDesktop || redirectedRef.current) return;
    const t = setTimeout(() => enter("/os", "os"), bootStyle === "lumen" ? 600 : 420);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, hydrated, plugins.autoBootDesktop, bootStyle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        const now = Date.now();
        if (done || now - lastEnterRef.current < 450) enter("/os", "os");
        lastEnterRef.current = now;
      } else if (e.key === "Escape") enter("/os", "os");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, enter]);

  const phase = progress / 100;
  const showLogs = plugins.showBootLogs && !plugins.turboMode;
  const visibleLogs = showLogs ? LOG_LINES.filter((_, i) => phase * LOG_LINES.length > i) : [];
  const logoPhase = phase < 0.18 ? 0 : phase < 0.5 ? (phase - 0.18) / 0.32 : 1;
  const glitch = phase > 0.5 && phase < 0.62 && Math.floor(phase * 60) % 5 === 0; // deterministic glitch flicker

  return (
    <main
      className={`boot-v12 boot-style-${bootStyle} ${exiting ? "is-exiting" : ""} ${flash && exiting ? "is-flash" : ""}`}
      onClick={() => { if (done) enter("/os", "os"); }}
    >
      <div className="boot-backdrop-fallback" aria-hidden="true" />
      <div className="boot-v12-scrim" aria-hidden="true" />
      <WarpCanvas phase={phase} active={!plugins.turboMode} />
      {!plugins.turboMode && <div className="boot-scanlines" aria-hidden="true" />}
      {bootStyle === "fusion" && !plugins.turboMode && (
        <>
          <div className="boot-aurora-orb orb-a" aria-hidden="true" />
          <div className="boot-aurora-orb orb-b" aria-hidden="true" />
        </>
      )}
      <div className="boot-flash" aria-hidden="true" />

      {bootStyle === "macos" ? (
        <section className="boot-v12-macos" aria-label={`${osName} boot`}>
          <div className="boot-mac-logo"><Icon name="apple" size={72} /></div>
          <div className="boot-mac-bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <p className="boot-mac-sub">{osName} · {activeWallpaperLabel}</p>
          <button type="button" className="boot-skip" onClick={(e) => { e.stopPropagation(); enter("/os", "os"); }}>
            {done ? "Enter Desktop →" : "Skip"}
          </button>
        </section>
      ) : (
        <section className="boot-v12-card" aria-label={`${osName} boot sequence`}>
          <div className="omen-reactor" aria-hidden="true">
            <span className="oreactor r1" />
            <span className="oreactor r2" />
            <span className="oreactor r3" />
            <span className="oreactor r4" />
            <span className="oreactor-core">{badge}</span>
            <svg className="oreactor-sparks" viewBox="0 0 100 100" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <line key={i} x1="50" y1="6" x2="50" y2="16" transform={`rotate(${i * 45} 50 50)`} />
              ))}
            </svg>
          </div>

          <p className="boot-v12-kicker">OMEN OS // FUSION KERNEL v12</p>
          <h1
            className={`boot-v12-logo ${glitch ? "is-glitch" : ""}`}
            data-text={osName.toUpperCase()}
            aria-label={osName}
          >
            {letters.map((ch, i) => (
              <span
                key={i}
                className="boot-letter"
                style={{
                  opacity: logoPhase * letters.length > i ? 1 : 0,
                  transform: logoPhase * letters.length > i ? "none" : "translateY(26px) scale(.7)",
                  transitionDelay: `${i * 55}ms`,
                }}
              >
                {ch === " " ? " " : ch}
              </span>
            ))}
          </h1>
          <div className="boot-v12-line" aria-hidden="true" style={{ transform: `scaleX(${Math.min(1, logoPhase)})` }} />
          <p className="boot-v12-tag" style={{ opacity: logoPhase > 0.8 ? 1 : 0 }}>
            {plugins.bootGreeting || "Welcome to Omen."} <span className="boot-wp">· {activeWallpaperLabel}</span>
          </p>

          <div className="boot-v12-ring-wrap" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="boot-v12-ring">
              <circle cx="60" cy="60" r="52" className="ring-bg" />
              <circle
                cx="60" cy="60" r="52" className="ring-fg"
                strokeDasharray={`${(progress / 100) * 326.7} 326.7`}
              />
            </svg>
            <span className="boot-v12-pct">{Math.round(progress)}%</span>
          </div>

          {showLogs && (
            <ul className="boot-v12-logs" aria-hidden="true">
              {visibleLogs.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}

          <div className="boot-v12-actions">
            <button type="button" className="btn primary boot-go" onClick={(e) => { e.stopPropagation(); enter("/os", "os"); }}>
              <Icon name="monitor" size={14} /> {done ? "Enter Omen Desktop" : "Launch Omen"}
            </button>
            <button type="button" className="btn" onClick={(e) => { e.stopPropagation(); enter("/play", "os"); }}>
              <Icon name="gamepad" size={14} /> Omen-Play
            </button>
            <button type="button" className="btn" onClick={(e) => { e.stopPropagation(); enter("/ai", "os"); }}>
              <Icon name="sparkles" size={14} /> Ciri AI
            </button>
          </div>
          <span className="boot-v12-hint">Click anywhere or double-tap ENTER to skip the boot · rename the OS in Settings → Profile &amp; Lux</span>
        </section>
      )}
    </main>
  );
}
