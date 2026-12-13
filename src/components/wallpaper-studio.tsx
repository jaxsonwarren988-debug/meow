"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BACKGROUNDS } from "@/lib/data";
import {
  COLLECTIONS,
  WALLPAPERS,
  WALLPAPER_PACK,
  getWallpaper,
  hdrDownload,
  type Wallpaper,
} from "@/lib/wallpapers";
import type { ParticleMode, WallpaperPreferences } from "@/lib/preferences";
import { DEFAULT_DESKTOP_LAYOUT, DEFAULT_WALLPAPER } from "@/lib/preferences";
import { DEFAULT_PLUGINS } from "@/lib/plugins";
import { LUMEN_GRADIENTS } from "@/lib/lumen";
import {
  cacheWallpaperFromUrl,
  clearWallpaperCache,
  getWallpaperCacheStats,
  listWallpaperUploads,
  removeLocalMedia,
  renameLocalMedia,
  saveLocalMedia,
  type LocalMedia,
} from "@/lib/local-media";
import { toStreamableMediaUrl } from "./wallpaper-stage";
import type { DesktopHutItem } from "@/app/api/desktophut/route";
import type { RemoteWallpaper } from "@/app/api/wallpapers/search/route";
import type { SavedLiveUrl } from "@/lib/types";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { PreferenceSwitch } from "./appearance-settings";

type SourceTab = "desktophut" | "uploads" | "curated" | "gradients" | "apis";
type Collection = (typeof COLLECTIONS)[number];

const DH_CATEGORIES = [
  { id: "trending", label: "Trending" },
  { id: "anime", label: "Anime" },
  { id: "lofi", label: "Lo-Fi" },
  { id: "4k", label: "4K Remastered" },
  { id: "games", label: "Gaming" },
  { id: "scifi", label: "Sci-Fi & Fantasy" },
  { id: "cars", label: "Cars" },
  { id: "nature", label: "Nature" },
  { id: "landscape", label: "Landscape" },
  { id: "abstract", label: "Abstract" },
  { id: "pixel", label: "Pixel Art" },
  { id: "rgb", label: "RGB / Neon" },
  { id: "manga", label: "Manga" },
  { id: "3d", label: "3D" },
  { id: "black", label: "Minimal Dark" },
  { id: "movies", label: "Movies & TV" },
];

const PARTICLE_OPTIONS: Array<{ id: ParticleMode; label: string }> = [
  { id: "auto", label: "Auto (scene default)" },
  { id: "petals", label: "Sakura petals" },
  { id: "rain", label: "Neon rain" },
  { id: "stars", label: "Starfield" },
  { id: "fireflies", label: "Fireflies" },
  { id: "snow", label: "Lumen Snow" },
  { id: "aurora", label: "Aurora glow" },
  { id: "none", label: "Off (Fastest)" },
];

function DesktopHutCard({
  item,
  applied,
  applying,
  lowMem,
  onApply,
  onPreview,
}: {
  item: DesktopHutItem;
  applied: boolean;
  applying: boolean;
  lowMem: boolean;
  onApply: () => void;
  onPreview: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const thumbSrc = toStreamableMediaUrl(item.thumb);
  const previewVidSrc = item.previewVideo ? toStreamableMediaUrl(item.previewVideo) : "";

  return (
    <article
      className={`wp-tile ${applied ? "is-active" : ""}`}
      onMouseEnter={() => { if (!lowMem) setHovered(true); }}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="wp-thumb"
        onClick={onPreview}
        role="button"
        tabIndex={0}
        aria-label={`Preview ${item.name}`}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPreview(); } }}
      >
        <img
          src={thumbSrc}
          alt={item.name}
          loading="lazy"
          decoding="async"
          onError={(e) => { e.currentTarget.hidden = true; e.currentTarget.parentElement?.classList.add("is-missing"); }}
        />
        <span className="wp-missing-label" role="status">Preview unavailable · original artwork could not be loaded</span>
        {hovered && previewVidSrc && (
          <video
            className="wp-hover-vid"
            src={previewVidSrc}
            muted
            loop
            autoPlay
            playsInline
            preload="auto"
          />
        )}
        <span className="wp-tag live">● LIVE</span>
        {applied && <span className="wp-tag active">Active</span>}
      </div>
      <div className="wp-foot">
        <div className="wp-title">
          <strong>{item.name}</strong>
          <small>{item.category} · DesktopHut</small>
        </div>
        <button
          type="button"
          className={`btn wp-btn ${applied ? "applied" : "primary"}`}
          disabled={applied || applying}
          onClick={onApply}
        >
          {applying ? "…" : applied ? "Active" : "Set Live"}
        </button>
      </div>
    </article>
  );
}

