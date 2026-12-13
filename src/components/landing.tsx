"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
    window.setTimeout(() => { if (ctx.state !== "closed") void ctx.close(); }, 2400);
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
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const count = Math.min(150, Math.max(64, Math.floor((w * h) / 11000)));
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
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [active]);

  return <canvas ref={ref} className="boot-warp-canvas" aria-hidden="true" />;
}

export function Landing() {
  const router = useRouter();
  const { state, hydrated, update } = useGalaxy();
  const plugins = state.desktopLayout?.plugins || DEFAULT_PLUGINS;
  const [exiting, setExiting] = useState(false);
  const redirectedRef = useRef(false);
  const wallpaper = useMemo(() => getWallpaper(state.wallpaper.id), [state.wallpaper.id]);
  const osName = (plugins.osName || "Omen").trim() || "Omen";
  const badge = (plugins.menuBadge || "Ω").trim() || "Ω";
  const wallpaperLabel = wallpaper?.name || state.wallpaper.remoteLabel || "Your selected wallpaper";

  const enter = useCallback(
    (dest: "/os" | "/play" | "/ai" | "/books", mode?: "os" | "website") => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      setExiting(true);
      if (plugins.bootSound) playBootChime(plugins.bootStyle || "fusion");
      if (mode && state.mode !== mode) update({ mode });
      router.push(dest);
    },
    [plugins.bootSound, plugins.bootStyle, router, state.mode, update]
  );

  useEffect(() => {
    router.prefetch("/os");
  }, [router]);

  // Cinematic auto-launch is short and cancellable; it is a visual transition,
  // not a fake loading meter. Reduced-motion and turbo users launch immediately.
  useEffect(() => {
    if (!hydrated || redirectedRef.current) return;
    if (!plugins.showBootSplash) { enter("/os", "os"); return; }
    if (!plugins.autoBootDesktop) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = plugins.bootSpeed || "normal";
    const delay = reduced || plugins.turboMode ? 0 : speed === "fast" ? 450 : speed === "cinematic" ? 1600 : 1050;
    const timer = window.setTimeout(() => enter("/os", "os"), delay);
    return () => window.clearTimeout(timer);
  }, [enter, hydrated, plugins.autoBootDesktop, plugins.bootSpeed, plugins.showBootSplash, plugins.turboMode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        const target = event.target;
        if (target instanceof HTMLElement && target.closest("button,a,input,textarea,select")) return;
        enter("/os", "os");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enter]);

  const wallpaperStyle = { backgroundImage: `url("${wallpaper?.preview || "/wallpapers/aurora-preview.webp"}")` };

  return (
    <main className={`boot-v14 ${exiting ? "is-exiting" : ""}`}>
      <div className="boot-v14-wallpaper" style={wallpaperStyle} aria-hidden="true" />
      <div className="boot-v14-shade" aria-hidden="true" />
      <WarpCanvas phase={0.58} active={!plugins.turboMode} />
      <div className="boot-v14-grain" aria-hidden="true" />
      <div className="boot-v14-glow glow-one" aria-hidden="true" />
      <div className="boot-v14-glow glow-two" aria-hidden="true" />

      <header className="boot-v14-nav">
        <Link className="boot-v14-brand" href="/" aria-label={`${osName} home`}>
          <span className="boot-v14-brand-mark">{badge}</span>
          <span>{osName}<small>FUSION DESKTOP</small></span>
        </Link>
        <div className="boot-v14-local"><span /> LOCAL-FIRST · BROWSER WORKSPACE</div>
      </header>

      <div className="boot-v14-layout">
        <section className="boot-v14-copy" aria-labelledby="boot-title">
          <p className="boot-v14-eyebrow"><span className="boot-v14-pulse" /> A DESKTOP THAT FEELS LIKE YOURS</p>
          <h1 id="boot-title">Your world.<br /><span>Your desktop.</span></h1>
          <p className="boot-v14-description">A cinematic workspace for the things you do every day. Personal, expressive, and ready when you are.</p>
          {plugins.bootGreeting?.trim() && <p className="boot-v14-greeting">“{plugins.bootGreeting.trim()}”</p>}
          <div className="boot-v14-pills"><span>✦ Live wallpapers</span><span>⌘ Launch from Menu</span><span>◈ Local by design</span></div>
          <div className="boot-v14-actions">
            <button type="button" className="boot-v14-enter" onClick={() => enter("/os", "os")}><Icon name="monitor" size={17} /> Enter {osName}<Icon name="right" size={15} /></button>
            <button type="button" className="boot-v14-secondary" onClick={() => enter("/play", "os")}><Icon name="gamepad" size={16} /> Explore Play</button>
            <button type="button" className="boot-v14-secondary" onClick={() => enter("/ai", "os")}><Icon name="sparkles" size={16} /> Ciri AI</button>
          </div>
          <p className="boot-v14-hint">Press Enter to open your desktop <span>·</span> <span>{wallpaperLabel}</span></p>
        </section>

        <section className="boot-v14-stage" aria-label="Preview of the Omen desktop">
          <div className="boot-v14-orbit orbit-a" aria-hidden="true" />
          <div className="boot-v14-orbit orbit-b" aria-hidden="true" />
          <div className="boot-v14-preview" aria-hidden="true">
            <div className="boot-v14-preview-top"><div className="boot-v14-dot-row"><i/><i/><i/></div><span>OMEN · WORKSPACE</span><span className="boot-v14-top-right">⌁ &nbsp; ◔ &nbsp; ⋯</span></div>
            <div className="boot-v14-preview-art" style={wallpaperStyle}>
              <div className="boot-v14-preview-title"><small>YOUR SPACE, YOUR RULES</small><strong>Make room<br/>for what matters.</strong><span>Private tools. A more personal desktop.</span></div>
              <div className="boot-v14-preview-widget"><span className="boot-v14-widget-icon"><Icon name="sparkles" size={14}/></span><span><small>READY WHEN YOU ARE</small><strong>Open your workspace</strong></span><Icon name="right" size={13}/></div>
              <div className="boot-v14-preview-dock"><span><Icon name="browser" size={14}/></span><span><Icon name="note" size={14}/></span><span><Icon name="gamepad" size={14}/></span><span><Icon name="music" size={14}/></span><i/></div>
            </div>
          </div>
          <div className="boot-v14-float float-top"><span className="boot-v14-float-icon"><Icon name="shield" size={15}/></span><span><small>YOUR CONTENT</small><strong>Stays on this device</strong></span></div>
          <div className="boot-v14-float float-bottom"><span className="boot-v14-float-icon accent"><Icon name="image" size={15}/></span><span><small>NOW SHOWING</small><strong>{wallpaperLabel}</strong></span></div>
          <div className="boot-v14-stage-caption"><span className="boot-v14-stage-line"/> A LITTLE MORE YOU <span className="boot-v14-stage-line"/></div>
        </section>
      </div>
      <footer className="boot-v14-footer"><span>OMEN / FUSION DESKTOP</span><span>CHOOSE A DESTINATION TO CONTINUE</span><button type="button" onClick={() => enter("/os", "os")}>Skip intro <Icon name="right" size={12}/></button></footer>
    </main>
  );
}
