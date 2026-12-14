"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ParticleMode, WallpaperPreferences } from "@/lib/preferences";
import { getWallpaper } from "@/lib/wallpapers";
import { getCachedWallpaper, getLocalMedia } from "@/lib/local-media";

interface BatteryState extends EventTarget { charging: boolean; level: number }
interface ConnectionState extends EventTarget { saveData?: boolean; effectiveType?: string }
type Codec = "mp4" | "webm";

interface Particle {
  x: number; y: number; vx: number; vy: number; r: number; a: number; phase: number; rot: number; vr: number;
}

const DESKTOPHUT_HOST_RE = /^https:\/\/(?:www\.|media\.)?desktophut\.com\//i;

function wallpaperFallback(color: string | undefined, key: string): string {
  if (color && /^#[0-9a-f]{6}$/i.test(color)) {
    return `radial-gradient(ellipse at 28% 22%, ${color}88, transparent 56%), linear-gradient(145deg, ${color}33, #0a101b 74%)`;
  }
  let hash = 0;
  for (let index = 0; index < key.length; index++) hash = (hash * 31 + key.charCodeAt(index)) | 0;
  const hue = Math.abs(hash) % 360;
  return `radial-gradient(ellipse at 28% 22%, hsl(${hue} 48% 34% / .6), transparent 56%), linear-gradient(145deg, hsl(${hue} 36% 20%), #0a101b 74%)`;
}

/** Route DesktopHut URLs through our strict allowlist proxy so inline playback + Range requests always succeed. */
export function toStreamableMediaUrl(raw: string): string {
  if (!raw) return "";
  if (raw.startsWith("/api/desktophut/media?")) return raw;
  if (DESKTOPHUT_HOST_RE.test(raw)) {
    return `/api/desktophut/media?url=${encodeURIComponent(raw)}`;
  }
  return raw;
}

