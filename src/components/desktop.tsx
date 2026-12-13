"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { internalAppUrl, safeResource } from "@/lib/connections";
import { searchUrl } from "@/lib/data";
import { DAY_NAMES, DEFAULT_LUX_PROFILE } from "@/lib/lumen";
import {
  DAILY_QUOTES,
  DEFAULT_PLUGINS,
  type AppletId,
  type DeskletKind,
  type DesktopStyle,
  type ExtensionId,
} from "@/lib/plugins";
import {
  DEFAULT_DESKTOP_LAYOUT,
  DEFAULT_MENU_FAVORITES,
  type DesktopLayoutPreferences,
  type DesktopWidget,
} from "@/lib/preferences";
import { STORE_APPS } from "@/lib/app-store";
import { evaluateExpressionText } from "@/lib/safe-math";
import { getStartupModeServerSnapshot, isSafeMode, subscribeStartupMode } from "@/lib/startup-mode.js";
import { countNodes, loadVfs, subscribeVfs } from "@/lib/virtual-fs";
import { useGalaxy } from "./galaxy-provider";
import { LuxAvatar, LuxName } from "./lux-avatar";
import { Icon, type IconName } from "./icons";

type AppCategory = "Internet" | "Media" | "Games" | "System" | "Accessories" | "Preferences" | "Plugins" | "Discover" | "Security Tools" | "Custom";

interface AppItem {
  id: string;
  name: string;
  originalName: string;
  url: string;
  icon: string;
  glyph: IconName;
  glyphColor?: string;
  description: string;
  category: AppCategory;
  custom?: boolean;
  storeApp?: boolean;
  defaultOnDesktop?: boolean;
}

interface Bounds { x: number; y: number; w: number; h: number }
interface WindowState extends Bounds {
  id: string;
  appId: string;
  title: string;
  url: string;
  directUrl: string;
  glyph: IconName;
  glyphColor?: string;
  z: number;
  workspace: number;
  minimized: boolean;
  maximized: boolean;
  restore?: Bounds;
  reload: number;
}

type WindowGesture = { id: string; el: HTMLElement | null; type: "move" | "resize"; dir: string; startX: number; startY: number; bounds: Bounds; last: Bounds };
type IconGesture = { appId: string; startX: number; startY: number; origX: number; origY: number; moved: boolean };
type WidgetGesture = { widgetId: string; el: HTMLElement | null; startX: number; startY: number; origX: number; origY: number; lastX: number; lastY: number };

const BUILTIN_APPS: Array<Omit<AppItem, "originalName">> = [
  { id: "browser", name: "Browser", url: "/slate", icon: "/assets/icons/earth.png", glyph: "browser", glyphColor: "#60a5fa", description: "Fast tabbed browser with smart launch cards", category: "Internet" },
  { id: "play", name: "Lumen-Play", url: "/play", icon: "", glyph: "gamepad", glyphColor: "#3b82f6", description: "PS5-style console launcher & cloud gaming hub", category: "Games" },
  { id: "pyrite", name: "Pyrite", url: "/pyrite/", icon: "/assets/icons/pyrite.png", glyph: "film", glyphColor: "#fb923c", description: "Movies & TV streaming via direct cached bridge", category: "Media" },
  { id: "ripple", name: "Ripple Audio", url: "/ripple", icon: "/assets/icons/ripple.png", glyph: "music", glyphColor: "#a78bfa", description: "Lumify ambient tracks, SomaFM radio & local files", category: "Media" },
  { id: "ai", name: "Ciri & AI Hub", url: "/ai", icon: "", glyph: "sparkles", glyphColor: "#c084fc", description: "Lumen's Ciri OS assistant + 12 AI providers", category: "Internet" },
  { id: "chat", name: "Lumen Chat", url: "/chat", icon: "", glyph: "message", glyphColor: "#818cf8", description: "Live multi-channel chat with Lux badges & reactions", category: "Internet" },
  { id: "shop", name: "Lux Shop", url: "/shop", icon: "", glyph: "gift", glyphColor: "#facc15", description: "Daily Lux, promo codes, avatar crowns & aura rings", category: "Preferences" },
  { id: "weather", name: "Weather", url: "/weather", icon: "", glyph: "cloud", glyphColor: "#38bdf8", description: "Live city weather, hourly curve & 7-day forecast", category: "Accessories" },
  { id: "books", name: "Game Library", url: "/books", icon: "/assets/icons/books.png", glyph: "game", glyphColor: "#c084fc", description: "555 games and interactive experiences", category: "Games" },
  { id: "singularity-arcade", name: "Singularity Arcade", url: "/books", icon: "", glyph: "gamepad", glyphColor: "#8de0c6", description: "12 integrated canvas games from your Singularity source", category: "Games" },
  { id: "terminal", name: "Terminal", url: "/terminal", icon: "", glyph: "terminal", glyphColor: "#4ade80", description: "Sandboxed Linux shell (xterm.js + local VFS)", category: "System" },
  { id: "files", name: "Files", url: "/files", icon: "", glyph: "folder", glyphColor: "#fbbf24", description: "Virtual file explorer synced with Terminal", category: "Accessories" },
  { id: "wallpapers", name: "Wallpapers", url: "/wallpapers", icon: "", glyph: "image", glyphColor: "#f472b6", description: "DesktopHut live, Lumen gradients & 4K gallery", category: "Preferences" },
  { id: "apps", name: "App Store", url: "/apps", icon: "/assets/icons/apps.png", glyph: "download", glyphColor: "#818cf8", description: "Browse apps and pin website shortcuts to your Menu", category: "Internet" },
  { id: "plugins", name: "Plugins & Tweaks", url: "/plugins", icon: "", glyph: "puzzle", glyphColor: "#86efac", description: "Bundled plugins, permission settings, FPS tweaks & applets", category: "Plugins" },
  { id: "tools", name: "Utilities", url: "/tools", icon: "", glyph: "wrench", glyphColor: "#38bdf8", description: "Calculator, Pomodoro, notes, monitor & converter", category: "Accessories" },
  { id: "obsidian-vault", name: "Obsidian Vault", url: "/obsidian", icon: "", glyph: "note", glyphColor: "#b79cff", description: "Edit Markdown in a folder you explicitly select; local-only vault access", category: "Accessories" },
  { id: "notes", name: "Notes", url: "/notes", icon: "", glyph: "note", glyphColor: "#9dd7c8", description: "Create, search, tag, and automatically save local notes", category: "Accessories" },
  { id: "tasks", name: "Tasks", url: "/tasks", icon: "", glyph: "check", glyphColor: "#a8c9ae", description: "Priorities, completion, due dates, and local autosave", category: "Accessories" },
  { id: "clock-focus", name: "Clock & Focus", url: "/clock", icon: "", glyph: "clock", glyphColor: "#8bbeca", description: "Local clock, focus timer, and stopwatch", category: "Accessories" },
  { id: "calculator", name: "Calculator", url: "/calculator", icon: "", glyph: "calculator", glyphColor: "#91b7de", description: "Safe arithmetic parser and length, mass, temperature, volume conversion", category: "Accessories" },
  { id: "json-studio", name: "JSON Studio", url: "/json", icon: "", glyph: "code", glyphColor: "#deb782", description: "Format, minify, and validate JSON with local autosave", category: "Accessories" },
  { id: "markdown", name: "Markdown Editor", url: "/markdown", icon: "", glyph: "edit", glyphColor: "#b6a9dc", description: "Write Markdown with an escaped, safe preview and autosave", category: "Accessories" },
  { id: "text-diff", name: "Text Diff Lab", url: "/diff", icon: "", glyph: "code", glyphColor: "#8dd2c0", description: "Compare text locally in a worker with a Rust/WASM engine when built", category: "Accessories" },
  { id: "settings", name: "Settings", url: "/settings", icon: "/assets/icons/settings.png", glyph: "settings", glyphColor: "#94a3b8", description: "OS style, macOS mode, boot, dock, themes & backups", category: "Preferences" },
  { id: "network", name: "Network & Security", url: "/network", icon: "", glyph: "shield", glyphColor: "#4ade80", description: "DNS, URL inspection & local .pcap analyzer", category: "Security Tools", defaultOnDesktop: true },
  { id: "planner", name: "Calendar & Tasks", url: "/planner", icon: "", glyph: "clock", glyphColor: "#7dd3fc", description: "Plan tasks and jot notes in the sandboxed filesystem", category: "Accessories", defaultOnDesktop: true },
  { id: "devtools", name: "Developer Tools", url: "/dev", icon: "", glyph: "code", glyphColor: "#facc15", description: "JSON formatter, diff viewer & storage info", category: "Accessories", defaultOnDesktop: true },
  { id: "github-discovery", name: "Open Source Projects", url: "/apps#open-source-projects", icon: "", glyph: "code", glyphColor: "#b59aff", description: "Explore public source repositories inside the App Store", category: "Discover" },
  { id: "browser-dev-toolkit", name: "Browser Dev Toolkit", url: "/devtools", icon: "", glyph: "wrench", glyphColor: "#60d9ba", description: "CIDR, text hashes, Base64 & header parser", category: "Accessories" },
  { id: "plugincatalog", name: "Plugin Catalog", url: "/plugins/catalog", icon: "", glyph: "puzzle", glyphColor: "#c084fc", description: "Permission-gated local plugin catalog with sandboxed previews", category: "Preferences", defaultOnDesktop: true },
  { id: "paint", name: "Paint", url: "/paint", icon: "", glyph: "palette", glyphColor: "#f472b6", description: "Native canvas painting app — export PNGs", category: "Accessories" },
  { id: "editor", name: "Text Editor", url: "/editor", icon: "", glyph: "edit", glyphColor: "#7dd3fc", description: "Edit sandboxed virtual files (syncs with Terminal & Files)", category: "Accessories" },
  { id: "media", name: "Media Player", url: "/media", icon: "", glyph: "film", glyphColor: "#fb923c", description: "Play local & URL video/audio (IndexedDB)", category: "Media" },
  { id: "gallery", name: "Gallery", url: "/gallery", icon: "", glyph: "image", glyphColor: "#a78bfa", description: "Upload & browse on-device images", category: "Accessories" },
  { id: "geforce", name: "GeForce NOW", url: "/launch?resource=https%3A%2F%2Fplay.geforcenow.com%2Fmall%2F&name=GeForce%20NOW", icon: "/assets/icons/geforce.png", glyph: "zap", glyphColor: "#84cc16", description: "Cloud gaming portal", category: "Games" },
  { id: "links", name: "Links", url: "/links", icon: "/assets/icons/link.png", glyph: "link", glyphColor: "#2dd4bf", description: "Community directory", category: "Internet" },
  { id: "lethe", name: "Connection Check", url: "/lethe", icon: "", glyph: "shield", glyphColor: "#34d399", description: "Test DB, Pyrite, radio & clean legacy workers", category: "System" },
  { id: "contrast", name: "Contrast Lab", url: "/contrast", icon: "", glyph: "palette", glyphColor: "#facc15", description: "WCAG contrast & palette checker", category: "Accessories" },
  { id: "changes", name: "What's New", url: "/changes", icon: "", glyph: "sparkles", glyphColor: "#e879f9", description: "Galaxy × Lumen v11 Fusion showcase", category: "System" },
  { id: "updates", name: "Changelog", url: "/changelog", icon: "", glyph: "clock", glyphColor: "#93c5fd", description: "Version history archive", category: "System" },
];

const MINT_CATEGORIES: Array<{ id: "All" | "Favorites" | AppCategory; label: string; icon: IconName }> = [
  { id: "All", label: "All Apps", icon: "grid" },
  { id: "Favorites", label: "Favorites", icon: "star" },
  { id: "Internet", label: "Internet", icon: "globe" },
  { id: "Media", label: "Sound & Video", icon: "music" },
  { id: "Games", label: "Games", icon: "game" },
  { id: "Plugins", label: "Plugins", icon: "puzzle" },
  { id: "Discover", label: "Discover", icon: "code" },
  { id: "Security Tools", label: "Security Tools", icon: "shield" },
  { id: "Accessories", label: "Accessories", icon: "wrench" },
  { id: "System", label: "Administration", icon: "terminal" },
  { id: "Preferences", label: "Preferences", icon: "palette" },
  { id: "Custom", label: "Custom", icon: "plus" },
];

const VALID_CATS = new Set<AppCategory>(["Internet", "Media", "Games", "System", "Accessories", "Preferences", "Plugins", "Discover", "Security Tools", "Custom"]);

const AMBIENT_TRACKS = [
  { name: "Sakura Drift", artist: "Lumify · Ambient", src: "/audio/drift.mp3", art: "/wallpapers/sakura-observatory-thumb.webp" },
  { name: "Rain Room", artist: "Lumify · Lo-Fi", src: "/audio/rain-room.mp3", art: "/wallpapers/neon-rain-thumb.webp" },
  { name: "Slow Orbit", artist: "Lumify · Space", src: "/audio/orbit.mp3", art: "/wallpapers/midnight-thumb.webp" },
];

const appById = (apps: AppItem[], id: string) => apps.find((a) => a.id === id);

function AppGlyph({ app, size = 22, squircle = false }: { app: Pick<AppItem, "glyph" | "glyphColor">; size?: number; squircle?: boolean }) {
  const color = app.glyphColor || "#86efac";
  const box = squircle ? size : size + 8;
  return (
    <span
      className={squircle ? "mac-icon-tile app-icon-unified" : "vector-app-badge app-icon-unified"}
      style={{
        width: box,
        height: box,
        background: squircle
          ? `linear-gradient(145deg, color-mix(in srgb, ${color} 26%, #263247), #101724)`
          : `color-mix(in srgb, ${color} 14%, rgba(15,23,42,0.88))`,
        borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
        color,
      }}
      aria-hidden="true"
    >
      <Icon name={app.glyph} size={Math.round(box * (squircle ? 0.48 : 0.52))} />
    </span>
  );
}