function UploadedMediaCard({
  item,
  applied,
  onApply,
  onDelete,
  onRename,
}: {
  item: LocalMedia;
  applied: boolean;
  onApply: () => void;
  onDelete: () => void;
  onRename: (next: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.name);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(item.blob);
    const t = setTimeout(() => setUrl(objectUrl), 0);
    return () => {
      clearTimeout(t);
      URL.revokeObjectURL(objectUrl);
    };
  }, [item.blob]);

  const sizeMb = ((item.size || item.blob.size) / (1024 * 1024)).toFixed(1);
  const badge = item.kind === "video" ? "● LIVE VIDEO" : item.mime === "image/gif" ? "● LIVE GIF" : item.isAnimated ? "● LIVE IMG" : "IMAGE";

  return (
    <article className={`wp-tile ${applied ? "is-active" : ""}`}>
      <div className="wp-thumb" onClick={onApply} role="button" tabIndex={0} aria-label={`Apply ${item.name}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onApply(); } }}>
        {url && item.kind === "video" ? (
          <video className="wp-hover-vid" src={url} muted loop autoPlay playsInline preload="metadata" />
        ) : url ? (
          <img src={url} alt={item.name} decoding="async" />
        ) : (
          <div className="skeleton" style={{ width: "100%", height: "100%" }} />
        )}
        <span className={`wp-tag ${item.kind === "video" || item.isAnimated ? "live" : ""}`}>{badge}</span>
        {applied && <span className="wp-tag active">Active</span>}
      </div>
      <div className="wp-foot">
        <div className="wp-title">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) onRename(draft.trim());
                setEditing(false);
              }}
            >
              <input
                className="text-input"
                style={{ minHeight: 26, padding: "2px 6px", fontSize: 11.5 }}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => { if (draft.trim()) onRename(draft.trim()); setEditing(false); }}
                autoFocus
              />
            </form>
          ) : (
            <>
              <strong>{item.name}</strong>
              <small>{sizeMb} MB · Saved on device</small>
            </>
          )}
        </div>
        <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Rename" aria-label={`Rename ${item.name}`} onClick={() => { setDraft(item.name); setEditing(true); }}>
          <Icon name="edit" size={12} />
        </button>
        <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Delete" aria-label={`Delete ${item.name}`} onClick={onDelete}>
          <Icon name="trash" size={12} />
        </button>
        <button type="button" className={`btn wp-btn ${applied ? "applied" : "primary"}`} disabled={applied} onClick={onApply}>
          {applied ? "Active" : "Set"}
        </button>
      </div>
    </article>
  );
}

export function WallpaperStudio() {
  const { state, update, notify } = useGalaxy();
  const prefs = state.wallpaper;
  const plugins = state.desktopLayout?.plugins || DEFAULT_PLUGINS;
  const savedLiveUrls = state.savedLiveUrls || [];

  const [sourceTab, setSourceTab] = useState<SourceTab>("desktophut");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [showControls, setShowControls] = useState(false);

  // DesktopHut state
  const [dhCat, setDhCat] = useState("trending");
  const [dhItems, setDhItems] = useState<DesktopHutItem[]>([]);
  const [dhPage, setDhPage] = useState(1);
  const [dhMore, setDhMore] = useState(false);
  const [dhLoading, setDhLoading] = useState(true);
  const [dhNotice, setDhNotice] = useState("");
  const [applyingSlug, setApplyingSlug] = useState<string | null>(null);
  const [dhPreview, setDhPreview] = useState<(DesktopHutItem & { playerVideo?: string; downloadVideo?: string }) | null>(null);

  // My Live Uploads (IndexedDB videos, GIFs, animated WebPs, images)
  const [uploads, setUploads] = useState<LocalMedia[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [urlName, setUrlName] = useState("");

  // Curated state
  const [curatedCat, setCuratedCat] = useState<Collection>("All");
  const [curatedPreview, setCuratedPreview] = useState<Wallpaper | null>(null);

  // Safe APIs state
  const [apiItems, setApiItems] = useState<RemoteWallpaper[]>([]);
  const [apiPage, setApiPage] = useState(1);
  const [apiMore, setApiMore] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);

  const [cacheStats, setCacheStats] = useState({ count: 0, bytes: 0 });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const set = (patch: Partial<WallpaperPreferences>) =>
    update((s) => ({ ...s, wallpaper: { ...s.wallpaper, ...patch } }));
  const restoreDefaultWallpaper = () => {
    update((s) => ({ ...s, background: "/wallpapers/aurora-preview.webp", wallpaper: { ...s.wallpaper, ...DEFAULT_WALLPAPER } }));
    notify("Default wallpaper restored. Other appearance settings and saved data are unchanged.");
  };

  const refreshUploads = useCallback(async () => {
    try {
      const list = await listWallpaperUploads();
      setUploads(list);
    } catch {}
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setQuery(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      void getWallpaperCacheStats().then((s) => setCacheStats({ count: s.count, bytes: s.bytes }));
      void refreshUploads();
    }, 0);
    return () => clearTimeout(t);
  }, [refreshUploads]);

  // Fetch DesktopHut live catalog
  const loadDesktopHut = useCallback(async (pageNum: number, replace: boolean) => {
    setDhLoading(true);
    setDhNotice("");
    try {
      const params = new URLSearchParams({ category: dhCat, page: String(pageNum) });
      if (query) params.set("q", query);
      const res = await fetch(`/api/desktophut?${params}`);
      const data = await res.json();
      if (data.blocked) {
        setDhItems([]);
        setDhMore(false);
        setDhNotice(data.message || "Blocked by SafeSearch.");
        return;
      }
      const list = (data.items || []) as DesktopHutItem[];
      setDhItems((prev) => {
        if (replace) return list;
        const seen = new Set(prev.map((x) => x.slug));
        return [...prev, ...list.filter((x) => !seen.has(x.slug))];
      });
      setDhPage(pageNum);
      setDhMore(Boolean(data.hasMore));
      if (data.fallback) setDhNotice("Showing cached DesktopHut snapshot (live feed temporarily busy).");
    } catch {
      setDhNotice("DesktopHut feed busy — try again or use Local 4K.");
      setDhMore(false);
    } finally {
      setDhLoading(false);
    }
  }, [dhCat, query]);

  useEffect(() => {
    if (sourceTab !== "desktophut") return;
    const t = setTimeout(() => { void loadDesktopHut(1, true); }, 0);
    return () => clearTimeout(t);
  }, [sourceTab, dhCat, query, loadDesktopHut]);

  // Fetch Safe APIs (Wikimedia / Unsplash / Pexels / Pixabay)
  const loadSafeApis = useCallback(async (pageNum: number, replace: boolean) => {
    setApiLoading(true);
    try {
      const params = new URLSearchParams({ provider: "wikimedia", category: "Nature", page: String(pageNum), perPage: "12" });
      if (query) params.set("q", query);
      const res = await fetch(`/api/wallpapers/search?${params}`);
      const data = await res.json();
      const list = (data.items || []) as RemoteWallpaper[];
      setApiItems((prev) => (replace ? list : [...prev, ...list.filter((x) => !prev.some((p) => p.id === x.id))]));
      setApiPage(pageNum);
      setApiMore(Boolean(data.hasMore));
    } finally {
      setApiLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (sourceTab !== "apis") return;
    const t = setTimeout(() => { void loadSafeApis(1, true); }, 0);
    return () => clearTimeout(t);
  }, [sourceTab, query, loadSafeApis]);

  // Infinite scroll sentinel
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (sourceTab === "desktophut" && dhMore && !dhLoading) void loadDesktopHut(dhPage + 1, false);
        if (sourceTab === "apis" && apiMore && !apiLoading) void loadSafeApis(apiPage + 1, false);
      },
      { rootMargin: "260px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [apiLoading, apiMore, apiPage, dhLoading, dhMore, dhPage, loadDesktopHut, loadSafeApis, sourceTab]);

  const applyDesktopHut = async (item: DesktopHutItem, useFullFile = false) => {
    setApplyingSlug(item.slug);
    try {
      let playerVideo = item.playerVideo || "";
      let downloadVideo = item.downloadVideo || "";
      if (!playerVideo) {
        const res = await fetch(`/api/desktophut?slug=${encodeURIComponent(item.slug)}`);
        const d = await res.json();
        playerVideo = d.playerVideo || item.previewVideo;
        downloadVideo = d.downloadVideo || playerVideo;
      }
      const primaryRaw = useFullFile && downloadVideo ? downloadVideo : (playerVideo || item.previewVideo);
      const fallbackRaw = item.previewVideo || playerVideo || downloadVideo;
      if (primaryRaw) {
        update((s) => ({
          ...s,
          background: toStreamableMediaUrl(item.thumb),
          wallpaper: {
            ...s.wallpaper,
            id: "custom-video",
            customVideo: toStreamableMediaUrl(primaryRaw),
            fallbackVideo: fallbackRaw ? toStreamableMediaUrl(fallbackRaw) : "",
            motion: true,
            remoteLabel: item.name,
            remoteCredit: "DesktopHut.com",
          },
        }));
        notify(`Live wallpaper "${item.name}" applied & saved!`);
      } else {
        update((s) => ({
          ...s,
          background: toStreamableMediaUrl(item.thumb),
          wallpaper: { ...s.wallpaper, id: "remote", customVideo: "", fallbackVideo: "", remoteLabel: item.name, remoteCredit: "DesktopHut.com" },
        }));
        notify(`${item.name} applied`);
      }
    } catch {
      if (item.previewVideo) {
        update((s) => ({
          ...s,
          background: toStreamableMediaUrl(item.thumb),
          wallpaper: {
            ...s.wallpaper,
            id: "custom-video",
            customVideo: toStreamableMediaUrl(item.previewVideo),
            fallbackVideo: item.previewVideo,
            motion: true,
            remoteLabel: item.name,
            remoteCredit: "DesktopHut.com",
          },
        }));
        notify(`Live preview "${item.name}" applied!`);
      } else {
        notify("Could not load video from DesktopHut.");
      }
    } finally {
      setApplyingSlug(null);
    }
  };

  const openDhPreview = async (item: DesktopHutItem) => {
    setDhPreview(item);
    try {
      const res = await fetch(`/api/desktophut?slug=${encodeURIComponent(item.slug)}`);
      const d = await res.json();
      setDhPreview((cur) =>
        cur?.slug === item.slug
          ? {
              ...cur,
              playerVideo: d.playerVideo || item.previewVideo,
              downloadVideo: d.downloadVideo || d.playerVideo || item.previewVideo,
            }
          : cur
      );
    } catch {}
  };

  const applyLocal = (w: Wallpaper) => {
    const hasParticles = w.effect !== "none" && !w.video;
    update((s) => ({
      ...s,
      background: w.poster,
      wallpaper: {
        ...s.wallpaper,
        id: w.id,
        customVideo: "",
        fallbackVideo: "",
        remoteLabel: w.name,
        remoteCredit: w.credit,
        motion: true,
        effects: hasParticles ? true : s.wallpaper.effects,
        particleMode: hasParticles && s.wallpaper.particleMode === "none" ? "auto" : s.wallpaper.particleMode,
      },
    }));
    notify(`${w.name} ${w.video || hasParticles ? "(Live)" : ""} applied & saved!`);
  };

  const applyUpload = (item: LocalMedia) => {
    if (item.kind === "video") {
      update((s) => ({
        ...s,
        wallpaper: {
          ...s.wallpaper,
          id: "custom-video",
          customVideo: `local-video:${item.id}`,
          fallbackVideo: "",
          motion: true,
          remoteLabel: item.name,
          remoteCredit: "My Live Upload",
        },
      }));
      notify(`Live video "${item.name}" applied & saved!`);
    } else {
      update((s) => ({
        ...s,
        background: `local-image:${item.id}`,
        wallpaper: {
          ...s.wallpaper,
          id: "custom-image",
          customVideo: "",
          fallbackVideo: "",
          motion: true,
          remoteLabel: item.name,
          remoteCredit: item.mime === "image/gif" ? "My Live GIF" : "My Upload",
        },
      }));
      notify(`"${item.name}" applied & saved!`);
    }
  };

  const applySavedUrl = (entry: SavedLiveUrl) => {
    if (entry.kind === "video") {
      update((s) => ({
        ...s,
        wallpaper: {
          ...s.wallpaper,
          id: "custom-video",
          customVideo: entry.url,
          fallbackVideo: "",
          motion: true,
          remoteLabel: entry.name,
          remoteCredit: "Saved Live URL",
        },
      }));
    } else {
      update((s) => ({
        ...s,
        background: entry.url,
        wallpaper: {
          ...s.wallpaper,
          id: "remote",
          customVideo: "",
          fallbackVideo: "",
          motion: true,
          remoteLabel: entry.name,
          remoteCredit: "Saved Live Image URL",
        },
      }));
    }
    notify(`"${entry.name}" applied & saved!`);
  };

  const applyRemotePhoto = async (item: RemoteWallpaper) => {
    update((s) => ({
      ...s,
      background: item.full,
      wallpaper: { ...s.wallpaper, id: "remote", customVideo: "", fallbackVideo: "", remoteLabel: item.name, remoteCredit: item.credit },
    }));
    notify(`${item.name} applied & saved!`);
    const ok = await cacheWallpaperFromUrl(item.full, item.name);
    if (ok) void getWallpaperCacheStats().then((s) => setCacheStats({ count: s.count, bytes: s.bytes }));
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadError("");
    setUploading(true);
    try {
      let lastSaved: LocalMedia | null = null;
      for (const file of Array.from(files)) {
        const lower = file.name.toLowerCase();
        const isVideo = file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/.test(lower);
        const isImage = file.type.startsWith("image/") || /\.(gif|webp|apng|png|jpe?g|avif)$/.test(lower);
        if (!isVideo && !isImage) throw new Error(`Unsupported file "${file.name}". Use MP4, WebM, GIF, animated WebP, APNG, PNG, or JPG.`);
        if (isVideo && file.size > 300 * 1024 * 1024) throw new Error("Max video size is 300 MB.");
        if (isImage && file.size > 60 * 1024 * 1024) throw new Error("Max live image/GIF size is 60 MB.");
        // Stored raw in IndexedDB so GIF/WebP animation stays 100% intact and localStorage never overflows!
        lastSaved = await saveLocalMedia(file, isVideo ? "video" : "image", files.length === 1 && uploadName.trim() ? uploadName.trim() : undefined);
      }
      setUploadName("");
      await refreshUploads();
      setSourceTab("uploads");
      if (lastSaved) applyUpload(lastSaved);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError("");
    try {
      const u = new URL(urlInput.trim());
      if (u.protocol !== "https:") throw new Error();
      const isVideo = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u.pathname);
      const entry: SavedLiveUrl = {
        id: crypto.randomUUID(),
        name: urlName.trim() || u.pathname.split("/").pop()?.replace(/\.[^.]+$/, "") || u.hostname,
        url: u.href,
        kind: isVideo ? "video" : "image",
        createdAt: Date.now(),
      };
      update((s) => ({
        ...s,
        savedLiveUrls: [entry, ...(s.savedLiveUrls || []).filter((x) => x.url !== entry.url)].slice(0, 60),
      }));
      applySavedUrl(entry);
      setUrlInput("");
      setUrlName("");
    } catch {
      setUploadError("Enter a valid HTTPS URL to a live GIF, animated WebP, image, or MP4/WebM video.");
    }
  };

  const filteredCurated = useMemo(() => {
    const q = query.toLowerCase();
    return WALLPAPERS.filter((w) => {
      const catOk = curatedCat === "All" ? true : curatedCat === "Live" ? w.live : w.collection === curatedCat;
      if (!catOk) return false;
      return !q || `${w.name} ${w.collection} ${w.tagline}`.toLowerCase().includes(q);
    });
  }, [curatedCat, query]);

  const activeName = getWallpaper(prefs.id)?.name || prefs.remoteLabel || "Custom wallpaper";
  const myTotal = uploads.length + savedLiveUrls.length;

  return (
    <section className="wp-studio" aria-labelledby="wp-heading">
      <header className="compact-page-head">
        <div>
          <h1 id="wp-heading">Wallpapers</h1>
          <p className="page-subtitle">
            Active: <strong>{activeName}</strong> ·{" "}
            <span className={prefs.motion ? "status-ok" : "status-error"}>
              {prefs.motion ? "● Live motion ON" : "○ Motion paused"}
            </span>
          </p>
        </div>
        <div className="wp-head-actions">
          <button type="button" className="btn" onClick={restoreDefaultWallpaper} aria-label="Restore default wallpaper"><Icon name="rotateCcw" size={14} /> Default wallpaper</button>
          <label className="btn upload-label">
            <Icon name="upload" size={14} /> {uploading ? "Saving…" : "Add Live Image / Video"}
            <input
              type="file"
              accept="image/gif,image/webp,image/apng,image/png,image/jpeg,image/avif,video/mp4,video/webm,video/quicktime"
              multiple
              hidden
              disabled={uploading}
              onChange={(e) => { void handleUploadFiles(e.target.files); e.target.value = ""; }}
            />
          </label>
          <button
            type="button"
            className={`btn ${showControls ? "primary" : ""}`}
            onClick={() => setShowControls((v) => !v)}
          >
            <Icon name="sliders" size={14} /> Tweaks
          </button>
          <a className="btn" href={WALLPAPER_PACK.href} download title="Procedural wallpaper pack (about 0.2 MB)">
            <Icon name="download" size={14} /> Wallpaper Pack
          </a>
        </div>
      </header>

      {showControls && (
        <section className="surface wp-controls-drawer" aria-label="Wallpaper tuning">
          <div className="wp-ctrl-item">
            <span>Live motion</span>
            <PreferenceSwitch label="Live motion" checked={prefs.motion} onChange={() => set({ motion: !prefs.motion })} />
          </div>
          <div className="wp-ctrl-item">
            <span>Live particles</span>
            <select
              className="text-input"
              aria-label="Particle effect"
              value={prefs.effects ? prefs.particleMode : "none"}
              onChange={(e) => {
                const mode = e.target.value as ParticleMode;
                set({ particleMode: mode, effects: mode !== "none" });
              }}
            >
              {PARTICLE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          <div className="wp-ctrl-item">
            <span>Speed · {(plugins.wallpaperRate ?? 1).toFixed(2)}×</span>
            <input
              type="range"
              min="0.25"
              max="1.5"
              step="0.25"
              value={plugins.wallpaperRate ?? 1}
              aria-label="Live video playback speed"
              onChange={(e) =>
                update((s) => ({
                  ...s,
                  desktopLayout: {
                    ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT),
                    plugins: { ...(s.desktopLayout?.plugins || DEFAULT_PLUGINS), wallpaperRate: Number(e.target.value) },
                  },
                }))
              }
            />
          </div>
          <div className="wp-ctrl-item">
            <span>Dim · {prefs.dim}%</span>
            <input type="range" min="0" max="80" value={prefs.dim} aria-label="Dimming" onChange={(e) => set({ dim: Number(e.target.value) })} />
          </div>
          <div className="wp-ctrl-item">
              <span>Color vibrance · {prefs.hdrBoost ?? 20}%</span>
            <input type="range" min="0" max="100" value={prefs.hdrBoost ?? 20} aria-label="Color vibrance" onChange={(e) => set({ hdrBoost: Number(e.target.value), vivid: Number(e.target.value) > 0 })} />
          </div>
          <div className="wp-ctrl-item">
            <span>Quality</span>
            <select className="text-input" aria-label="Video quality" value={prefs.quality} onChange={(e) => set({ quality: e.target.value as WallpaperPreferences["quality"] })}>
              <option value="auto">Auto</option>
              <option value="1080p">1080p (Fast)</option>
              <option value="4k">4K Ultra HD</option>
            </select>
          </div>
          <div className="wp-ctrl-item">
            <span>Cache · {(cacheStats.bytes / (1024 * 1024)).toFixed(1)} MB</span>
            <button type="button" className="btn" style={{ minHeight: 30, padding: "4px 10px", fontSize: 11 }} disabled={cacheStats.count === 0} onClick={async () => { await clearWallpaperCache(); setCacheStats({ count: 0, bytes: 0 }); notify("Cache cleared"); }}>
              Clear
            </button>
          </div>
        </section>
      )}

      {/* Primary Tabs + Search */}
      <div className="clean-toolbar">
        <div className="filter-row" role="tablist" aria-label="Wallpaper source">
          <button type="button" role="tab" aria-selected={sourceTab === "desktophut"} className={`pill ${sourceTab === "desktophut" ? "active" : ""}`} onClick={() => setSourceTab("desktophut")}>
            DesktopHut Live
          </button>
          <button type="button" role="tab" aria-selected={sourceTab === "uploads"} className={`pill ${sourceTab === "uploads" ? "active" : ""}`} onClick={() => { setSourceTab("uploads"); void refreshUploads(); }}>
            My Live Uploads ({myTotal})
          </button>
          <button type="button" role="tab" aria-selected={sourceTab === "curated"} className={`pill ${sourceTab === "curated" ? "active" : ""}`} onClick={() => setSourceTab("curated")}>
            Local 4K ({WALLPAPERS.length})
          </button>
          <button type="button" role="tab" aria-selected={sourceTab === "gradients"} className={`pill ${sourceTab === "gradients" ? "active" : ""}`} onClick={() => setSourceTab("gradients")}>
            Lumen Gradients ({LUMEN_GRADIENTS.length})
          </button>
          <button type="button" role="tab" aria-selected={sourceTab === "apis"} className={`pill ${sourceTab === "apis" ? "active" : ""}`} onClick={() => setSourceTab("apis")}>
            4K Photos
          </button>
        </div>
        {sourceTab !== "uploads" && (
          <label className="search-box compact-search">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={sourceTab === "desktophut" ? "Search 25,000+ DesktopHut live…" : "Search wallpapers…"}
              aria-label="Search wallpapers"
            />
          </label>
        )}
      </div>

      {/* DESKTOPHUT LIVE */}
      {sourceTab === "desktophut" && (
        <>
          <div className="cat-scroll" role="group" aria-label="DesktopHut categories">
            {DH_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`cat-chip ${dhCat === c.id && !query ? "active" : ""}`}
                onClick={() => { setSearchInput(""); setQuery(""); setDhCat(c.id); }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {dhNotice && <p className="inline-hint" role="status">{dhNotice}</p>}

          {dhLoading && dhItems.length === 0 ? (
            <div className="wp-grid">
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="wp-tile"><div className="wp-thumb skeleton" /><div className="wp-foot"><div className="skeleton" style={{ height: 14, width: "60%" }} /></div></div>
              ))}
            </div>
          ) : (
            <div className="wp-grid">
              {dhItems.map((item) => (
                <DesktopHutCard
                  key={item.slug}
                  item={item}
                  applied={prefs.remoteLabel === item.name && prefs.id === "custom-video"}
                  applying={applyingSlug === item.slug}
                  lowMem={Boolean(plugins.lowMemoryMode)}
                  onApply={() => void applyDesktopHut(item)}
                  onPreview={() => void openDhPreview(item)}
                />
              ))}
            </div>
          )}

          {!dhLoading && dhItems.length === 0 && (
            <div className="empty-state">
              <Icon name="search" size={26} />
              <h3>No live wallpapers found</h3>
              <p>Try anime, lofi, cyberpunk, samurai, porsche, or space.</p>
            </div>
          )}

          <div ref={sentinelRef} className="load-more-row">
            {dhLoading && dhItems.length > 0 ? <span className="chip">Loading more…</span> : dhMore ? <button type="button" className="btn" onClick={() => void loadDesktopHut(dhPage + 1, false)}>Load more</button> : null}
          </div>
          <p className="studio-fineprint">
            Streamed inline via <code>/api/desktophut/media</code> so videos loop smoothly on desktop &amp; boot screen. Source: <a href="https://www.desktophut.com/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>desktophut.com</a>.
          </p>
        </>
      )}

      {/* MY LIVE UPLOADS (GIFs, Animated WebP, APNG, MP4, WebM, Saved URLs) */}
      {sourceTab === "uploads" && (
        <div className="tweaks-stack">
          <section className="surface studio-panel">
            <div className="studio-grid-2" style={{ marginTop: 0 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  className="text-input"
                  placeholder="Optional custom name for your upload…"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  aria-label="Custom upload name"
                />
                <label
                  className="upload-drop"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); void handleUploadFiles(e.dataTransfer.files); }}
                >
                  <Icon name="upload" size={22} />
                  <strong>{uploading ? "Saving to device…" : "Drop or Choose Live Images / Videos"}</strong>
                  <span>Animated GIF, Animated WebP, APNG, PNG, JPG (≤60 MB) · MP4, WebM, MOV (≤300 MB)</span>
                  <input
                    type="file"
                    accept="image/gif,image/webp,image/apng,image/png,image/jpeg,image/avif,video/mp4,video/webm,video/quicktime"
                    multiple
                    hidden
                    disabled={uploading}
                    onChange={(e) => { void handleUploadFiles(e.target.files); e.target.value = ""; }}
                  />
                </label>
              </div>

              <form onSubmit={handleAddUrl} style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
                <span className="studio-field-label">Or add a Live GIF / Video URL</span>
                <input className="text-input" placeholder="Name (e.g. Neon Rain GIF)" value={urlName} onChange={(e) => setUrlName(e.target.value)} aria-label="Wallpaper URL name" />
                <input className="text-input" placeholder="https://example.com/live.gif or .mp4 / .webm" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} aria-label="Direct HTTPS live image or video URL" required />
                <button type="submit" className="btn primary"><Icon name="plus" size={14} /> Save &amp; Set Live</button>
              </form>
            </div>
            {uploadError && <p className="studio-error" role="alert">{uploadError}</p>}
          </section>

          <section>
            <h2 className="section-label" style={{ marginTop: 6 }}>Your Uploaded Live Images &amp; Videos ({uploads.length})</h2>
            {uploads.length > 0 ? (
              <div className="wp-grid">
                {uploads.map((item) => {
                  const applied =
                    (item.kind === "video" && prefs.customVideo === `local-video:${item.id}`) ||
                    (item.kind === "image" && state.background === `local-image:${item.id}` && prefs.id === "custom-image");
                  return (
                    <UploadedMediaCard
                      key={item.id}
                      item={item}
                      applied={applied}
                      onApply={() => applyUpload(item)}
                      onRename={async (next) => {
                        await renameLocalMedia(item.id, next);
                        if (applied) set({ remoteLabel: next });
                        await refreshUploads();
                        notify(`Renamed to "${next}"`);
                      }}
                      onDelete={async () => {
                        await removeLocalMedia(item.id);
                        await refreshUploads();
                        notify(`Deleted "${item.name}"`);
                      }}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: "34px 18px" }}>
                <Icon name="image" size={26} />
                <h3>No uploads yet</h3>
                <p>Upload any animated GIF, WebP, MP4, or WebM above and it will show right here with live preview and stay saved across reloads.</p>
              </div>
            )}
          </section>

          {savedLiveUrls.length > 0 && (
            <section>
              <h2 className="section-label">Your Saved Live URLs ({savedLiveUrls.length})</h2>
              <div className="wp-grid">
                {savedLiveUrls.map((entry) => {
                  const applied =
                    (entry.kind === "video" && prefs.customVideo === entry.url) ||
                    (entry.kind === "image" && state.background === entry.url && prefs.id === "remote");
                  return (
                    <article key={entry.id} className={`wp-tile ${applied ? "is-active" : ""}`}>
                      <div className="wp-thumb" onClick={() => applySavedUrl(entry)} role="button" tabIndex={0}>
                        {entry.kind === "video" ? (
                          <video className="wp-hover-vid" src={toStreamableMediaUrl(entry.url)} muted loop autoPlay playsInline preload="metadata" />
                        ) : (
                          <img src={entry.url} alt={entry.name} loading="lazy" />
                        )}
                        <span className="wp-tag live">{entry.kind === "video" ? "● URL VIDEO" : "● URL IMG"}</span>
                        {applied && <span className="wp-tag active">Active</span>}
                      </div>
                      <div className="wp-foot">
                        <div className="wp-title">
                          <strong>{entry.name}</strong>
                          <small>{entry.url.replace(/^https:\/\//, "").slice(0, 34)}</small>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 28, height: 28 }}
                          aria-label={`Remove ${entry.name}`}
                          onClick={() => {
                            update((s) => ({ ...s, savedLiveUrls: (s.savedLiveUrls || []).filter((x) => x.id !== entry.id) }));
                            notify("Removed saved URL");
                          }}
                        >
                          <Icon name="trash" size={12} />
                        </button>
                        <button type="button" className={`btn wp-btn ${applied ? "applied" : "primary"}`} disabled={applied} onClick={() => applySavedUrl(entry)}>
                          {applied ? "Active" : "Set"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <details className="surface classic-wallpapers">
            <summary><Icon name="layers" size={15} /><div><strong>Original 16 Galaxy Backgrounds</strong><span>Classic static wallpapers</span></div><Icon name="chevron" size={14} /></summary>
            <div className="background-grid" style={{ padding: "0 18px 18px" }}>
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.src}
                  className={`background-card ${state.background === bg.src && prefs.id === "custom" ? "active" : ""}`}
                  onClick={() => {
                    update((s) => ({ ...s, background: bg.src, wallpaper: { ...s.wallpaper, id: "custom", customVideo: "", fallbackVideo: "", remoteLabel: bg.name } }));
                    notify(`${bg.name} applied & saved`);
                  }}
                >
                  <img src={bg.src} alt={bg.name} loading="lazy" decoding="async" />
                  <span>{bg.name}</span>
                </button>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* LOCAL CURATED 4K */}
      {sourceTab === "curated" && (
        <>
          <div className="cat-scroll" role="group" aria-label="Curated categories">
            {COLLECTIONS.map((c) => (
              <button key={c} type="button" className={`cat-chip ${curatedCat === c ? "active" : ""}`} onClick={() => setCuratedCat(c)}>{c}</button>
            ))}
          </div>
          <div className="wp-grid">
            {filteredCurated.map((w) => {
              const applied = prefs.id === w.id;
              return (
                <article key={w.id} className={`wp-tile ${applied ? "is-active" : ""}`}>
                  <div className="wp-thumb" style={{ background: `radial-gradient(ellipse at 25% 20%, ${w.color}88, transparent 60%), linear-gradient(145deg, ${w.color}33, #0a101b 75%)` }} onClick={() => setCuratedPreview(w)} role="button" tabIndex={0} aria-label={`Preview ${w.name}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setCuratedPreview(w); } }}>
                    <img src={w.thumb} alt={w.name} loading="lazy" decoding="async" onError={(e) => { e.currentTarget.hidden = true; e.currentTarget.parentElement?.classList.add("is-missing"); }} />
                    <span className="wp-missing-label" role="status">Wallpaper preview unavailable · color fallback</span>
                    <span className={`wp-tag ${w.live ? "live" : ""}`}>{w.video ? "● 4K VIDEO" : "1080p STILL"}</span>
                    {applied && <span className="wp-tag active">Active</span>}
                  </div>
                  <div className="wp-foot">
                    <div className="wp-title">
                      <strong>{w.name}</strong>
                      <small>{w.collection} · {w.video ? "Looping MP4/WebM" : w.live ? `Live ${w.effect}` : "Instant local"}</small>
                    </div>
                    <a className="icon-btn" style={{ width: 30, height: 30 }} href={w.poster} download={`galaxy-${w.id}-1080p.webp`} title="Download 1080p still" aria-label={`Download 1080p still for ${w.name}`}>
                      <Icon name="download" size={13} />
                    </a>
                    <button type="button" className={`btn wp-btn ${applied ? "applied" : "primary"}`} disabled={applied} onClick={() => applyLocal(w)}>
                      {applied ? "Active" : "Set"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* LUMEN & MACOS INSTANT GRADIENT WALLPAPERS */}
      {sourceTab === "gradients" && (
        <>
          <div className="wp-grid">
            {LUMEN_GRADIENTS.filter((g) => !query || `${g.name} ${g.tagline}`.toLowerCase().includes(query.toLowerCase())).map((g) => {
              const applied = prefs.id === "lumen-gradient" && prefs.gradientCss === g.css;
              return (
                <article key={g.id} className={`wp-tile ${applied ? "is-active" : ""}`}>
                  <div
                    className="wp-thumb"
                    style={{ background: g.css }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Apply ${g.name}`}
                    onClick={() => {
                      update((s) => ({
                        ...s,
                        appearance: { ...s.appearance, accent: g.accent },
                        wallpaper: {
                          ...s.wallpaper,
                          id: "lumen-gradient",
                          gradientCss: g.css,
                          customVideo: "",
                          fallbackVideo: "",
                          remoteLabel: g.name,
                          remoteCredit: "Lumen × Galaxy Gradients",
                          effects: true,
                          particleMode: g.id === "lumen-christmas" ? "snow" : "stars",
                          motion: true,
                        },
                      }));
                      notify(`"${g.name}" applied with matching accent!`);
                    }}
                  >
                    <span className="wp-tag live">0 KB · 120 FPS</span>
                    {applied && <span className="wp-tag active">Active</span>}
                  </div>
                  <div className="wp-foot">
                    <div className="wp-title">
                      <strong>{g.name}</strong>
                      <small>{g.tagline}</small>
                    </div>
                    <button
                      type="button"
                      className={`btn wp-btn ${applied ? "applied" : "primary"}`}
                      disabled={applied}
                      onClick={() => {
                        update((s) => ({
                          ...s,
                          appearance: { ...s.appearance, accent: g.accent },
                          wallpaper: {
                            ...s.wallpaper,
                            id: "lumen-gradient",
                            gradientCss: g.css,
                            customVideo: "",
                            fallbackVideo: "",
                            remoteLabel: g.name,
                            remoteCredit: "Lumen × Galaxy Gradients",
                            effects: true,
                            particleMode: g.id === "lumen-christmas" ? "snow" : "stars",
                            motion: true,
                          },
                        }));
                        notify(`"${g.name}" applied!`);
                      }}
                    >
                      {applied ? "Active" : "Set"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="studio-fineprint">Zero-download GPU gradient wallpapers from Lumen-OS &amp; macOS — pairs automatically with twinkling stars or festive snow.</p>
        </>
      )}

      {/* SAFE SEARCH 4K PHOTOS */}
      {sourceTab === "apis" && (
        <>
          {apiLoading && apiItems.length === 0 ? (
            <div className="wp-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="wp-tile"><div className="wp-thumb skeleton" /><div className="wp-foot"><div className="skeleton" style={{ height: 14, width: "60%" }} /></div></div>
              ))}
            </div>
          ) : (
            <div className="wp-grid">
              {apiItems.map((item) => {
                const applied = prefs.id === "remote" && state.background === item.full;
                return (
                  <article key={item.id} className={`wp-tile ${applied ? "is-active" : ""}`}>
                    <div className="wp-thumb">
                      <img src={item.thumb} alt={item.name} loading="lazy" decoding="async" />
                      <span className="wp-tag">{item.width >= 3800 ? "4K+" : `${item.width}px`}</span>
                    </div>
                    <div className="wp-foot">
                      <div className="wp-title">
                        <strong>{item.name}</strong>
                        <small>{item.credit.slice(0, 34)}</small>
                      </div>
                      <a className="icon-btn" style={{ width: 30, height: 30 }} href={item.full} target="_blank" rel="noopener noreferrer" title="Open full photo" aria-label={`Download ${item.name}`}>
                        <Icon name="download" size={13} />
                      </a>
                      <button type="button" className={`btn wp-btn ${applied ? "applied" : "primary"}`} disabled={applied} onClick={() => void applyRemotePhoto(item)}>
                        {applied ? "Active" : "Set"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <div ref={sentinelRef} className="load-more-row">
            {apiLoading && apiItems.length > 0 ? <span className="chip">Loading…</span> : apiMore ? <button type="button" className="btn" onClick={() => void loadSafeApis(apiPage + 1, false)}>Load more</button> : null}
          </div>
        </>
      )}

      {/* DesktopHut Live Preview Modal */}
      {dhPreview && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDhPreview(null); }}>
          <div className="modal-card wp-modal" role="dialog" aria-modal="true" aria-label={dhPreview.name}>
            <div className="wp-modal-media">
              <video
                key={dhPreview.playerVideo || dhPreview.previewVideo}
                src={toStreamableMediaUrl(dhPreview.playerVideo || dhPreview.previewVideo)}
                poster={toStreamableMediaUrl(dhPreview.thumb)}
                autoPlay
                loop
                muted
                playsInline
                controls
              />
            </div>
            <div className="wp-modal-body">
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>{dhPreview.name}</h2>
                <small style={{ color: "var(--muted)" }}>{dhPreview.category} · Live MP4 via DesktopHut.com</small>
              </div>
              <div className="wp-modal-actions">
                <button type="button" className="btn primary" disabled={applyingSlug === dhPreview.slug} onClick={() => void applyDesktopHut(dhPreview, false)}>
                  {applyingSlug === dhPreview.slug ? "Applying…" : "Set Live (Fast HD)"}
                </button>
                {dhPreview.downloadVideo && dhPreview.downloadVideo !== dhPreview.playerVideo && (
                  <button type="button" className="btn" disabled={applyingSlug === dhPreview.slug} onClick={() => void applyDesktopHut(dhPreview, true)}>
                    Set Full Quality
                  </button>
                )}
                {dhPreview.downloadVideo && (
                  <a className="btn" href={dhPreview.downloadVideo} target="_blank" rel="noopener noreferrer">
                    <Icon name="download" size={13} /> Download MP4
                  </a>
                )}
                <button type="button" className="btn" onClick={() => setDhPreview(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Curated Local Preview Modal */}
      {curatedPreview && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setCuratedPreview(null); }}>
          <div className="modal-card wp-modal" role="dialog" aria-modal="true" aria-label={curatedPreview.name}>
            <div className="wp-modal-media" style={{ position: "relative", background: `radial-gradient(ellipse at 25% 20%, ${curatedPreview.color}88, transparent 60%), linear-gradient(145deg, ${curatedPreview.color}33, #0a101b 75%)` }}>
              {curatedPreview.video1080 ? (
                <video src={curatedPreview.video1080} poster={curatedPreview.preview} autoPlay loop muted playsInline controls onError={(e) => { e.currentTarget.hidden = true; e.currentTarget.parentElement?.classList.add("is-missing"); }} />
              ) : (
                <img src={curatedPreview.preview} alt={curatedPreview.name} onError={(e) => { e.currentTarget.hidden = true; e.currentTarget.parentElement?.classList.add("is-missing"); }} />
              )}
              <span className="wp-missing-label" role="status">Preview unavailable · color fallback</span>
            </div>
            <div className="wp-modal-body">
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>{curatedPreview.name}</h2>
                <small style={{ color: "var(--muted)" }}>{curatedPreview.collection} · {curatedPreview.width} × {curatedPreview.height} · {curatedPreview.credit}</small>
              </div>
              <div className="wp-modal-actions">
                <button type="button" className="btn primary" onClick={() => { applyLocal(curatedPreview); setCuratedPreview(null); }}>Set Background</button>
                <a className="btn" href={curatedPreview.poster} download={`galaxy-${curatedPreview.id}-1080p.webp`}><Icon name="download" size={13} /> 1080p WebP</a>
                <a className="btn" href={hdrDownload(curatedPreview)} download={`galaxy-${curatedPreview.id}.avif`}><Icon name="download" size={13} /> SDR AVIF</a>
                <button type="button" className="btn" onClick={() => setCuratedPreview(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