function LiveParticleCanvas({ mode, active }: { mode: Exclude<ParticleMode, "auto" | "none">; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const count = mode === "rain" ? 80 : mode === "snow" ? 68 : mode === "stars" ? 70 : mode === "fireflies" ? 32 : mode === "petals" ? 26 : 3;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: mode === "rain" ? -1.8 : mode === "snow" ? (Math.random() - 0.5) * 0.45 : mode === "petals" ? 0.55 + Math.random() * 0.8 : (Math.random() - 0.5) * 0.35,
      vy: mode === "rain" ? 11 + Math.random() * 7 : mode === "snow" ? 0.65 + Math.random() * 1.35 : mode === "petals" ? 0.7 + Math.random() * 0.85 : mode === "stars" ? 0.05 + Math.random() * 0.08 : (Math.random() - 0.5) * 0.35,
      r: mode === "rain" ? 12 + Math.random() * 14 : mode === "snow" ? 1.2 + Math.random() * 2.4 : mode === "petals" ? 4 + Math.random() * 4.5 : mode === "fireflies" ? 2 + Math.random() * 2.6 : 1 + Math.random() * 1.8,
      a: 0.3 + Math.random() * 0.55,
      phase: i * 0.7 + Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.03,
    }));

    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(36, now - last) / 16.666;
      last = now;
      ctx.clearRect(0, 0, width, height);

      if (mode === "aurora") {
        const t = now * 0.00028;
        for (let i = 0; i < 3; i++) {
          const cx = width * (0.25 + i * 0.26) + Math.sin(t + i * 1.7) * (width * 0.1);
          const cy = height * (0.28 + (i % 2) * 0.14) + Math.cos(t * 0.8 + i) * 45;
          const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.42);
          const colors =
            i === 0
              ? ["rgba(110, 231, 183, 0.2)", "rgba(110, 231, 183, 0)"]
              : i === 1
                ? ["rgba(129, 140, 248, 0.2)", "rgba(129, 140, 248, 0)"]
                : ["rgba(244, 114, 182, 0.15)", "rgba(244, 114, 182, 0)"];
          grad.addColorStop(0, colors[0]);
          grad.addColorStop(1, colors[1]);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }
      } else if (mode === "rain") {
        ctx.strokeStyle = "rgba(186, 230, 253, 0.34)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > height + 30) { p.y = -30; p.x = Math.random() * (width + 120); }
          if (p.x < -30) p.x = width + 30;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.6, p.y - p.r);
        }
        ctx.stroke();
      } else if (mode === "petals") {
        for (const p of particles) {
          p.phase += 0.022 * dt;
          p.x += (p.vx + Math.sin(p.phase) * 0.6) * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          if (p.y > height + 20) { p.y = -20; p.x = Math.random() * width; }
          if (p.x > width + 20) p.x = -20;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(255, 206, 232, ${p.a * 0.9})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (mode === "snow") {
        for (const p of particles) {
          p.phase += 0.015 * dt;
          p.x += (p.vx + Math.sin(p.phase) * 0.35) * dt;
          p.y += p.vy * dt;
          if (p.y > height + 10) { p.y = -10; p.x = Math.random() * width; }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.28 + p.a * 0.55})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === "stars") {
        for (const p of particles) {
          p.phase += 0.03 * dt;
          p.y -= p.vy * dt;
          if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width; }
          const alpha = 0.25 + Math.abs(Math.sin(p.phase)) * p.a;
          ctx.fillStyle = `rgba(241, 245, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === "fireflies") {
        for (const p of particles) {
          p.phase += 0.032 * dt;
          p.x += (p.vx + Math.cos(p.phase * 0.7) * 0.28) * dt;
          p.y += (p.vy + Math.sin(p.phase * 0.5) * 0.28) * dt;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
          const glow = 0.25 + Math.abs(Math.sin(p.phase)) * 0.75;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          g.addColorStop(0, `rgba(190, 242, 100, ${glow * 0.85})`);
          g.addColorStop(1, "rgba(190, 242, 100, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active, mode]);

  return <canvas ref={ref} className="wallpaper-canvas" aria-hidden="true" />;
}

export function WallpaperStage({
  preferences,
  background,
  embedded,
  playbackRate = 1,
  disablePan = false,
  forcePause = false,
  suspend = false,
}: {
  preferences: WallpaperPreferences;
  background: string;
  embedded: boolean;
  playbackRate?: number;
  disablePan?: boolean;
  forcePause?: boolean;
  suspend?: boolean;
}) {
  const selected = getWallpaper(preferences.id);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [tabHidden, setTabHidden] = useState(false);
  const [lowBattery, setLowBattery] = useState(false);
  const [prefers4k, setPrefers4k] = useState(false);
  const [codec, setCodec] = useState<Codec>("mp4");
  const [videoReady, setVideoReady] = useState(false);
  const [fallbackState, setFallbackState] = useState<{ forKey: string; step: 0 | 1 | 2 }>({ forKey: "", step: 0 });
  const [localVideo, setLocalVideo] = useState({ key: "", url: "" });
  const [localImage, setLocalImage] = useState({ key: "", url: "" });
  const [cachedImage, setCachedImage] = useState({ key: "", url: "" });
  const [failedImage, setFailedImage] = useState("");

  const rawVideo = preferences.customVideo || "";
  const rawFallback = preferences.fallbackVideo || "";
  const isCustom =
    preferences.id === "custom" ||
    preferences.id === "custom-video" ||
    preferences.id === "custom-image" ||
    preferences.id === "remote";

  const targetImage = isCustom
    ? background
    : (preferences.quality === "4k" || (preferences.quality === "auto" && prefers4k)
        ? selected?.poster
        : selected?.preview) || selected?.poster || background || "/wallpapers/aurora-preview.webp";

  const resolvedImage = targetImage.startsWith("local-image:")
    ? localImage.key === targetImage ? localImage.url : ""
    : cachedImage.key === targetImage ? cachedImage.url : toStreamableMediaUrl(targetImage);

  const use4kVideo = preferences.quality === "4k" || (preferences.quality === "auto" && prefers4k);
  const builtInMp4 = use4kVideo ? selected?.video : selected?.video1080 || selected?.video;
  const builtInWebm = use4kVideo ? selected?.videoWebm : selected?.videoWebm1080 || selected?.videoWebm;

  const customPrimary = rawVideo.startsWith("local-video:")
    ? localVideo.key === rawVideo ? localVideo.url : ""
    : toStreamableMediaUrl(rawVideo);
  const customSecondary = rawFallback
    ? toStreamableMediaUrl(rawFallback)
    : rawVideo && DESKTOPHUT_HOST_RE.test(rawVideo)
      ? rawVideo
      : "";

  const baseVideoKey = preferences.id === "custom-video" ? `${rawVideo}|${rawFallback}` : `${preferences.id}|${use4kVideo ? "4k" : "hd"}`;
  const step = fallbackState.forKey === baseVideoKey ? fallbackState.step : 0;

  let videoSource: string | undefined;
  if (preferences.id === "custom-video") {
    if (step === 0) videoSource = customPrimary || undefined;
    else if (step === 1 && customSecondary && customSecondary !== customPrimary) videoSource = customSecondary;
    else videoSource = undefined;
  } else if (selected?.video) {
    if (step === 0) videoSource = codec === "webm" ? builtInWebm : builtInMp4;
    else if (step === 1) videoSource = codec === "webm" ? builtInMp4 : builtInWebm;
    else videoSource = undefined;
  }

  // Live wallpaper motion is strictly controlled by preferences.motion (not killed when UI window transitions are off!)
  const shouldPlay = preferences.motion && !tabHidden && !lowBattery && !forcePause && !suspend && !embedded;
  const mountVideo = preferences.motion && !suspend && !embedded && Boolean(videoSource) && preferences.id !== "custom" && preferences.id !== "custom-image" && preferences.id !== "remote";
  const imageUnavailable = !resolvedImage || failedImage === targetImage;
  const fallbackStyle = { background: wallpaperFallback(selected?.color, targetImage || preferences.id) };

  // Resolve IndexedDB personal image / animated GIF / animated WebP upload
  useEffect(() => {
    if (embedded || suspend || !targetImage.startsWith("local-image:")) return;
    let disposed = false;
    let url = "";
    getLocalMedia(targetImage.slice(12))
      .then((file) => {
        if (disposed) return;
        if (!file) {
          setFailedImage(targetImage);
          window.dispatchEvent(new CustomEvent("galaxy-media-error", { detail: "Saved wallpaper is unavailable; showing its distinct fallback color." }));
          return;
        }
        url = URL.createObjectURL(file.blob);
        setLocalImage({ key: targetImage, url });
      })
      .catch(() => {
        if (!disposed) {
          setFailedImage(targetImage);
          window.dispatchEvent(new CustomEvent("galaxy-media-error", { detail: "Saved wallpaper could not be opened; showing its distinct fallback color." }));
        }
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [targetImage, embedded, suspend]);

  // Resolve IndexedDB personal video upload
  useEffect(() => {
    if (embedded || suspend || !rawVideo.startsWith("local-video:")) return;
    let disposed = false;
    let url = "";
    getLocalMedia(rawVideo.slice(12))
      .then((file) => {
        if (!file || disposed) return;
        url = URL.createObjectURL(file.blob);
        setLocalVideo({ key: rawVideo, url });
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [rawVideo, embedded, suspend]);

  // Resolve IndexedDB cached remote still photo
  useEffect(() => {
    if (embedded || suspend || !targetImage || !/^https:\/\//.test(targetImage) || DESKTOPHUT_HOST_RE.test(targetImage)) return;
    let disposed = false;
    let blobUrl = "";
    getCachedWallpaper(targetImage)
      .then((entry) => {
        if (!entry || disposed) return;
        blobUrl = URL.createObjectURL(entry.blob);
        setCachedImage({ key: targetImage, url: blobUrl });
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [targetImage, embedded, suspend]);

  // Detect codec, viewport size, visibility & optional low-battery pause
  useEffect(() => {
    if (embedded || suspend) return;
    let battery: BatteryState | undefined;
    let disposed = false;
    const connection = (navigator as Navigator & { connection?: ConnectionState }).connection;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;

    const evaluate = () => {
      setTabHidden(document.hidden);
      const isLow = preferences.pauseOnBattery && Boolean(battery && !battery.charging && battery.level < 0.15);
      setLowBattery(isLow);
      setPrefers4k(
        !connection?.saveData &&
          deviceMemory >= 8 &&
          innerWidth * devicePixelRatio > 2100 &&
          !/2g/.test(connection?.effectiveType || "")
      );
    };

    const timer = setTimeout(() => {
      const probe = document.createElement("video");
      const canH264 = Boolean(
        probe.canPlayType('video/mp4; codecs="avc1.42E01E"') ||
          probe.canPlayType('video/mp4; codecs="avc1.640028"') ||
          probe.canPlayType("video/mp4")
      );
      setCodec(canH264 ? "mp4" : "webm");
      evaluate();
    }, 0);

    document.addEventListener("visibilitychange", evaluate);
    window.addEventListener("resize", evaluate, { passive: true });
    const batteryApi = navigator as Navigator & { getBattery?: () => Promise<BatteryState> };
    batteryApi
      .getBattery?.()
      .then((b) => {
        if (disposed) return;
        battery = b;
        b.addEventListener("chargingchange", evaluate);
        b.addEventListener("levelchange", evaluate);
        evaluate();
      })
      .catch(() => {});

    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", evaluate);
      window.removeEventListener("resize", evaluate);
      battery?.removeEventListener("chargingchange", evaluate);
      battery?.removeEventListener("levelchange", evaluate);
    };
  }, [embedded, suspend, preferences.pauseOnBattery]);

  // Keep video actively playing & apply playbackRate; resume on first user click if browser blocked autoplay
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !mountVideo) return;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    try { video.playbackRate = playbackRate; } catch {}

    const tryPlay = () => {
      if (!videoRef.current || !shouldPlay) return;
      videoRef.current.muted = true;
      void videoRef.current.play().catch(() => {});
    };

    if (shouldPlay) tryPlay();
    else video.pause();

    const unlock = () => {
      if (videoRef.current && shouldPlay && videoRef.current.paused) tryPlay();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [mountVideo, playbackRate, shouldPlay, videoSource]);

  const hdrFilter = useMemo(() => {
    const boost = preferences.vivid ? Math.max(preferences.hdrBoost || 0, 18) : preferences.hdrBoost || 0;
    if (!boost) return undefined;
    const sat = 1 + boost * 0.0042;
    const con = 1 + boost * 0.0018;
    const bri = 1 + boost * 0.0006;
    return `saturate(${sat.toFixed(3)}) contrast(${con.toFixed(3)}) brightness(${bri.toFixed(3)})`;
  }, [preferences.hdrBoost, preferences.vivid]);

  if (embedded || suspend) return null;

  let activeParticle: Exclude<ParticleMode, "auto" | "none"> | null = null;
  if (preferences.effects && shouldPlay) {
    if (preferences.particleMode && preferences.particleMode !== "auto" && preferences.particleMode !== "none") {
      activeParticle = preferences.particleMode;
    } else if (preferences.particleMode !== "none" && !mountVideo && selected) {
      if (selected.effect === "petals") activeParticle = "petals";
      else if (selected.effect === "rain") activeParticle = "rain";
      else if (selected.effect === "clouds") activeParticle = "aurora";
    }
  }

  const isGradient = preferences.id === "lumen-gradient" && Boolean(preferences.gradientCss);
  const isGifOrLocalAnim = targetImage.startsWith("local-image:") || /\.gif(\?|$)/i.test(targetImage);
  const enablePan = shouldPlay && !mountVideo && !disablePan && !isGifOrLocalAnim && !isGradient;

  return (
    <div
      className={`wallpaper-stage ${shouldPlay ? "is-moving" : "is-paused"} ${preferences.vivid ? "is-vivid" : ""}`}
      aria-hidden="true"
      data-wallpaper={preferences.id}
      data-live={mountVideo || Boolean(activeParticle) || isGifOrLocalAnim ? "true" : "false"}
      data-playing={mountVideo && videoReady && shouldPlay ? "true" : "false"}
    >
      {isGradient ? (
        <div
          className={`wallpaper-art ${shouldPlay && !disablePan ? "wallpaper-gradient-drift" : ""}`}
          style={{ background: preferences.gradientCss, ...(hdrFilter ? { filter: hdrFilter } : {}) }}
        />
      ) : imageUnavailable ? (
        <div className="wallpaper-art wallpaper-art-fallback" style={fallbackStyle} role="img" aria-label={`${selected?.name || preferences.remoteLabel || "Wallpaper"} preview unavailable; showing a distinct color fallback`} />
      ) : (
        <img
          key={targetImage}
          className={`wallpaper-art ${enablePan ? "wallpaper-pan" : ""}`}
          src={resolvedImage}
          style={hdrFilter ? { filter: hdrFilter } : undefined}
          alt=""
          fetchPriority="high"
          decoding="async"
          draggable={false}
          onError={() => {
            setFailedImage(targetImage);
            window.dispatchEvent(new CustomEvent("galaxy-media-error", {
              detail: `${selected?.name || preferences.remoteLabel || "Wallpaper"} is unavailable; showing its color fallback.`,
            }));
          }}
        />
      )}
      {mountVideo && videoSource && (
        <video
          key={videoSource}
          ref={videoRef}
          className={`wallpaper-video ${videoReady ? "is-ready" : ""}`}
          style={hdrFilter ? { filter: hdrFilter } : undefined}
          src={videoSource}
          poster={resolvedImage.startsWith("blob:") ? undefined : resolvedImage}
          muted
          loop
          autoPlay
          playsInline
          preload="auto"
          onLoadStart={() => setVideoReady(false)}
          onLoadedData={(e) => {
            setVideoReady(true);
            if (shouldPlay) void e.currentTarget.play().catch(() => {});
          }}
          onCanPlay={(e) => {
            setVideoReady(true);
            if (shouldPlay) void e.currentTarget.play().catch(() => {});
          }}
          onPlaying={() => setVideoReady(true)}
          onError={() => {
            setVideoReady(false);
            if (step === 0 && (customSecondary || (selected?.video && builtInWebm))) {
              setFallbackState({ forKey: baseVideoKey, step: 1 });
            } else {
              setFallbackState({ forKey: baseVideoKey, step: 2 });
              window.dispatchEvent(
                new CustomEvent("galaxy-media-error", {
                  detail: "Live video format unavailable on this browser — showing still backdrop.",
                })
              );
            }
          }}
        />
      )}
      {activeParticle && <LiveParticleCanvas mode={activeParticle} active={shouldPlay} />}
      <div
        className="wallpaper-shade"
        style={{
          background: `linear-gradient(180deg,rgba(4,7,15,${preferences.dim / 180}),rgba(4,7,15,${preferences.dim / 110}))`,
        }}
      />
      <div className="wallpaper-vignette" />
    </div>
  );
}