function FpsApplet() {
  const [fps, setFps] = useState(60);
  useEffect(() => {
    let raf = 0, frames = 0, last = performance.now();
    const loop = (now: number) => {
      frames++;
      if (now - last >= 1000) { setFps(Math.round((frames * 1000) / (now - last))); frames = 0; last = now; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span className="panel-chip" title="Live frame rate">{fps} FPS</span>;
}

function RamApplet() {
  const [mb, setMb] = useState<number | null>(null);
  useEffect(() => {
    let id = 0;
    const sync = () => {
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      setMb(mem ? Math.round(mem.usedJSHeapSize / 1048576) : null);
    };
    const t = setTimeout(sync, 0);
    id = window.setInterval(sync, 2000);
    return () => { clearTimeout(t); clearInterval(id); };
  }, []);
  return <span className="panel-chip" title="JS heap in use">{mb === null ? "RAM —" : `${mb} MB`}</span>;
}

function ScreenshotApplet({ notify }: { notify: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const shoot = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) { notify("Screen capture not supported in this browser."); return; }
      setBusy(true);
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise((r) => setTimeout(r, 250));
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      stream.getTracks().forEach((t) => t.stop());
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `omen-screenshot-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
      a.click();
      notify("Screenshot captured & downloaded!");
    } catch { notify("Screen capture was cancelled."); }
    finally { setBusy(false); }
  };
  return (
    <button type="button" className={`panel-btn ${busy ? "is-active" : ""}`} title="Capture screen to PNG" aria-label="Screenshot" onClick={shoot}>
      <Icon name="image" size={14} />
    </button>
  );
}

function NetApplet() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    const t = setTimeout(sync, 0);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { clearTimeout(t); window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  return <span className="panel-chip" title={online ? "Connected" : "Offline"} style={{ color: online ? "var(--accent)" : "#f87171" }}>{online ? "● Net" : "○ Off"}</span>;
}

function BatteryApplet() {
  const [info, setInfo] = useState<string>("⚡ AC");
  useEffect(() => {
    let disposed = false;
    const nav = navigator as Navigator & { getBattery?: () => Promise<EventTarget & { level: number; charging: boolean }> };
    let bat: (EventTarget & { level: number; charging: boolean }) | undefined;
    const sync = () => { if (bat && !disposed) setInfo(`${bat.charging ? "⚡" : ""}${Math.round(bat.level * 100)}%`); };
    nav.getBattery?.().then((b) => {
      if (disposed) return;
      bat = b; sync();
      b.addEventListener("levelchange", sync);
      b.addEventListener("chargingchange", sync);
    }).catch(() => {});
    return () => { disposed = true; bat?.removeEventListener("levelchange", sync); bat?.removeEventListener("chargingchange", sync); };
  }, []);
  return <span className="panel-chip" title="Battery status">{info}</span>;
}

function WeatherMiniDesklet({ city, unit, onOpen }: { city: string; unit: "F" | "C"; onOpen: () => void }) {
  const [wx, setWx] = useState<{ city: string; tempC: number; label: string; icon: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/weather?city=${encodeURIComponent(city || "New York")}`)
      .then((r) => r.json())
      .then((d) => { if (!cancelled && d.current) setWx({ city: d.city, tempC: d.current.tempC, label: d.current.label, icon: d.current.icon }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [city]);
  const temp = wx ? (unit === "C" ? `${Math.round(wx.tempC)}°C` : `${Math.round((wx.tempC * 9) / 5 + 32)}°F`) : "--°";
  return (
    <button type="button" className="widget-body wx-desklet-btn" onClick={onOpen}>
      <span style={{ fontSize: 30 }}>{wx?.icon || "🌤️"}</span>
      <div style={{ textAlign: "left" }}>
        <strong style={{ display: "block", fontSize: 22, lineHeight: 1.1 }}>{temp}</strong>
        <small>{wx ? `${wx.city} · ${wx.label}` : `Loading ${city}…`}</small>
      </div>
    </button>
  );
}

function AppFrame({ win, active, dragging, onFocusWindow, onRetry }: { win: WindowState; active: boolean; dragging: boolean; onFocusWindow: () => void; onRetry: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const isLocal = win.url.startsWith("/") && !win.url.startsWith("//");
  useEffect(() => { const timer = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(timer); }, []);
  return (
    <div className="window-content">
      <iframe
        src={win.url}
        title={win.title}
        loading="eager"
        allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write; encrypted-media"
        sandbox={isLocal ? undefined : "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-pointer-lock allow-presentation"}
        onLoad={() => setLoaded(true)}
      />
      {!loaded && (
        <div className="frame-loading">
          <AppGlyph app={win} size={20} />
          <span>{slow ? `${win.title} is taking longer than expected.` : `Loading ${win.title}…`}</span>
          {slow ? (
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={onRetry}>Retry</button>
              <a className="btn primary" href={win.directUrl} target="_blank" rel="noopener noreferrer">Open in tab</a>
            </div>
          ) : <span className="loading-line" />}
        </div>
      )}
      {(!active || dragging) && <button className="window-focus-shield" aria-label={`Focus ${win.title}`} onPointerDown={onFocusWindow} tabIndex={-1} />}
    </div>
  );
}

function evalMiniMath(raw: string): string {
  return evaluateExpressionText(raw);
}

export function Desktop() {
  const router = useRouter();
  const { state, hydrated, syncStatus, update, toggleColorScheme, addCustomApp, removeCustomApp, uninstallStoreApp, renameApp, setWindowActivity, notify, logLaunch } = useGalaxy();
  const safeMode = useSyncExternalStore(subscribeStartupMode, isSafeMode, getStartupModeServerSnapshot);

  useEffect(() => {
    if (safeMode) document.documentElement.dataset.safeMode = "on";
    else delete document.documentElement.dataset.safeMode;
    return () => { delete document.documentElement.dataset.safeMode; };
  }, [safeMode]);

  const layout = state.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
  const plugins = layout.plugins || DEFAULT_PLUGINS;
  const profile = state.luxProfile || DEFAULT_LUX_PROFILE;
  const overrides = useMemo(() => state.customAppNames || {}, [state.customAppNames]);

  const desktopStyle: DesktopStyle = plugins.desktopStyle || "mint";
  const isMac = desktopStyle === "macos";
  const isLumen = desktopStyle === "lumen";

  const hasApplet = useCallback((id: AppletId) => !safeMode && plugins.enabledApplets.includes(id), [plugins.enabledApplets, safeMode]);
  const hasExt = useCallback((id: ExtensionId) => !safeMode && plugins.enabledExtensions.includes(id), [plugins.enabledExtensions, safeMode]);

  const panelPos = isMac ? "bottom" : (plugins.panelPosition || "bottom");
  const panelH = plugins.panelHeight || 44;
  const dockSize = plugins.dockSize || 48;
  const showTopBar = isMac || hasExt("ext-top-bar");
  const autoHide = hasExt("ext-auto-hide");
  const topInset = isMac ? 30 : (showTopBar ? 34 : 0) + (panelPos === "top" && !autoHide ? panelH + 2 : 0);
  const bottomInset = isMac || isLumen
    ? (autoHide ? 0 : dockSize + 28)
    : panelPos === "bottom" && !autoHide ? panelH + (state.appearance.dock === "floating" ? 16 : 2) : 0;

  const [windows, setWindows] = useState<WindowState[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState(1);
  const [clock, setClock] = useState({ time: "", date: "", lumenDate: "", dayName: "Friday", shortTime: "" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [launchpadOpen, setLaunchpadOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState("");
  const [missionOpen, setMissionOpen] = useState(false);
  const [macMenu, setMacMenu] = useState<string | null>(null);
  const [menuCategory, setMenuCategory] = useState<"All" | "Favorites" | AppCategory>("All");
  const [menuSearch, setMenuSearch] = useState("");
  const [menuHover, setMenuHover] = useState<AppItem | null>(null);
  const [menuCursor, setMenuCursor] = useState(0);
  const [appDrawerCategory, setAppDrawerCategory] = useState<"All" | "Favorites" | "Recent" | "Hidden" | AppCategory>("All");
  const [appDrawerView, setAppDrawerView] = useState<"grid" | "list">("grid");
  const [recentAppIds, setRecentAppIds] = useState<string[]>([]);
  const [quickOpen, setQuickOpen] = useState(false);
  const [panelRevealed, setPanelRevealed] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [locked, setLocked] = useState(false);
  const [context, setContext] = useState<{ x: number; y: number; appId?: string; isMenuBtn?: boolean } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", url: "", icon: "" });
  const [error, setError] = useState("");
  const [renamingApp, setRenamingApp] = useState<{ id: string; name: string; description: string; original: string } | null>(null);
  const [renamingMenu, setRenamingMenu] = useState<{ label: string; badge: string; osName: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [snap, setSnap] = useState<"left" | "right" | "top" | null>(null);
  const [dragIconPos, setDragIconPos] = useState<{ id: string; x: number; y: number } | null>(null);
  const [vfsCount, setVfsCount] = useState(0);
  const [miniSec, setMiniSec] = useState(25 * 60);
  const [miniRun, setMiniRun] = useState(false);
  const [deskSearch, setDeskSearch] = useState("");
  const [calcExpr, setCalcExpr] = useState("");
  const [calcOut, setCalcOut] = useState("");
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [dockHoverIdx, setDockHoverIdx] = useState<number | null>(null);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioIdx, setAudioIdx] = useState(0);
  const [lastGameTitle, setLastGameTitle] = useState("No Recent Game");

  const audioRef = useRef<HTMLAudioElement>(null);
  const winGesture = useRef<WindowGesture | null>(null);
  const iconGesture = useRef<IconGesture | null>(null);
  const widgetGesture = useRef<WidgetGesture | null>(null);
  const windowsRef = useRef<WindowState[]>([]);
  const insetsRef = useRef({ top: topInset, bottom: bottomInset });
  const zIndex = useRef(25);
  const booted = useRef(false);

  useEffect(() => { insetsRef.current = { top: topInset, bottom: bottomInset }; }, [topInset, bottomInset]);
  useEffect(() => { windowsRef.current = windows; }, [windows]);

  // Idle auto-lock (from Lumen-OS)
  const idleLockOn = hasExt("ext-idle-lock");
  useEffect(() => {
    if (!idleLockOn || locked) return;
    const ms = Math.max(1, plugins.idleLockMinutes || 3) * 60_000;
    let timer = setTimeout(() => setLocked(true), ms);
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => setLocked(true), ms); };
    window.addEventListener("pointermove", reset, { passive: true });
    window.addEventListener("keydown", reset, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("pointermove", reset); window.removeEventListener("keydown", reset); };
  }, [idleLockOn, locked, plugins.idleLockMinutes]);

  // Functional visual extensions: Night Light, High Contrast, Glass Sheen, Reduce Motion
  useEffect(() => {
    const root = document.documentElement;
    const exts = safeMode ? [] : plugins.enabledExtensions;
    root.dataset.nightLight = exts.includes("ext-night-light") ? "1" : "0";
    root.dataset.contrast = exts.includes("ext-high-contrast") ? "more" : "";
    root.dataset.sheen = exts.includes("ext-glass-sheen") ? "1" : "0";
    if (exts.includes("ext-reduce-motion") && state.appearance.animations) {
      update((s) => ({ ...s, appearance: { ...s.appearance, animations: false } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plugins.enabledExtensions, safeMode]);

  // Resolve last played game title for Lumen Right Sidebar
  const lastGameId = state.recentGames?.[0] || "";
  const showSidebar = hasExt("ext-lumen-sidebar");
  useEffect(() => {
    if (!showSidebar || !lastGameId) return;
    let cancelled = false;
    fetch("/books/gmes.json")
      .then((r) => r.json())
      .then((list: Array<{ file_name: string; title: string }>) => {
        if (cancelled) return;
        const hit = list.find((g) => g.file_name === lastGameId);
        if (hit) setLastGameTitle(hit.title);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [lastGameId, showSidebar]);

  useEffect(() => {
    const visible = windows.filter((w) => !w.minimized && w.workspace === workspace);
    setWindowActivity({ hasOpen: visible.length > 0, hasMaximized: visible.some((w) => w.maximized) });
  }, [setWindowActivity, windows, workspace]);

  const updateLayout = useCallback(
    (patch: Partial<DesktopLayoutPreferences> | ((cur: DesktopLayoutPreferences) => DesktopLayoutPreferences)) => {
      update((s) => {
        const cur = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
        return { ...s, desktopLayout: typeof patch === "function" ? patch(cur) : { ...cur, ...patch } };
      });
    },
    [update]
  );

  const allApps = useMemo<AppItem[]>(() => {
    const builtins: AppItem[] = BUILTIN_APPS.map((a) => {
      const ov = overrides[a.id];
      return { ...a, originalName: a.name, name: ov?.name || a.name, description: ov?.description !== undefined ? ov.description : a.description };
    });
    const installedStore: AppItem[] = (state.installedStoreApps || [])
      .map((id) => STORE_APPS.find((a) => a.id === id && !a.builtin))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => {
        const ov = overrides[a.id];
        return { id: a.id, originalName: a.name, name: ov?.name || a.name, url: a.url, icon: "", glyph: a.glyph, glyphColor: a.color, description: ov?.description !== undefined ? ov.description : a.description, category: a.menuCategory, storeApp: true };
      });
    const customs: AppItem[] = (state.customApps || []).map((c) => {
      const ov = overrides[c.id];
      const cat = c.genre && VALID_CATS.has(c.genre as AppCategory) ? (c.genre as AppCategory) : "Custom";
      return { id: c.id, originalName: c.name, name: ov?.name || c.name, url: c.url, icon: c.icon || "", glyph: "globe" as IconName, glyphColor: c.color || "#67e8f9", description: ov?.description !== undefined ? ov.description : (c.description || c.url), category: cat, custom: true };
    });
    return [...builtins, ...installedStore, ...customs];
  }, [overrides, state.customApps, state.installedStoreApps]);

  const showIcons = hasExt("ext-desktop-icons");
  const desktopShortcuts = useMemo(
    () => (!showIcons ? [] : allApps.filter((a) => Boolean(layout.shortcutPositions[a.id]) && !layout.hiddenShortcuts.includes(a.id))),
    [allApps, layout.hiddenShortcuts, layout.shortcutPositions, showIcons]
  );

  const hiddenMenuAppIds = layout.hiddenMenuApps || [];
  const hiddenMenuAppSet = useMemo(() => new Set(hiddenMenuAppIds), [hiddenMenuAppIds]);
  const favoriteApps = useMemo(
    () => (layout.favoriteMenuApps.length ? layout.favoriteMenuApps : DEFAULT_MENU_FAVORITES).map((id) => appById(allApps, id)).filter((a): a is AppItem => Boolean(a && !hiddenMenuAppSet.has(a.id))),
    [allApps, layout.favoriteMenuApps, hiddenMenuAppSet]
  );

  const menuApps = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const list = allApps.filter((app) => !hiddenMenuAppSet.has(app.id));
    if (q) return list.filter((a) => `${a.name} ${a.originalName} ${a.description} ${a.category}`.toLowerCase().includes(q));
    if (menuCategory === "All") return list;
    if (menuCategory === "Favorites") return favoriteApps;
    return list.filter((a) => a.category === menuCategory);
  }, [allApps, favoriteApps, menuCategory, menuSearch, hiddenMenuAppSet]);

  const launchpadApps = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const favorites = new Set(layout.favoriteMenuApps.length ? layout.favoriteMenuApps : DEFAULT_MENU_FAVORITES);
    return allApps.filter((app) => {
      const matchesQuery = !q || `${app.name} ${app.description} ${app.category}`.toLowerCase().includes(q);
      const matchesCategory = appDrawerCategory === "All" || (appDrawerCategory === "Favorites" ? favorites.has(app.id) : appDrawerCategory === "Recent" ? recentAppIds.includes(app.id) : appDrawerCategory === "Hidden" ? hiddenMenuAppSet.has(app.id) : app.category === appDrawerCategory);
      return matchesQuery && matchesCategory;
    });
  }, [allApps, appDrawerCategory, layout.favoriteMenuApps, menuSearch, recentAppIds, hiddenMenuAppSet]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const parsed = JSON.parse(localStorage.getItem("omen_recent_apps_v1") || "[]");
        if (Array.isArray(parsed)) setRecentAppIds(parsed.filter((id): id is string => typeof id === "string").slice(0, 12));
      } catch { /* a malformed recents key does not affect app launching */ }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const showDayHud = hasExt("ext-desktop-day");
  const needsClock = isMac || showTopBar || showDayHud || hasApplet("clock") || locked || layout.widgets.some((w) => (w.kind === "clock" || w.kind === "day-cluster") && w.visible);

  useEffect(() => {
    if (!needsClock) return;
    const tick = () => {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, "0");
      const mon = now.toLocaleString("en-US", { month: "long" }).toUpperCase();
      setClock({
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: !state.appearance.clock24 }),
        shortTime: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
        date: now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }),
        lumenDate: `${day} ${mon}, ${now.getFullYear()}.`,
        dayName: DAY_NAMES[now.getDay()],
      });
    };
    const t = setTimeout(tick, 0);
    const id = setInterval(tick, 15000);
    return () => { clearTimeout(t); clearInterval(id); };
  }, [needsClock, state.appearance.clock24]);

  useEffect(() => {
    if (!layout.widgets.some((w) => w.kind === "system" && w.visible)) return;
    const t = setTimeout(() => setVfsCount(countNodes(loadVfs()).files), 0);
    const unsub = subscribeVfs((r) => setVfsCount(countNodes(r).files));
    return () => { clearTimeout(t); unsub(); };
  }, [layout.widgets]);

  useEffect(() => {
    if (!miniRun) return;
    const id = setInterval(() => {
      setMiniSec((s) => {
        if (s <= 1) { setMiniRun(false); notify("Focus timer finished!"); return 25 * 60; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [miniRun, notify]);

  const focus = useCallback((id: string) => {
    const z = ++zIndex.current;
    setWindows((all) => all.map((w) => (w.id === id ? { ...w, z, minimized: false } : w)));
    setActive(id);
  }, []);

  const closeOverlays = useCallback(() => {
    setMenuOpen(false);
    setLaunchpadOpen(false);
    setSpotlightOpen(false);
    setMissionOpen(false);
    setQuickOpen(false);
    setMacMenu(null);
    setContext(null);
  }, []);

  const open = useCallback(
    (app: AppItem, forceNew = false) => {
      closeOverlays();
      try {
        const stored = JSON.parse(localStorage.getItem("omen_recent_apps_v1") || "[]");
        const next = [app.id, ...(Array.isArray(stored) ? stored.filter((id: unknown) => id !== app.id && typeof id === "string") : [])].slice(0, 12);
        localStorage.setItem("omen_recent_apps_v1", JSON.stringify(next));
        setRecentAppIds(next);
      } catch {
        setRecentAppIds((items) => [app.id, ...items.filter((id) => id !== app.id)].slice(0, 12));
      }
      const existing = windowsRef.current.filter((w) => w.appId === app.id).sort((a, b) => b.z - a.z)[0];
      if (existing && !forceNew) {
        if (existing.workspace !== workspace) setWorkspace(existing.workspace);
        focus(existing.id);
        return;
      }
      setBouncingId(app.id);
      setTimeout(() => setBouncingId((cur) => (cur === app.id ? null : cur)), 650);

      const { top, bottom } = insetsRef.current;
      const vw = innerWidth;
      const vh = innerHeight;
      const mobile = vw < 700;
      const autoMax = hasExt("ext-auto-maximize");
      const w = autoMax ? vw : mobile ? vw - 12 : Math.min(1180, Math.round(vw * 0.78));
      const h = autoMax ? vh - top - bottom : Math.max(280, Math.min(vh - top - bottom - 14, Math.round(vh * 0.82)));
      const offset = (windowsRef.current.length % 5) * 20;
      const x = autoMax ? 0 : mobile ? 6 : Math.max(12, Math.min(vw - w - 12, Math.round((vw - w) / 2) + offset));
      const y = autoMax ? top : Math.max(top + 8, Math.min(vh - h - bottom - 8, Math.round((vh - h - bottom + top) / 2) + offset));

      const raw = internalAppUrl(app.url, location.origin) || app.url;
      let url = raw;
      if (/^https?:\/\//.test(url)) url = `/launch?resource=${encodeURIComponent(url)}&name=${encodeURIComponent(app.name)}`;
      if (!url.startsWith("/pyrite")) url += `${url.includes("?") ? "&" : "?"}embedded=1`;

      const win: WindowState = {
        id: crypto.randomUUID(),
        appId: app.id,
        title: app.name,
        url,
        directUrl: raw,
        glyph: app.glyph,
        glyphColor: app.glyphColor,
        x, y, w, h,
        z: ++zIndex.current,
        workspace,
        minimized: false,
        maximized: autoMax,
        restore: autoMax ? { x: Math.max(20, Math.round(vw * 0.1)), y: top + 20, w: Math.round(vw * 0.8), h: Math.round((vh - top - bottom) * 0.82) } : undefined,
        reload: 0,
      };
      windowsRef.current = [...windowsRef.current, win];
      setWindows((all) => [...all, win]);
      setActive(win.id);
      logLaunch(app.name, raw, "direct");
    },
    [closeOverlays, focus, hasExt, logLaunch, workspace]
  );

  const openById = useCallback((id: string) => { const a = appById(allApps, id); if (a) open(a); }, [allApps, open]);

  useEffect(() => {
    if (!hydrated || booted.current) return;
    const t = setTimeout(() => {
      if (booted.current) return;
      booted.current = true;
      if (state.appearance.openBrowserOnBoot) openById("browser");
    }, 150);
    return () => clearTimeout(t);
  }, [hydrated, openById, state.appearance.openBrowserOnBoot]);

  const togglePrimaryMenu = useCallback(() => {
    if (state.appearance.menuStyle === "launchpad") {
      setLaunchpadOpen((v) => !v);
      setMenuOpen(false);
    } else {
      setMenuOpen((v) => !v);
      setLaunchpadOpen(false);
    }
    setQuickOpen(false);
    setMacMenu(null);
  }, [state.appearance.menuStyle]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
        setSpotlightQuery("");
        setMenuOpen(false);
        setMacMenu(null);
      } else if (e.altKey && e.key === " ") {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
        setSpotlightQuery("");
      } else if (e.altKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        togglePrimaryMenu();
      } else if (e.altKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setMissionOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "t") {
        e.preventDefault(); openById("terminal");
      } else if (e.altKey && e.key.toLowerCase() === "w") {
        e.preventDefault(); openById("wallpapers");
      } else if (e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault(); openById("plugins");
      } else if (e.key === "Escape" && !locked) {
        closeOverlays();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeOverlays, locked, openById, togglePrimaryMenu]);

  const closeWindow = (id: string) => {
    const next = windows.filter((w) => w.id !== id);
    setWindows(next);
    windowsRef.current = next;
    if (active === id) setActive([...next].filter((w) => !w.minimized && w.workspace === workspace).sort((a, b) => b.z - a.z)[0]?.id || null);
  };

  const minimizeWindow = (id: string) => {
    setWindows((all) => all.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    if (active === id) setActive([...windows].filter((w) => w.id !== id && !w.minimized && w.workspace === workspace).sort((a, b) => b.z - a.z)[0]?.id || null);
  };

  const maximizeWindow = (id: string) => {
    const { top, bottom } = insetsRef.current;
    setWindows((all) =>
      all.map((w) =>
        w.id !== id
          ? w
          : w.maximized && w.restore
            ? { ...w, ...w.restore, maximized: false, restore: undefined }
            : { ...w, restore: { x: w.x, y: w.y, w: w.w, h: w.h }, x: 0, y: top, w: innerWidth, h: innerHeight - top - bottom, maximized: true }
      )
    );
    focus(id);
  };

  const beginWin = (event: React.PointerEvent, win: WindowState, type: "move" | "resize", dir = "") => {
    if ((event.target as HTMLElement).closest("button,a") && type === "move") return;
    event.preventDefault();
    event.stopPropagation();
    focus(win.id);
    const el = (event.currentTarget as HTMLElement).closest(".os-window") as HTMLElement | null;
    event.currentTarget.setPointerCapture(event.pointerId);
    let bounds = { x: win.x, y: win.y, w: win.w, h: win.h };
    if (win.maximized && type === "move") {
      bounds = win.restore || { x: 100, y: 40, w: 940, h: 620 };
      bounds = { ...bounds, x: Math.max(0, event.clientX - bounds.w / 2), y: insetsRef.current.top };
      setWindows((all) => all.map((w) => (w.id === win.id ? { ...w, ...bounds, maximized: false } : w)));
    }
    winGesture.current = { id: win.id, el, type, dir, startX: event.clientX, startY: event.clientY, bounds, last: bounds };
    setDragging(true);
  };

  const beginIconDrag = (event: React.PointerEvent, app: AppItem, pos: { x: number; y: number }) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest(".remove-badge")) return;
    event.stopPropagation();
    iconGesture.current = { appId: app.id, startX: event.clientX, startY: event.clientY, origX: pos.x, origY: pos.y, moved: false };
  };

  const beginWidgetDrag = (event: React.PointerEvent, widget: DesktopWidget) => {
    if ((event.target as HTMLElement).closest("button,textarea,input")) return;
    event.preventDefault();
    event.stopPropagation();
    widgetGesture.current = { widgetId: widget.id, el: event.currentTarget as HTMLElement, startX: event.clientX, startY: event.clientY, origX: widget.x, origY: widget.y, lastX: widget.x, lastY: widget.y };
  };

  const snapEnabled = hasExt("ext-window-snap");
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const { top, bottom } = insetsRef.current;
      const g = winGesture.current;
      if (g) {
        const dx = event.clientX - g.startX;
        const dy = event.clientY - g.startY;
        let { x, y, w, h } = g.bounds;
        if (g.type === "move") {
          x = Math.max(-w + 100, Math.min(innerWidth - 90, x + dx));
          y = Math.max(top, Math.min(innerHeight - bottom - 32, y + dy));
          if (g.el) g.el.style.transform = `translate3d(${x - g.bounds.x}px, ${y - g.bounds.y}px, 0)`;
          if (snapEnabled) {
            const nextSnap = event.clientY <= top + 8 ? "top" : event.clientX < 14 ? "left" : event.clientX > innerWidth - 14 ? "right" : null;
            setSnap((prev) => (prev === nextSnap ? prev : nextSnap));
          }
        } else {
          const minW = Math.min(320, innerWidth - 12);
          const minH = 210;
          if (g.dir.includes("e")) w = Math.max(minW, Math.min(innerWidth - x, g.bounds.w + dx));
          if (g.dir.includes("s")) h = Math.max(minH, Math.min(innerHeight - y - bottom, g.bounds.h + dy));
          if (g.dir.includes("w")) { x = Math.max(0, Math.min(g.bounds.x + dx, g.bounds.x + g.bounds.w - minW)); w = g.bounds.w + g.bounds.x - x; }
          if (g.dir.includes("n")) { y = Math.max(top, Math.min(g.bounds.y + dy, g.bounds.y + g.bounds.h - minH)); h = g.bounds.h + g.bounds.y - y; }
          if (g.el) { g.el.style.left = `${x}px`; g.el.style.top = `${y}px`; g.el.style.width = `${w}px`; g.el.style.height = `${h}px`; }
        }
        g.last = { x, y, w, h };
        return;
      }
      const ig = iconGesture.current;
      if (ig) {
        const dx = event.clientX - ig.startX;
        const dy = event.clientY - ig.startY;
        if (ig.moved || Math.hypot(dx, dy) > 6) {
          ig.moved = true;
          setDragIconPos({ id: ig.appId, x: Math.max(8, Math.min(innerWidth - 88, ig.origX + dx)), y: Math.max(top + 8, Math.min(innerHeight - bottom - 88, ig.origY + dy)) });
        }
        return;
      }
      const wg = widgetGesture.current;
      if (wg) {
        const x = Math.max(8, Math.min(innerWidth - 220, wg.origX + (event.clientX - wg.startX)));
        const y = Math.max(top + 8, Math.min(innerHeight - bottom - 110, wg.origY + (event.clientY - wg.startY)));
        wg.lastX = x; wg.lastY = y;
        if (wg.el) wg.el.style.transform = `translate3d(${x - wg.origX}px, ${y - wg.origY}px, 0)`;
      }
    };
    const finish = (event: PointerEvent) => {
      const { top, bottom } = insetsRef.current;
      const g = winGesture.current;
      if (g) {
        if (g.el) g.el.style.transform = "";
        const side = snapEnabled ? (event.clientY <= top + 8 ? "top" : event.clientX < 14 ? "left" : event.clientX > innerWidth - 14 ? "right" : null) : null;
        if (g.type === "move" && side) {
          setWindows((all) => all.map((win) => (win.id !== g.id ? win : { ...win, restore: g.bounds, x: side === "right" ? Math.floor(innerWidth / 2) : 0, y: top, w: side === "top" ? innerWidth : Math.floor(innerWidth / 2), h: innerHeight - top - bottom, maximized: side === "top" })));
        } else {
          const fb = g.last;
          setWindows((all) => all.map((win) => (win.id === g.id ? { ...win, ...fb } : win)));
        }
        winGesture.current = null; setDragging(false); setSnap(null);
      }
      const ig = iconGesture.current;
      if (ig) {
        if (ig.moved) {
          const sx = Math.round(Math.max(8, Math.min(innerWidth - 88, ig.origX + (event.clientX - ig.startX))) / 16) * 16;
          const sy = Math.round(Math.max(top + 8, Math.min(innerHeight - bottom - 88, ig.origY + (event.clientY - ig.startY))) / 16) * 16;
          updateLayout((cur) => ({ ...cur, shortcutPositions: { ...cur.shortcutPositions, [ig.appId]: { x: sx, y: sy } } }));
        }
        iconGesture.current = null; setDragIconPos(null);
      }
      const wg = widgetGesture.current;
      if (wg) {
        if (wg.el) wg.el.style.transform = "";
        updateLayout((cur) => ({ ...cur, widgets: cur.widgets.map((w) => (w.id === wg.widgetId ? { ...w, x: Math.round(wg.lastX / 8) * 8, y: Math.round(wg.lastY / 8) * 8 } : w)) }));
        widgetGesture.current = null;
      }
    };
    const onResize = () => {
      const { top, bottom } = insetsRef.current;
      setWindows((all) => all.map((w) => ({ ...w, w: Math.min(w.w, innerWidth), h: Math.min(w.h, Math.max(210, innerHeight - top - bottom)), x: Math.max(0, Math.min(w.x, Math.max(0, innerWidth - Math.min(w.w, innerWidth)))), y: Math.max(top, Math.min(w.y, Math.max(top, innerHeight - bottom - 40))) })));
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("resize", onResize, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", finish); window.removeEventListener("pointercancel", finish); window.removeEventListener("resize", onResize); };
  }, [snapEnabled, updateLayout]);

  const switchStyle = (next: DesktopStyle) => {
    update((s) => {
      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curP = curL.plugins || DEFAULT_PLUGINS;
      const ext = new Set(curP.enabledExtensions);
      if (next === "macos") { ext.add("ext-dock-magnify"); ext.add("ext-center-titles"); ext.delete("ext-lumen-sidebar"); ext.delete("ext-desktop-day"); }
      else if (next === "lumen") { ext.add("ext-lumen-sidebar"); ext.add("ext-desktop-day"); ext.add("ext-dock-magnify"); }
      else { ext.delete("ext-lumen-sidebar"); ext.delete("ext-desktop-day"); }
      return {
        ...s,
        appearance: { ...s.appearance, accent: next === "macos" ? "#60a5fa" : next === "lumen" ? "#818cf8" : "#86efac", dock: next === "mint" ? "classic" : "floating" },
        desktopLayout: { ...curL, plugins: { ...curP, desktopStyle: next, windowStyle: next === "macos" ? "macos" : next === "lumen" ? "minimal" : "mint", enabledExtensions: [...ext] } },
      };
    });
    notify(`Switched to ${next === "macos" ? "macOS Sequoia" : next === "lumen" ? "Lumen-OS" : "Linux Mint"} style`);
  };

  const toggleAmbient = () => {
    const a = audioRef.current; if (!a) return;
    if (a.paused) void a.play().then(() => setAudioPlaying(true)).catch(() => {});
    else { a.pause(); setAudioPlaying(false); }
  };

  const cycleAmbient = () => {
    const next = (audioIdx + 1) % AMBIENT_TRACKS.length;
    setAudioIdx(next);
    if (audioRef.current) {
      audioRef.current.src = AMBIENT_TRACKS[next].src;
      if (audioPlaying) void audioRef.current.play().catch(() => {});
    }
  };

  const toggleFavoriteMenu = (id: string) => updateLayout((cur) => ({ ...cur, favoriteMenuApps: cur.favoriteMenuApps.includes(id) ? cur.favoriteMenuApps.filter((x) => x !== id) : [...cur.favoriteMenuApps, id] }));
  const toggleQuickMenuVisibility = (id: string) => {
    const hiding = !hiddenMenuAppSet.has(id);
    updateLayout((cur) => ({ ...cur, hiddenMenuApps: (cur.hiddenMenuApps || []).includes(id) ? cur.hiddenMenuApps.filter((x) => x !== id) : [...(cur.hiddenMenuApps || []), id] }));
    notify(hiding ? "Hidden from quick menu · still available in All Apps" : "Restored to quick menu");
  };
  const toggleWidget = (kind: DeskletKind) => updateLayout((cur) => ({ ...cur, widgets: cur.widgets.map((w) => (w.kind === kind ? { ...w, visible: !w.visible, x: Math.min(w.x, Math.max(40, innerWidth - 280)) } : w)) }));
  const toggleTurbo = () => {
    const next = !plugins.turboMode;
    update((s) => ({ ...s, appearance: { ...s.appearance, animations: !next }, desktopLayout: { ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT), plugins: { ...plugins, turboMode: next, disableBlur: next, disableShadows: next, opaqueSurfaces: next } } }));
    notify(next ? "Turbo Fast Mode ON" : "Turbo Fast Mode OFF");
  };
  const clearPanelToMenuOnly = () => { updateLayout((cur) => ({ ...cur, plugins: { ...(cur.plugins || DEFAULT_PLUGINS), enabledApplets: [] } })); notify("Taskbar set to Menu button only"); };
  const fullscreen = () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };

  const contextAt = (event: React.MouseEvent, appId?: string, isMenuBtn = false) => {
    event.preventDefault(); event.stopPropagation();
    setContext({ x: Math.min(event.clientX, innerWidth - 235), y: Math.max(12, Math.min(event.clientY, innerHeight - 330)), appId, isMenuBtn });
  };

  const submitCustomApp = (event: React.FormEvent) => {
    event.preventDefault();
    const url = safeResource(draft.url);
    if (!url || !draft.name.trim()) { setError("Enter a name and valid http/https URL."); return; }
    addCustomApp({ name: draft.name.trim(), url, icon: safeResource(draft.icon) || undefined, genre: "Custom" });
    setAddOpen(false); setDraft({ name: "", url: "", icon: "" }); setError("");
    notify("Custom app added to Menu!");
  };

  const contextTarget = context?.appId ? appById(allApps, context.appId) || null : null;
  const isLight = state.appearance.colorScheme === "light";
  const visibleWindows = windows.filter((w) => w.workspace === workspace);
  const activeWin = windows.find((w) => w.id === active && !w.minimized);
  const activeTitle = activeWin ? (appById(allApps, activeWin.appId)?.name || activeWin.title) : "Finder";
  const pinnedDockApps = layout.dockOrder.map((id) => appById(allApps, id)).filter((a): a is AppItem => Boolean(a));
  const extraOpenDockApps = windows.map((w) => appById(allApps, w.appId)).filter((a): a is AppItem => Boolean(a && !pinnedDockApps.some((p) => p.id === a.id)));
  const uniqueExtraDock = [...new Map(extraOpenDockApps.map((a) => [a.id, a])).values()];
  const fullDock = [...pinnedDockApps, ...uniqueExtraDock];
  const hasAnyApplets = !safeMode && plugins.enabledApplets.length > 0;
  const menuLabel = plugins.menuLabel ?? "Menu";
  const menuBadge = (plugins.menuBadge || "").trim() || "✦";
  const osName = (plugins.osName || "").trim() || "Galaxy × Lumen";
  const magnifyOn = plugins.dockMagnify && hasExt("ext-dock-magnify") && !plugins.turboMode;

  const dockScale = (idx: number) => {
    if (!magnifyOn || dockHoverIdx === null) return 1;
    const d = Math.abs(idx - dockHoverIdx);
    if (d === 0) return 1.42;
    if (d === 1) return 1.22;
    if (d === 2) return 1.09;
    return 1;
  };

  // Spotlight search results
  const spotlightMath = useMemo(() => evalMiniMath(spotlightQuery), [spotlightQuery]);
  const spotlightApps = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    return (q ? allApps.filter((a) => `${a.name} ${a.originalName} ${a.description} ${a.category}`.toLowerCase().includes(q)) : allApps.slice(0, 8)).slice(0, 8);
  }, [allApps, spotlightQuery]);

  const spotlightActions = useMemo(() => {
    const list = [
      { id: "act-mac", label: "Switch to macOS Sequoia Style", icon: "apple" as IconName, run: () => switchStyle("macos") },
      { id: "act-lumen", label: "Switch to Lumen-OS Fusion Style", icon: "sparkles" as IconName, run: () => switchStyle("lumen") },
      { id: "act-mint", label: "Switch to Linux Mint Style", icon: "menu" as IconName, run: () => switchStyle("mint") },
      { id: "act-theme", label: `Switch to ${isLight ? "Dark" : "Light"} Mode`, icon: (isLight ? "moon" : "sun") as IconName, run: toggleColorScheme },
      { id: "act-turbo", label: plugins.turboMode ? "Disable Turbo Fast Mode" : "Enable Turbo Fast Mode", icon: "zap" as IconName, run: toggleTurbo },
      { id: "act-lock", label: "Lock Screen", icon: "lock" as IconName, run: () => setLocked(true) },
      { id: "act-mission", label: "Open Mission Control", icon: "layout" as IconName, run: () => setMissionOpen(true) },
    ];
    const q = spotlightQuery.trim().toLowerCase();
    return q ? list.filter((a) => a.label.toLowerCase().includes(q)) : list.slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLight, plugins.turboMode, spotlightQuery]);

  return (
    <main
      className={`desktop os-shell mint-desktop style-${desktopStyle} ${dragging ? "is-dragging" : ""} ${editMode ? "is-editing" : ""} ${hasExt("ext-dim-inactive") ? "ext-dim" : ""} ${hasExt("ext-drag-opacity") ? "ext-drag-fade" : ""} ${hasExt("ext-center-titles") ? "ext-center-titles" : ""} ${hasExt("ext-compact-titlebar") ? "ext-compact-bar" : ""} ${hasExt("ext-spring-windows") ? "ext-spring" : ""}`}
      onContextMenu={(e) => { if (e.target === e.currentTarget) contextAt(e); }}
    >
      {safeMode && <div className="safe-mode-banner" role="status"><Icon name="shield" size={14} /> Safe Mode · visual effects and optional extensions are disabled <a href="/os">Restart normally</a></div>}
      <audio ref={audioRef} src={AMBIENT_TRACKS[audioIdx].src} loop preload="none" />

      {/* Omen Aurora FX spice layer */}
      {!safeMode && plugins.activeSpices?.includes("omen-aurora-glow") && !plugins.turboMode && (
        <div className="omen-aurora-fx" aria-hidden="true"><i /><i /><i /></div>
      )}

      {/* macOS Top Menu Bar */}
      {isMac && (
        <header className="mac-menubar" aria-label="macOS menu bar">
          <div className="mac-menu-left">
            <button type="button" className={`mac-menu-item logo ${macMenu === "apple" ? "open" : ""}`} onClick={() => setMacMenu(macMenu === "apple" ? null : "apple")} aria-label="System menu">
              <Icon name="apple" size={14} />
            </button>
            <span className="mac-menu-app">{activeTitle}</span>
            {(["File", "View", "Window", "Go"] as const).map((m) => (
              <button key={m} type="button" className={`mac-menu-item ${macMenu === m ? "open" : ""}`} onClick={() => setMacMenu(macMenu === m ? null : m)} onMouseEnter={() => { if (macMenu) setMacMenu(m); }}>
                {m}
              </button>
            ))}
          </div>
          <div className="mac-menu-right">
            {hasApplet("fps-meter") && <FpsApplet />}
            <button type="button" className="mac-tray-btn" title="Ciri AI" aria-label="Ciri AI" onClick={() => openById("ai")}><Icon name="sparkles" size={13} /></button>
            <button type="button" className="mac-tray-btn" title="Spotlight (Ctrl+K)" aria-label="Spotlight Search" onClick={() => { setSpotlightOpen(true); setSpotlightQuery(""); }}><Icon name="search" size={13} /></button>
            <button type="button" className={`mac-tray-btn ${quickOpen ? "open" : ""}`} title="Control Center" aria-label="Control Center" onClick={() => { setQuickOpen((v) => !v); setMacMenu(null); }}><Icon name="sliders" size={13} /></button>
            <button type="button" className="mac-tray-clock" onClick={() => setQuickOpen((v) => !v)}>{clock.date} &nbsp;{clock.time}</button>
          </div>

          {macMenu && (
            <div className="mac-dropdown surface" style={{ left: macMenu === "apple" ? 8 : macMenu === "File" ? 95 : macMenu === "View" ? 138 : macMenu === "Window" ? 186 : 252 }}>
              {macMenu === "apple" && (
                <>
                  <div className="mac-dd-head"><LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} size={26} /><span>{osName}</span></div>
                  <button type="button" onClick={() => openById("settings")}>System Settings…</button>
                  <button type="button" onClick={() => openById("apps")}>App Store…</button>
                  <button type="button" onClick={() => openById("plugins")}>Plugins &amp; Tweaks…</button>
                  <button type="button" onClick={() => openById("shop")}>Lux Cosmetic Shop…</button>
                  <hr />
                  <button type="button" onClick={() => { switchStyle("mint"); setMacMenu(null); }}>Switch to Linux Mint</button>
                  <button type="button" onClick={() => { switchStyle("lumen"); setMacMenu(null); }}>Switch to Lumen-OS</button>
                  <hr />
                  <button type="button" onClick={() => { setMacMenu(null); setLocked(true); }}>Lock Screen</button>
                  <Link href="/">Restart Boot Sequence…</Link>
                </>
              )}
              {macMenu === "File" && (
                <>
                  <button type="button" onClick={() => openById("browser")}>New Browser Window</button>
                  <button type="button" onClick={() => openById("terminal")}>New Terminal</button>
                  <button type="button" onClick={() => openById("files")}>Open File Explorer</button>
                  <hr />
                  <button type="button" onClick={() => { setMacMenu(null); setAddOpen(true); }}>Add Custom App…</button>
                </>
              )}
              {macMenu === "View" && (
                <>
                  <button type="button" onClick={() => { toggleColorScheme(); setMacMenu(null); }}>{isLight ? "Dark Mode" : "Light Mode"}</button>
                  <button type="button" onClick={() => { setLaunchpadOpen(true); setMacMenu(null); }}>Show Launchpad</button>
                  <button type="button" onClick={() => { setMissionOpen(true); setMacMenu(null); }}>Mission Control</button>
                  <button type="button" onClick={() => { fullscreen(); setMacMenu(null); }}>Toggle Fullscreen</button>
                </>
              )}
              {macMenu === "Window" && (
                <>
                  <button type="button" disabled={!activeWin} onClick={() => { if (activeWin) minimizeWindow(activeWin.id); setMacMenu(null); }}>Minimize</button>
                  <button type="button" disabled={!activeWin} onClick={() => { if (activeWin) maximizeWindow(activeWin.id); setMacMenu(null); }}>Zoom / Maximize</button>
                  <button type="button" disabled={!activeWin} onClick={() => { if (activeWin) closeWindow(activeWin.id); setMacMenu(null); }}>Close Window</button>
                  <hr />
                  <button type="button" onClick={() => { setMissionOpen(true); setMacMenu(null); }}>Show All Windows ({windows.length})</button>
                </>
              )}
              {macMenu === "Go" && (
                <>
                  <button type="button" onClick={() => openById("play")}>Lumen-Play Console</button>
                  <button type="button" onClick={() => openById("pyrite")}>Pyrite Movies</button>
                  <button type="button" onClick={() => openById("ripple")}>Ripple Audio</button>
                  <button type="button" onClick={() => openById("ai")}>Ciri &amp; AI Hub</button>
                  <button type="button" onClick={() => openById("chat")}>Lumen Chat</button>
                  <button type="button" onClick={() => openById("weather")}>Weather</button>
                  <button type="button" onClick={() => openById("wallpapers")}>Wallpapers</button>
                </>
              )}
            </div>
          )}
        </header>
      )}

      {/* Optional Mint Top Status Bar */}
      {!isMac && showTopBar && (
        <header className="mint-topbar">
          <span>{osName}</span>
          <span style={{ opacity: 0.45 }}>·</span>
          <span>{activeWin ? activeTitle : "Desktop"}</span>
          <span style={{ marginLeft: "auto" }}>{clock.date} &nbsp; {clock.time}</span>
        </header>
      )}

      {/* Lumen-OS Centered Day Wordmark HUD */}
      {showDayHud && !visibleWindows.some((w) => !w.minimized && w.maximized) && (
        <div className="lumen-day-cluster" aria-hidden="true">
          <img
            className="lumen-day-wordmark"
            src={`/lumen/days/${clock.dayName}.png`}
            alt={clock.dayName}
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
          <div className="lumen-desk-date">{clock.lumenDate}</div>
          <div className="lumen-desk-time">- {clock.shortTime || clock.time} -</div>
        </div>
      )}

      {/* Lumen-OS Right Quick-Access Sidebar */}
      {showSidebar && (
        <aside className="lumen-right-sidebar" aria-label="Lumen quick access sidebar">
          <section className="lumen-sb-group">
            <h3 className="lumen-sb-title">Jump Back In!</h3>
            <button type="button" className="lumen-sb-card surface" onClick={() => openById("play")}>
              <span className="lumen-sb-ico" style={{ color: "#60a5fa" }}><Icon name="gamepad" size={20} /></span>
              <span className="lumen-sb-info">
                <strong>{lastGameTitle}</strong>
                <small>Lumen-Play Console</small>
              </span>
              <Icon name="chevron" size={14} />
            </button>
          </section>

          <section className="lumen-sb-group">
            <h3 className="lumen-sb-title">Quick Play · Lumify</h3>
            <div className="lumen-sb-card surface lumify-card">
              <img src={AMBIENT_TRACKS[audioIdx].art} alt="" className="lumify-art" />
              <div className="lumen-sb-info">
                <strong>{AMBIENT_TRACKS[audioIdx].name}</strong>
                <small>{AMBIENT_TRACKS[audioIdx].artist}</small>
                {audioPlaying && <span className="equalizer" style={{ marginTop: 4 }}><i /><i /><i /><i /></span>}
              </div>
              <button type="button" className="icon-btn" style={{ width: 32, height: 32, borderRadius: 999 }} onClick={toggleAmbient} onContextMenu={(e) => { e.preventDefault(); cycleAmbient(); }} aria-label="Play or pause Lumify">
                <Icon name={audioPlaying ? "pause" : "play"} size={13} />
              </button>
            </div>
          </section>

          <section className="lumen-sb-group">
            <h3 className="lumen-sb-title">System &amp; Updates</h3>
            <button type="button" className="lumen-sb-card surface" onClick={() => openById("changes")}>
              <span className="lumen-sb-ico" style={{ color: "#86efac" }}><Icon name="sparkles" size={18} /></span>
              <span className="lumen-sb-info">
                <strong>Fusion v11.0</strong>
                <small>View latest patches</small>
              </span>
              <Icon name="chevron" size={14} />
            </button>
          </section>
        </aside>
      )}

      {hasExt("ext-hot-corner") && <div className="hot-corner" onMouseEnter={togglePrimaryMenu} aria-hidden="true" />}
      {autoHide && <div className={`panel-sensor ${panelPos}`} onMouseEnter={() => setPanelRevealed(true)} aria-hidden="true" />}

      {editMode && (
        <div className="edit-mode-banner" role="region" aria-label="Customize desktop">
          <span><Icon name="move" size={13} /> Drag desklets &amp; icons, or open Settings.</span>
          <div className="edit-mode-actions">
            <button type="button" className="btn" onClick={() => openById("plugins")}>Plugins</button>
            <button type="button" className="btn" onClick={() => openById("settings")}>Settings</button>
            <button type="button" className="btn primary" onClick={() => setEditMode(false)}>Done</button>
          </div>
        </div>
      )}

      {/* Optional pinned desktop icons (OFF by default) */}
      {showIcons && desktopShortcuts.length > 0 && (
        <div className="desktop-icon-canvas" aria-label="Pinned desktop shortcuts">
          {desktopShortcuts.map((app) => {
            const basePos = layout.shortcutPositions[app.id] || { x: 20, y: topInset + 20 };
            const pos = dragIconPos?.id === app.id ? { x: dragIconPos.x, y: dragIconPos.y } : basePos;
            const dbl = hasExt("ext-double-click");
            return (
              <div key={app.id} className={`draggable-shortcut ${dragIconPos?.id === app.id ? "dragging" : ""}`} style={{ left: pos.x, top: pos.y }} onPointerDown={(e) => beginIconDrag(e, app, basePos)} onContextMenu={(e) => contextAt(e, app.id)}>
                <button type="button" className="desktop-shortcut" title={app.name} onClick={() => { if (!editMode && !dbl && !iconGesture.current?.moved) open(app); }} onDoubleClick={() => { if (!editMode && dbl) open(app); }}>
                  <AppGlyph app={app} size={30} squircle={isMac} />
                  <span>{app.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Draggable Desklets */}
      {layout.widgets.filter((w) => w.visible).map((widget) => {
        const mm = String(Math.floor(miniSec / 60)).padStart(2, "0");
        const ss = String(miniSec % 60).padStart(2, "0");
        return (
          <aside key={widget.id} className={`desktop-widget surface ${widget.kind === "day-cluster" ? "is-day-desklet" : ""}`} style={{ left: widget.x, top: widget.y }} onPointerDown={(e) => beginWidgetDrag(e, widget)} aria-label={`${widget.kind} desklet`}>
            <div className="widget-head">
              <span className="widget-title" style={{ textTransform: "capitalize" }}>{widget.kind.replace("-", " ")}</span>
              <button type="button" className="widget-close" onClick={() => toggleWidget(widget.kind)} aria-label={`Close ${widget.kind}`}>×</button>
            </div>
            {widget.kind === "day-cluster" && (
              <div className="widget-body center">
                <img src={`/lumen/days/${clock.dayName}.png`} alt={clock.dayName} style={{ height: 42, objectFit: "contain" }} />
                <small style={{ letterSpacing: ".14em", marginTop: 4 }}>{clock.lumenDate}</small>
                <strong style={{ fontSize: 16, marginTop: 2 }}>- {clock.shortTime} -</strong>
              </div>
            )}
            {widget.kind === "weather" && <WeatherMiniDesklet city={state.weatherCities?.[0] || "New York"} unit={state.weatherUnit || "F"} onOpen={() => openById("weather")} />}
            {widget.kind === "clock" && <div className="widget-body center"><strong className="widget-big">{clock.time}</strong><small>{clock.date}</small></div>}
            {widget.kind === "notes" && <textarea className="widget-note-input" value={layout.stickyNote} onChange={(e) => updateLayout({ stickyNote: e.target.value })} placeholder="Write a note…" aria-label="Sticky note" />}
            {widget.kind === "pomodoro" && (
              <div className="widget-body center">
                <strong className="widget-big">{mm}:{ss}</strong>
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <button type="button" className="btn primary" style={{ minHeight: 28, padding: "4px 10px", fontSize: 11 }} onClick={() => setMiniRun((r) => !r)}>{miniRun ? "Pause" : "Start"}</button>
                  <button type="button" className="btn" style={{ minHeight: 28, padding: "4px 10px", fontSize: 11 }} onClick={() => { setMiniRun(false); setMiniSec(25 * 60); }}>Reset</button>
                </div>
              </div>
            )}
            {widget.kind === "system" && (
              <div className="widget-sys-rows">
                <div><span>Style</span><strong style={{ textTransform: "capitalize" }}>{desktopStyle}</strong></div>
                <div><span>Windows</span><strong>{windows.length}</strong></div>
                <div><span>VFS Files</span><strong>{vfsCount}</strong></div>
                <div><span>Turbo</span><strong>{plugins.turboMode ? "ON" : "OFF"}</strong></div>
                <div><span>Sync</span><strong style={{ textTransform: "capitalize" }}>{syncStatus}</strong></div>
              </div>
            )}
            {widget.kind === "search" && (
              <form className="widget-body" onSubmit={(e) => { e.preventDefault(); if (!deskSearch.trim()) return; window.open(searchUrl(deskSearch.trim(), state.searchEngine), "_blank", "noopener,noreferrer"); setDeskSearch(""); }}>
                <input className="text-input" style={{ minHeight: 34, fontSize: 12 }} value={deskSearch} onChange={(e) => setDeskSearch(e.target.value)} placeholder="Search web…" aria-label="Quick web search" />
              </form>
            )}
            {widget.kind === "quote" && (
              <div className="widget-body">
                <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: 1.5 }}>&ldquo;{DAILY_QUOTES[quoteIdx]}&rdquo;</p>
                <button type="button" className="btn" style={{ minHeight: 24, padding: "2px 8px", fontSize: 10 }} onClick={() => setQuoteIdx((i) => (i + 1) % DAILY_QUOTES.length)}>Next</button>
              </div>
            )}
            {widget.kind === "calc" && (
              <form className="widget-body" onSubmit={(e) => { e.preventDefault(); setCalcOut(evalMiniMath(calcExpr) || "Err"); }}>
                <input className="text-input" style={{ minHeight: 32, fontSize: 12 }} value={calcExpr} onChange={(e) => setCalcExpr(e.target.value)} placeholder="e.g. (18+6)*4" aria-label="Mini calculator" />
                {calcOut && <strong style={{ display: "block", marginTop: 8, fontSize: 18, textAlign: "right" }}>= {calcOut}</strong>}
              </form>
            )}
            {widget.kind === "bookmarks" && (
              <div className="widget-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {favoriteApps.slice(0, 6).map((a) => (
                  <button key={a.id} type="button" className="btn" style={{ minHeight: 30, fontSize: 11, padding: "4px 8px", justifyContent: "flex-start" }} onClick={() => open(a)}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</span>
                  </button>
                ))}
              </div>
            )}
            {widget.kind === "musicmini" && (
              <div className="widget-body" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img src={AMBIENT_TRACKS[audioIdx].art} alt="" style={{ width: 42, height: 42, borderRadius: 10, objectFit: "cover" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{AMBIENT_TRACKS[audioIdx].name}</strong>
                  <small style={{ fontSize: 10, color: "var(--subtle)" }}>{AMBIENT_TRACKS[audioIdx].artist}</small>
                  {audioPlaying && <span className="equalizer" style={{ marginTop: 3 }}><i /><i /><i /><i /></span>}
                </div>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32, borderRadius: 999 }} onClick={toggleAmbient} onContextMenu={(e) => { e.preventDefault(); cycleAmbient(); }} aria-label="Play or pause Lumify">
                  <Icon name={audioPlaying ? "pause" : "play"} size={13} />
                </button>
              </div>
            )}
          </aside>
        );
      })}

      {snap && <div className="snap-preview" style={{ top: topInset + 4, bottom: bottomInset + 4, left: snap === "right" ? "50%" : 4, right: snap === "left" ? "50%" : 4, width: "auto" }} />}

      {/* Open App Windows */}
      {/* eslint-disable-next-line react-hooks/refs */}
      {windows.map((win) => {
        const isHidden = win.minimized || win.workspace !== workspace;
        const hibernate = plugins.hibernateMinimized && win.minimized;
        const liveTitle = appById(allApps, win.appId)?.name || win.title;
        return (
          <section
            key={win.id}
            className={`os-window ${active === win.id ? "active" : "inactive"}`}
            style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z, display: isHidden ? "none" : "flex" }}
            onMouseEnter={() => { if (hasExt("ext-hover-focus") && active !== win.id && !dragging) focus(win.id); }}
            aria-label={`${liveTitle} window`}
          >
            <div className="window-bar" onPointerDown={(e) => beginWin(e, win, "move")} onDoubleClick={() => maximizeWindow(win.id)}>
              <div className="window-title">
                <AppGlyph app={win} size={10} />
                <span>{liveTitle}</span>
              </div>
              <div className="window-controls">
                <a className="window-control aux" href={win.directUrl} target="_blank" rel="noopener noreferrer" title="Open in new tab" aria-label={`Open ${liveTitle} in new tab`}><Icon name="external" /></a>
                <button className="window-control aux" title="Reload" aria-label={`Reload ${liveTitle}`} onClick={() => setWindows((all) => all.map((w) => (w.id === win.id ? { ...w, reload: w.reload + 1 } : w)))}><Icon name="reload" /></button>
                <button className="window-control win-min" title="Minimize" aria-label={`Minimize ${liveTitle}`} onClick={() => minimizeWindow(win.id)}><Icon name="minus" /></button>
                <button className="window-control win-max" title={win.maximized ? "Restore" : "Maximize"} aria-label={win.maximized ? `Restore ${liveTitle}` : `Maximize ${liveTitle}`} onClick={() => maximizeWindow(win.id)}><Icon name="maximize" /></button>
                <button className="window-control close win-close" title="Close" aria-label={`Close ${liveTitle}`} onClick={() => closeWindow(win.id)}><Icon name="close" /></button>
              </div>
            </div>
            {!hibernate && <AppFrame key={`${win.id}-${win.reload}`} win={{ ...win, title: liveTitle }} active={active === win.id} dragging={dragging} onFocusWindow={() => focus(win.id)} onRetry={() => setWindows((all) => all.map((w) => (w.id === win.id ? { ...w, reload: w.reload + 1 } : w)))} />}
            {!win.maximized && ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((dir) => <div key={dir} className={`resize-handle resize-${dir}`} onPointerDown={(e) => beginWin(e, win, "resize", dir)} />)}
          </section>
        );
      })}

      {/* macOS / Lumen Floating Magnifying Dock */}
      {(isMac || isLumen) ? (
        <footer
          className={`mac-dock ${isLumen ? "is-lumen-dock" : ""} ${autoHide && !panelRevealed && !menuOpen && !launchpadOpen ? "is-hidden" : ""}`}
          onMouseLeave={() => { setDockHoverIdx(null); if (autoHide) setPanelRevealed(false); }}
          aria-label={isMac ? "macOS Dock" : "Lumen Dock"}
        >
          <button
            type="button"
            className="mac-dock-item"
            style={{ transform: `scale(${dockScale(-1)}) translateY(${(dockScale(-1) - 1) * -18}px)` }}
            onMouseEnter={() => setDockHoverIdx(-1)}
            onClick={() => { if (isLumen) setMenuOpen((v) => !v); else setLaunchpadOpen((v) => !v); }}
            title={isLumen ? "Start Menu (Alt+M)" : "Launchpad (Alt+M)"}
            aria-label={isLumen ? "Start Menu" : "Launchpad"}
          >
            <span className="mac-icon-tile launchpad-tile" style={{ width: dockSize - 6, height: dockSize - 6 }}>
              <Icon name={isLumen ? "sparkles" : "grid"} size={Math.round(dockSize * 0.44)} />
            </span>
            <span className="mac-dock-tip">{isLumen ? menuLabel || "Menu" : "Launchpad"}</span>
          </button>

          {isLumen && (
            <button
              type="button"
              className="mac-dock-item"
              onClick={() => setLaunchpadOpen((v) => !v)}
              title="App Drawer"
              aria-label="App Drawer"
            >
              <span className="mac-icon-tile" style={{ width: dockSize - 6, height: dockSize - 6, background: "rgba(255,255,255,.08)" }}>
                <Icon name="grid" size={Math.round(dockSize * 0.42)} />
              </span>
              <span className="mac-dock-tip">All Apps</span>
            </button>
          )}

          <span className="mac-dock-sep" aria-hidden="true" />

          {fullDock.map((app, i) => {
            const opened = windows.some((w) => w.appId === app.id);
            const isActive = windows.some((w) => w.appId === app.id && w.id === active && !w.minimized);
            const scale = dockScale(i);
            const showSep = i === pinnedDockApps.length && uniqueExtraDock.length > 0;
            return (
              <span key={app.id} style={{ display: "contents" }}>
                {showSep && <span className="mac-dock-sep" aria-hidden="true" />}
                <button
                  type="button"
                  className={`mac-dock-item ${opened ? "is-open" : ""} ${bouncingId === app.id ? "is-bouncing" : ""}`}
                  style={{ transform: `scale(${scale}) translateY(${(scale - 1) * -20}px)` }}
                  onMouseEnter={() => setDockHoverIdx(i)}
                  onContextMenu={(e) => contextAt(e, app.id)}
                  onClick={() => {
                    const topWin = windows.filter((w) => w.appId === app.id).sort((a, b) => b.z - a.z)[0];
                    if (topWin && isActive) minimizeWindow(topWin.id);
                    else open(app);
                  }}
                  aria-label={app.name}
                >
                  <AppGlyph app={app} size={dockSize - 6} squircle />
                  <span className="mac-dock-tip">{app.name}</span>
                  {opened && <span className="mac-dock-dot" aria-hidden="true" />}
                </button>
              </span>
            );
          })}
        </footer>
      ) : (
        /* Linux Mint Ultra-Clean Taskbar — ONLY the Menu button by default */
        <footer
          className={`mint-panel ${panelPos} ${state.appearance.dock === "floating" ? "is-floating" : "is-bar"} ${autoHide && !panelRevealed && !menuOpen && !quickOpen ? "is-hidden" : ""} ${!hasAnyApplets ? "menu-only" : ""}`}
          style={{ height: panelH, ["--panel-alpha" as string]: (plugins.panelOpacity ?? 82) / 100 }}
          onMouseLeave={() => { if (autoHide) setPanelRevealed(false); }}
          onContextMenu={(e) => { if (e.target === e.currentTarget) contextAt(e); }}
          aria-label="Taskbar"
        >
          <button
            type="button"
            className={`mint-menu-btn ${menuOpen || launchpadOpen ? "active" : ""} ${!menuLabel.trim() ? "icon-only" : ""}`}
            onClick={togglePrimaryMenu}
            onContextMenu={(e) => contextAt(e, undefined, true)}
            aria-expanded={menuOpen || launchpadOpen}
            aria-label={menuLabel.trim() || "Menu"}
            title={`${menuLabel.trim() || "Menu"} (Alt+M · right-click to customize)`}
          >
            <span className="mint-emblem" aria-hidden="true">{menuBadge}</span>
            {menuLabel.trim() && <span className="mint-menu-label">{menuLabel}</span>}
          </button>

          {hasApplet("workspaces") && (
            <div className="panel-group" role="group" aria-label="Workspaces">
              {[1, 2, 3, 4].map((ws) => <button key={ws} type="button" className={`panel-ws ${workspace === ws ? "active" : ""}`} onClick={() => setWorkspace(ws)}>{ws}</button>)}
            </div>
          )}
          {hasApplet("pinned-launchers") && (
            <div className="panel-group">
              {pinnedDockApps.slice(0, 8).map((app) => <button key={app.id} type="button" className="panel-btn" title={app.name} onClick={() => open(app)}><AppGlyph app={app} size={18} /></button>)}
            </div>
          )}
          {hasApplet("window-list") && (
            <div className="panel-winlist">
              {visibleWindows.map((win) => {
                const liveTitle = appById(allApps, win.appId)?.name || win.title;
                return (
                  <button key={win.id} type="button" className={`panel-win-btn ${active === win.id && !win.minimized ? "active" : ""} ${win.minimized ? "minimized" : ""}`} onClick={() => { if (active === win.id && !win.minimized) minimizeWindow(win.id); else focus(win.id); }}>
                    <AppGlyph app={win} size={12} />
                    <span>{liveTitle}</span>
                  </button>
                );
              })}
            </div>
          )}
          {hasAnyApplets && (
            <div className="panel-tray">
              {hasApplet("sound-mini") && <button type="button" className={`panel-btn ${audioPlaying ? "is-active" : ""}`} onClick={toggleAmbient} onContextMenu={(e) => { e.preventDefault(); cycleAmbient(); }} title={`${AMBIENT_TRACKS[audioIdx].name} (right-click next)`} aria-label="Ambient audio"><Icon name={audioPlaying ? "pause" : "music"} size={14} /></button>}
              {hasApplet("fps-meter") && <FpsApplet />}
              {hasApplet("net-status") && <NetApplet />}
              {hasApplet("battery-meter") && <BatteryApplet />}
              {hasApplet("ram-meter") && <RamApplet />}
              {hasApplet("screenshot-btn") && <ScreenshotApplet notify={notify} />}
              {hasApplet("battery-saver") && (
                <button
                  type="button"
                  className="panel-btn"
                  title="Battery Saver: pause live wallpaper, hide desklets, enable Turbo effects"
                  aria-label="Battery Saver"
                  onClick={() => {
                    update((s) => {
                      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
                      const curP = curL.plugins || DEFAULT_PLUGINS;
                      return {
                        ...s,
                        wallpaper: { ...s.wallpaper, motion: false, effects: false },
                        desktopLayout: {
                          ...curL,
                          widgets: curL.widgets.map((w) => ({ ...w, visible: false })),
                          plugins: { ...curP, turboMode: true, disableBlur: true, disableShadows: true, pauseOnAnyWindow: true },
                        },
                      };
                    });
                    notify("Battery Saver ON — live wallpaper & desklets paused, Turbo effects enabled");
                  }}
                >
                  <Icon name="zap" size={14} />
                </button>
              )}
              {hasApplet("spotlight-btn") && <button type="button" className="panel-btn" title="Spotlight (Ctrl+K)" onClick={() => { setSpotlightOpen(true); setSpotlightQuery(""); }} aria-label="Spotlight"><Icon name="search" size={14} /></button>}
              {hasApplet("mission-control") && <button type="button" className="panel-btn" title="Mission Control (Alt+G)" onClick={() => setMissionOpen((v) => !v)} aria-label="Mission Control"><Icon name="layout" size={14} /></button>}
              {hasApplet("ciri-btn") && <button type="button" className="panel-btn" title="Ciri AI" onClick={() => openById("ai")} aria-label="Ciri AI"><Icon name="sparkles" size={14} /></button>}
              {hasApplet("weather-mini") && <button type="button" className="panel-btn" title="Weather" onClick={() => openById("weather")} aria-label="Weather"><Icon name="cloud" size={14} /></button>}
              {hasApplet("turbo-toggle") && <button type="button" className={`panel-btn ${plugins.turboMode ? "is-active" : ""}`} title="Turbo Mode" onClick={toggleTurbo} aria-label="Turbo mode"><Icon name="zap" size={14} /></button>}
              {hasApplet("quick-terminal") && <button type="button" className="panel-btn" title="Terminal" onClick={() => openById("terminal")} aria-label="Terminal"><Icon name="terminal" size={14} /></button>}
              {hasApplet("store-btn") && <button type="button" className="panel-btn" title="App Store" onClick={() => openById("apps")} aria-label="App Store"><Icon name="download" size={14} /></button>}
              {hasApplet("wallpaper-btn") && <button type="button" className="panel-btn" title="Wallpapers" onClick={() => openById("wallpapers")} aria-label="Wallpapers"><Icon name="image" size={14} /></button>}
              {hasApplet("theme-toggle") && <button type="button" className="panel-btn" title="Dark / Light" onClick={toggleColorScheme} aria-label="Toggle theme"><Icon name={isLight ? "moon" : "sun"} size={14} /></button>}
              {hasApplet("quick-settings") && <button type="button" className={`panel-btn ${quickOpen ? "is-active" : ""}`} title="Control Center" onClick={() => { setQuickOpen((v) => !v); setMenuOpen(false); }} aria-label="Control Center"><Icon name="sliders" size={14} /></button>}
              {hasApplet("fullscreen-btn") && <button type="button" className="panel-btn" title="Fullscreen" onClick={fullscreen} aria-label="Fullscreen"><Icon name="fullscreen" size={13} /></button>}
              {hasApplet("clock") && <span className="panel-clock" title={clock.date}><strong>{clock.time}</strong><small>{clock.date}</small></span>}
              {hasApplet("show-desktop") && <button type="button" className="panel-btn" title="Show Desktop" aria-label="Show Desktop" onClick={() => { const shown = visibleWindows.some((w) => !w.minimized); setWindows((all) => all.map((w) => (w.workspace === workspace ? { ...w, minimized: shown } : w))); if (shown) setActive(null); }}><Icon name="monitor" size={14} /></button>}
            </div>
          )}
        </footer>
      )}

      {(menuOpen || quickOpen || context || macMenu) && (
        <button className="desktop-dismiss" style={{ inset: 0 }} aria-label="Close overlay" onClick={closeOverlays} />
      )}

      {/* Linux Mint / Lumen 3-Column Menu */}
      {menuOpen && (
        <section
          className={`mint-menu ${isLumen ? "is-centered" : "anchored-left"} ${panelPos === "top" ? "from-top" : ""}`}
          style={{ [panelPos]: isLumen ? dockSize + 28 : panelH + (state.appearance.dock === "floating" ? 18 : 8) }}
          role="dialog"
          aria-label={`${osName} application menu`}
        >
          <div className="mint-search-row">
            <label className="search-box mint-search">
              <Icon name="search" size={14} />
              <input
                type="search"
                autoFocus
                value={menuSearch}
                onChange={(e) => { setMenuSearch(e.target.value); setMenuCursor(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setMenuCursor((c) => Math.min(menuApps.length - 1, c + 1)); }
                  else if (e.key === "ArrowUp") { e.preventDefault(); setMenuCursor((c) => Math.max(0, c - 1)); }
                  else if (e.key === "Enter" && menuApps[menuCursor]) { e.preventDefault(); open(menuApps[menuCursor]); }
                }}
                placeholder="Search apps, Lumen-Play, Ciri AI, plugins…"
                aria-label="Search applications"
              />
            </label>
          </div>

          {windows.length > 0 && (
            <div className="mint-running-strip" aria-label="Running windows">
              <small>Open ({windows.length}):</small>
              {windows.map((win) => {
                const liveTitle = appById(allApps, win.appId)?.name || win.title;
                return (
                  <button key={win.id} type="button" className={`running-pill ${active === win.id && !win.minimized ? "active" : ""}`} onClick={() => { setWorkspace(win.workspace); focus(win.id); setMenuOpen(false); }}>
                    <span>{liveTitle}{win.minimized ? " (min)" : ""}</span>
                    <span className="running-x" role="button" aria-label={`Close ${liveTitle}`} onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }}>×</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mint-columns">
            <aside className="mint-favorites" aria-label="Favorites">
              <div className="mint-fav-list">
                {favoriteApps.map((app) => (
                  <button key={app.id} type="button" className="mint-fav-btn" title={app.name} aria-label={app.name} onMouseEnter={() => setMenuHover(app)} onClick={() => open(app)}>
                    <AppGlyph app={app} size={20} />
                  </button>
                ))}
              </div>
              <div className="mint-fav-actions">
                <button type="button" className="mint-fav-btn" title="Spotlight (Ctrl+K)" aria-label="Spotlight" onClick={() => { setMenuOpen(false); setSpotlightOpen(true); }}><Icon name="search" size={15} /></button>
                <button type="button" className="mint-fav-btn" title={isLight ? "Dark Mode" : "Light Mode"} aria-label="Toggle theme" onClick={toggleColorScheme}><Icon name={isLight ? "moon" : "sun"} size={15} /></button>
                <button type="button" className="mint-fav-btn" title="Lock screen" aria-label="Lock screen" onClick={() => { setMenuOpen(false); setLocked(true); }}><Icon name="lock" size={15} /></button>
                    </div>
            </aside>

            <nav className="mint-categories" aria-label="Categories">
              {MINT_CATEGORIES.map((cat) => (
                <button key={cat.id} type="button" className={`mint-cat-btn ${!menuSearch && menuCategory === cat.id ? "active" : ""}`} onMouseEnter={() => { if (!menuSearch) setMenuCategory(cat.id); }} onClick={() => { setMenuSearch(""); setMenuCategory(cat.id); setMenuCursor(0); }}>
                  <Icon name={cat.icon} size={14} /><span>{cat.label}</span><Icon name="chevron" size={11} className="cat-arrow" />
                </button>
              ))}
            </nav>

            <div className="mint-app-list" role="list">
              {menuApps.map((app, i) => {
                const isFav = layout.favoriteMenuApps.includes(app.id);
                return (
                  <div key={app.id} className={`mint-app-row ${i === menuCursor ? "highlighted" : ""}`} role="listitem" onMouseEnter={() => { setMenuHover(app); setMenuCursor(i); }} onContextMenu={(e) => contextAt(e, app.id)}>
                    <button type="button" className="mint-app-launch" onClick={() => open(app)}>
                      <AppGlyph app={app} size={20} />
                      <span className="mint-app-text"><strong>{app.name}</strong><small>{app.description}</small></span>
                    </button>
                    <div className="mint-row-tools">
                      <button type="button" className="icon-btn" title={`Rename ${app.name}`} aria-label={`Rename ${app.name}`} onClick={() => { setMenuOpen(false); setRenamingApp({ id: app.id, name: app.name, description: app.description, original: app.originalName }); }}><Icon name="edit" size={11} /></button>
                      <button type="button" className={`icon-btn ${isFav ? "active" : ""}`} title={isFav ? "Unpin" : "Pin"} aria-label={`${isFav ? "Unfavorite" : "Favorite"} ${app.name}`} onClick={() => toggleFavoriteMenu(app.id)}><Icon name="star" size={11} fill={isFav ? "currentColor" : "none"} /></button>
                      <button type="button" className="icon-btn" title={`Hide ${app.name} from quick menu`} aria-label={`Hide ${app.name} from quick menu`} onClick={() => toggleQuickMenuVisibility(app.id)}><Icon name="eyeOff" size={11} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
            {menuSearch && menuApps.length === 0 && <div className="mint-hidden-hint"><p>No visible apps match. Hidden apps can still be launched from All Apps.</p><button type="button" onClick={() => { setMenuOpen(false); setLaunchpadOpen(true); setAppDrawerCategory("Hidden"); setMenuSearch(""); }}>Manage hidden apps <Icon name="right" size={12}/></button></div>}
          </div>

          <footer className="mint-footer">
            <button type="button" className="mint-profile-btn" onClick={() => openById("shop")} title="Open Lux Shop">
              <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={26} />
              <LuxName name={menuHover?.name || profile.username} colorId={menuHover ? undefined : profile.equipped.color} tagId={menuHover ? undefined : profile.equipped.tag} />
            </button>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flex: "none" }}>
              <button type="button" className="mint-text-btn" title="Lock screen" aria-label="Lock screen" onClick={() => { closeOverlays(); setLocked(true); }}><Icon name="lock" size={12} /></button>
            </div>
          </footer>
        </section>
      )}

      {/* Full-screen All Apps panel: searchable, categorized, favorites/recent, grid/list. */}
      {launchpadOpen && (
        <div className="launchpad-overlay omen-all-apps" role="dialog" aria-modal="true" aria-label="All Apps" onClick={(e) => { if (e.target === e.currentTarget) setLaunchpadOpen(false); }}>
          <header className="all-apps-header"><div><p className="eyebrow">Omen workspace</p><h2>All Apps</h2></div><button className="icon-btn" aria-label="Close All Apps" onClick={() => setLaunchpadOpen(false)}><Icon name="close" size={17}/></button></header>
          <label className="search-box launchpad-search"><Icon name="search" size={16}/><input autoFocus value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setLaunchpadOpen(false); if (e.key === "Enter" && launchpadApps[0]) open(launchpadApps[0]); }} placeholder="Search apps and descriptions…" aria-label="Search all apps"/></label>
          <div className="all-apps-controls"><nav className="all-apps-filters" aria-label="Filter apps">{(["All", "Favorites", "Recent", "Hidden", "Internet", "Media", "Games", "Plugins", "Discover", "Security Tools", "Accessories", "System", "Preferences", "Custom"] as const).map((filter) => <button key={filter} className={`pill ${appDrawerCategory === filter ? "active" : ""}`} aria-pressed={appDrawerCategory === filter} onClick={() => setAppDrawerCategory(filter)}>{filter === "All" ? "All Apps" : filter}</button>)}</nav><div className="all-apps-view" aria-label="App view"><button aria-pressed={appDrawerView === "grid"} className={appDrawerView === "grid" ? "active" : ""} onClick={() => setAppDrawerView("grid")} aria-label="Grid view"><Icon name="grid" size={15}/></button><button aria-pressed={appDrawerView === "list"} className={appDrawerView === "list" ? "active" : ""} onClick={() => setAppDrawerView("list")} aria-label="List view"><Icon name="layers" size={15}/></button></div></div>
          <div className={`all-apps-grid ${appDrawerView}`}>
            {launchpadApps.map((app) => { const isFav = (layout.favoriteMenuApps.length ? layout.favoriteMenuApps : DEFAULT_MENU_FAVORITES).includes(app.id); const isHidden = hiddenMenuAppSet.has(app.id); return <article key={app.id} className="all-app-tile"><button type="button" className="all-app-launch" onClick={() => open(app)}><AppGlyph app={app} size={appDrawerView === "grid" ? 50 : 34} squircle/><span className="all-app-copy"><strong>{app.name}</strong><small>{app.description}</small></span></button><button className={`all-app-favorite ${isFav ? "active" : ""}`} aria-label={`${isFav ? "Unfavorite" : "Favorite"} ${app.name}`} aria-pressed={isFav} onClick={() => toggleFavoriteMenu(app.id)}><Icon name="star" size={14} fill={isFav ? "currentColor" : "none"}/></button><button type="button" className={`all-app-visibility ${isHidden ? "is-hidden" : ""}`} aria-label={`${isHidden ? "Show in" : "Hide from"} quick menu: ${app.name}`} title={`${isHidden ? "Restore to" : "Hide from"} quick menu; app stays in All Apps`} aria-pressed={!isHidden} onClick={() => toggleQuickMenuVisibility(app.id)}><Icon name={isHidden ? "eyeOff" : "eye"} size={14}/></button></article>; })}
            {launchpadApps.length === 0 && <div className="all-apps-empty"><Icon name={appDrawerCategory === "Recent" ? "clock" : appDrawerCategory === "Hidden" ? "eyeOff" : "search"} size={24}/><strong>{appDrawerCategory === "Recent" && recentAppIds.length === 0 ? "No recently opened apps" : appDrawerCategory === "Hidden" ? "No apps hidden from the quick menu" : "No apps match this filter"}</strong><span>{appDrawerCategory === "Recent" ? "Launch an app and it will appear here." : appDrawerCategory === "Hidden" ? "Apps hidden from the side list remain available in All Apps." : "Try another search or category."}</span></div>}
          </div>
          <footer className="all-apps-footer">{launchpadApps.length} {launchpadApps.length === 1 ? "app" : "apps"} · Open apps are remembered on this device</footer>
        </div>
      )}

      {/* Spotlight Search (Ctrl/Cmd + K) */}
      {spotlightOpen && (
        <div className="spotlight-backdrop" role="dialog" aria-modal="true" aria-label="Spotlight Search" onMouseDown={(e) => { if (e.target === e.currentTarget) setSpotlightOpen(false); }}>
          <div className="spotlight-box surface">
            <form
              className="spotlight-input-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (spotlightApps[0] && spotlightQuery.trim()) open(spotlightApps[0]);
                else if (spotlightQuery.trim()) { window.open(searchUrl(spotlightQuery.trim(), state.searchEngine), "_blank", "noopener,noreferrer"); setSpotlightOpen(false); }
              }}
            >
              <Icon name="search" size={20} />
              <input autoFocus value={spotlightQuery} onChange={(e) => setSpotlightQuery(e.target.value)} placeholder="Spotlight — search apps, actions, math, or web…" aria-label="Spotlight query" />
              <kbd>ESC</kbd>
            </form>
            {spotlightMath && (
              <div className="spotlight-math">
                <span>Calculator</span>
                <strong>{spotlightQuery} = {spotlightMath}</strong>
              </div>
            )}
            <div className="spotlight-results">
              {spotlightApps.length > 0 && (
                <>
                  <span className="spotlight-sec">Applications</span>
                  {spotlightApps.map((app) => (
                    <button key={app.id} type="button" className="spotlight-row" onClick={() => open(app)}>
                      <AppGlyph app={app} size={22} squircle />
                      <div><strong>{app.name}</strong><small>{app.description}</small></div>
                      <span className="spotlight-cat">{app.category}</span>
                    </button>
                  ))}
                </>
              )}
              {spotlightActions.length > 0 && (
                <>
                  <span className="spotlight-sec">Quick Actions</span>
                  {spotlightActions.map((act) => (
                    <button key={act.id} type="button" className="spotlight-row" onClick={() => { act.run(); setSpotlightOpen(false); }}>
                      <span className="spotlight-act-ico"><Icon name={act.icon} size={15} /></span>
                      <div><strong>{act.label}</strong></div>
                    </button>
                  ))}
                </>
              )}
              {spotlightQuery.trim() && (
                <button type="button" className="spotlight-row" onClick={() => { window.open(searchUrl(spotlightQuery.trim(), state.searchEngine), "_blank", "noopener,noreferrer"); setSpotlightOpen(false); }}>
                  <span className="spotlight-act-ico"><Icon name="globe" size={15} /></span>
                  <div><strong>Search web for &ldquo;{spotlightQuery.trim()}&rdquo;</strong></div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mission Control (Alt + G) */}
      {missionOpen && (
        <div className="mission-overlay" role="dialog" aria-modal="true" aria-label="Mission Control" onClick={(e) => { if (e.target === e.currentTarget) setMissionOpen(false); }}>
          <header className="mission-head">
            <h2>Mission Control</h2>
            <div className="filter-row">
              {[1, 2, 3, 4].map((ws) => (
                <button key={ws} type="button" className={`pill ${workspace === ws ? "active" : ""}`} onClick={() => setWorkspace(ws)}>Desktop {ws}</button>
              ))}
              <button type="button" className="btn" onClick={() => setMissionOpen(false)}>Done</button>
            </div>
          </header>
          {windows.length === 0 ? (
            <div className="empty-state" style={{ margin: "auto" }}><Icon name="layout" size={32} /><h3>No open windows</h3><p>Launch an app from the Menu or Spotlight (Ctrl+K).</p></div>
          ) : (
            <div className="mission-grid">
              {windows.map((w) => {
                const liveTitle = appById(allApps, w.appId)?.name || w.title;
                return (
                  <div key={w.id} className="mission-card surface" onClick={() => { setWorkspace(w.workspace); focus(w.id); setMissionOpen(false); }}>
                    <div className="mission-card-bar">
                      <span>{liveTitle} · WS {w.workspace}{w.minimized ? " (min)" : ""}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); closeWindow(w.id); }} aria-label={`Close ${liveTitle}`}>×</button>
                    </div>
                    <div className="mission-card-body"><Icon name={w.glyph} size={36} /><small>{w.directUrl}</small></div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Control Center Popover */}
      {quickOpen && (
        <section
          className="quick-panel surface"
          style={isMac ? { top: 38, right: 12, bottom: "auto" } : { top: panelPos === "top" ? panelH + 10 : "auto", bottom: panelPos === "bottom" ? panelH + 14 : "auto", right: 12 }}
          role="dialog"
          aria-label="Control Center"
        >
          <div className="quick-head">
            <strong>Control Center</strong>
            <button type="button" className="mint-text-btn" onClick={() => openById("settings")}>All Settings</button>
          </div>
          <div className="segmented-control" style={{ width: "100%", marginBottom: 10 }}>
            {(["mint", "macos", "lumen"] as DesktopStyle[]).map((st) => (
              <button key={st} type="button" style={{ flex: 1 }} className={desktopStyle === st ? "selected" : ""} onClick={() => switchStyle(st)}>
                {st === "macos" ? "macOS" : st === "lumen" ? "Lumen" : "Mint"}
              </button>
            ))}
          </div>
          <div className="quick-tiles">
            <button type="button" className={`quick-tile ${!isLight ? "on" : ""}`} onClick={toggleColorScheme}><Icon name={isLight ? "sun" : "moon"} size={15} /><span>{isLight ? "Light" : "Dark"}</span></button>
            <button type="button" className={`quick-tile ${plugins.turboMode ? "on" : ""}`} onClick={toggleTurbo}><Icon name="zap" size={15} /><span>Turbo</span></button>
            <button type="button" className={`quick-tile ${state.wallpaper.motion ? "on" : ""}`} onClick={() => update((s) => ({ ...s, wallpaper: { ...s.wallpaper, motion: !s.wallpaper.motion } }))}><Icon name="sparkles" size={15} /><span>Live WP</span></button>
            <button type="button" className={`quick-tile ${audioPlaying ? "on" : ""}`} onClick={toggleAmbient}><Icon name="music" size={15} /><span>Lumify</span></button>
            <button type="button" className="quick-tile" onClick={() => { setQuickOpen(false); setMissionOpen(true); }}><Icon name="layout" size={15} /><span>Windows</span></button>
            <button type="button" className="quick-tile" onClick={() => { setQuickOpen(false); setLocked(true); }}><Icon name="lock" size={15} /><span>Lock</span></button>
          </div>
          <div className="quick-sliders">
            <label><span>Wallpaper dim · {state.wallpaper.dim}%</span><input type="range" min="0" max="80" value={state.wallpaper.dim} onChange={(e) => update((s) => ({ ...s, wallpaper: { ...s.wallpaper, dim: Number(e.target.value) } }))} /></label>
          </div>
          <div className="quick-foot">
            <button type="button" className="btn" onClick={() => openById("plugins")}>Plugins</button>
            <button type="button" className="btn" onClick={() => openById("wallpapers")}>Wallpapers</button>
            <button type="button" className="btn" onClick={() => router.push("/")}><Icon name="power" size={13} /> Startup menu</button>
          </div>
        </section>
      )}

      {/* Right-Click Context Menu */}
      {context && (
        <div className="context-menu" style={{ left: context.x, top: context.y }} role="menu">
          {context.isMenuBtn ? (
            <>
              <button role="menuitem" onClick={() => { setRenamingMenu({ label: menuLabel, badge: menuBadge, osName }); setContext(null); }}><Icon name="edit" size={14} />Rename Menu Button</button>
              <button role="menuitem" onClick={() => openById("plugins")}><Icon name="puzzle" size={14} />Plugins, Spices &amp; Tweaks</button>
              <button role="menuitem" onClick={() => { switchStyle("macos"); setContext(null); }}><Icon name="apple" size={14} />Switch to macOS Style</button>
              <button role="menuitem" onClick={() => { switchStyle("lumen"); setContext(null); }}><Icon name="sparkles" size={14} />Switch to Lumen-OS Style</button>
              {hasAnyApplets && <button role="menuitem" onClick={() => { clearPanelToMenuOnly(); setContext(null); }}><Icon name="minus" size={14} />Taskbar: Menu Only</button>}
            </>
          ) : contextTarget ? (
            <>
              <button role="menuitem" onClick={() => open(contextTarget)}><Icon name="browser" size={14} />Open {contextTarget.name}</button>
              <button role="menuitem" onClick={() => open(contextTarget, true)}><Icon name="plus" size={14} />New Window</button>
              <button role="menuitem" onClick={() => { setRenamingApp({ id: contextTarget.id, name: contextTarget.name, description: contextTarget.description, original: contextTarget.originalName }); setContext(null); }}><Icon name="edit" size={14} />Rename App</button>
              <button role="menuitem" onClick={() => { toggleFavoriteMenu(contextTarget.id); setContext(null); }}><Icon name="star" size={14} />{layout.favoriteMenuApps.includes(contextTarget.id) ? "Unpin Favorite" : "Pin to Favorites"}</button>
              <button role="menuitem" onClick={() => { toggleQuickMenuVisibility(contextTarget.id); setContext(null); }}><Icon name={hiddenMenuAppSet.has(contextTarget.id) ? "eye" : "eyeOff"} size={14} />{hiddenMenuAppSet.has(contextTarget.id) ? "Show in Quick Menu" : "Hide from Quick Menu"}</button>
              {contextTarget.storeApp && <button role="menuitem" className="danger" onClick={() => { uninstallStoreApp(contextTarget.id); setContext(null); notify(`Uninstalled ${contextTarget.name}`); }}><Icon name="trash" size={14} />Uninstall</button>}
              {contextTarget.custom && <button role="menuitem" className="danger" onClick={() => { removeCustomApp(contextTarget.id); setContext(null); notify("Deleted custom app"); }}><Icon name="trash" size={14} />Delete App</button>}
            </>
          ) : (
            <>
              <button role="menuitem" onClick={() => { setSpotlightOpen(true); setContext(null); }}><Icon name="search" size={14} />Spotlight Search (Ctrl+K)</button>
              <button role="menuitem" onClick={() => openById("wallpapers")}><Icon name="image" size={14} />Change Live Wallpaper</button>
              <button role="menuitem" onClick={() => openById("plugins")}><Icon name="puzzle" size={14} />Plugins, Spices &amp; Tweaks</button>
              <button role="menuitem" onClick={() => openById("apps")}><Icon name="download" size={14} />Open App Store</button>
              <button role="menuitem" onClick={() => openById("terminal")}><Icon name="terminal" size={14} />Open Terminal</button>
              <button role="menuitem" onClick={() => { switchStyle(desktopStyle === "mint" ? "macos" : desktopStyle === "macos" ? "lumen" : "mint"); setContext(null); }}>
                <Icon name="layout" size={14} />Style: {desktopStyle === "mint" ? "→ macOS" : desktopStyle === "macos" ? "→ Lumen-OS" : "→ Linux Mint"}
              </button>
              <button role="menuitem" onClick={() => { toggleColorScheme(); setContext(null); }}><Icon name={isLight ? "moon" : "sun"} size={14} />{isLight ? "Dark Mode" : "Light Mode"}</button>
              <button role="menuitem" onClick={() => openById("settings")}><Icon name="settings" size={14} />System Settings</button>
            </>
          )}
        </div>
      )}

      {/* Rename App Modal */}
      {renamingApp && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setRenamingApp(null); }}>
          <form className="modal-card" onSubmit={(e) => { e.preventDefault(); const n = renamingApp.name.trim() || renamingApp.original; renameApp(renamingApp.id, { name: n, description: renamingApp.description.trim() }); notify(`Renamed to "${n}"!`); setRenamingApp(null); }}>
            <h2>Rename App</h2>
            <label className="modal-field"><span>Name (default: {renamingApp.original})</span><input className="modal-input" autoFocus value={renamingApp.name} onChange={(e) => setRenamingApp({ ...renamingApp, name: e.target.value })} required /></label>
            <label className="modal-field"><span>Description</span><input className="modal-input" value={renamingApp.description} onChange={(e) => setRenamingApp({ ...renamingApp, description: e.target.value })} /></label>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => { renameApp(renamingApp.id, null); notify("Restored default name"); setRenamingApp(null); }}>Reset</button>
              <button type="button" className="btn" onClick={() => setRenamingApp(null)}>Cancel</button>
              <button type="submit" className="btn primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Menu & OS Modal */}
      {renamingMenu && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setRenamingMenu(null); }}>
          <form className="modal-card" onSubmit={(e) => { e.preventDefault(); updateLayout((cur) => ({ ...cur, plugins: { ...(cur.plugins || DEFAULT_PLUGINS), menuLabel: renamingMenu.label.slice(0, 28), menuBadge: renamingMenu.badge.trim().slice(0, 4) || "✦", osName: renamingMenu.osName.trim().slice(0, 32) || "Galaxy × Lumen" } })); notify("Menu & OS name saved!"); setRenamingMenu(null); }}>
            <h2>Customize Menu &amp; OS Name</h2>
            <label className="modal-field"><span>Taskbar Menu Button Text</span><input className="modal-input" autoFocus value={renamingMenu.label} onChange={(e) => setRenamingMenu({ ...renamingMenu, label: e.target.value })} placeholder="Menu" /></label>
            <label className="modal-field"><span>Menu Emblem / Emoji</span><input className="modal-input" value={renamingMenu.badge} onChange={(e) => setRenamingMenu({ ...renamingMenu, badge: e.target.value })} placeholder="✦" /></label>
            <label className="modal-field"><span>OS Name</span><input className="modal-input" value={renamingMenu.osName} onChange={(e) => setRenamingMenu({ ...renamingMenu, osName: e.target.value })} required /></label>
            <div className="modal-actions"><button type="button" className="btn" onClick={() => setRenamingMenu(null)}>Cancel</button><button type="submit" className="btn primary">Save</button></div>
          </form>
        </div>
      )}

      {/* Add Custom App Modal */}
      {addOpen && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setAddOpen(false); }}>
          <form className="modal-card" onSubmit={submitCustomApp}>
            <h2>Add Custom App</h2>
            <label className="modal-field"><span>Name</span><input className="modal-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="My App" required /></label>
            <label className="modal-field"><span>URL</span><input className="modal-input" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder="https://example.com" required /></label>
            <label className="modal-field"><span>Icon URL (optional)</span><input className="modal-input" value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })} placeholder="https://example.com/icon.png" /></label>
            {error && <p className="modal-error" role="alert">{error}</p>}
            <div className="modal-actions"><button type="button" className="btn" onClick={() => setAddOpen(false)}>Cancel</button><button type="submit" className="btn primary">Add to Menu</button></div>
          </form>
        </div>
      )}

      {/* Lumen / macOS / Minimal Lock Screen */}
      {locked && (
        <div className={`lock-screen lock-${plugins.lockStyle || "lumen"}`} role="dialog" aria-modal="true" onClick={() => setLocked(false)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setLocked(false); }}>
          {plugins.lockStyle === "lumen" ? (
            <div className="lumen-lock-content">
              <img className="lumen-day-wordmark large" src={`/lumen/days/${clock.dayName}.png`} alt={clock.dayName} />
              <div className="lumen-desk-date">{clock.lumenDate}</div>
              <div className="lumen-desk-time large">- {clock.shortTime || clock.time} -</div>
              <span className="lock-hint">Click or press Enter to unlock</span>
            </div>
          ) : plugins.lockStyle === "macos" ? (
            <div className="mac-lock-content">
              <div className="mac-lock-date">{clock.date}</div>
              <div className="mac-lock-time">{clock.time.replace(/\s*(AM|PM)/i, "")}</div>
              <div className="mac-lock-user">
                <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={58} />
                <strong>{profile.username}</strong>
                <button type="button" className="btn primary" onClick={() => setLocked(false)}>Unlock</button>
              </div>
            </div>
          ) : (
            <>
              <p className="eyebrow">{clock.date}</p>
              <h1>{clock.time}</h1>
              <button type="button" className="btn primary" onClick={() => setLocked(false)}>Click to unlock</button>
            </>
          )}
        </div>
      )}

    </main>
  );
}
