import type { GalaxyState } from "./types";
import {
  DEFAULT_PLUGINS,
  VALID_APPLET_IDS,
  VALID_EXTENSION_IDS,
  sanitizeUserCss,
  type AppletId,
  type BootSpeed,
  type BootStyle,
  type DeskletKind,
  type DesktopStyle,
  type ExtensionId,
  type LockStyle,
  type PluginPreferences,
  type UiFontChoice,
  type WindowControlsStyle,
} from "./plugins";
import { DEFAULT_LUX_PROFILE, type LuxProfile } from "./lumen";

export type ParticleMode = "auto" | "none" | "petals" | "rain" | "stars" | "fireflies" | "aurora" | "snow";
export type ColorScheme = "dark" | "light";
export type MenuStyle = "mint" | "launchpad";
export type CursorPack = "system" | "sparkles" | "hearts" | "pawprints" | "bubbles";

export interface AppearancePreferences {
  colorScheme: ColorScheme;
  menuStyle: MenuStyle;
  accent: string;
  glassOpacity: number;
  blur: number;
  radius: number;
  density: "comfortable" | "compact";
  dock: "floating" | "classic";
  animations: boolean;
  desktopIcons: boolean;
  clock24: boolean;
  openBrowserOnBoot: boolean;
  cursorPack: CursorPack;
}

export interface WallpaperPreferences {
  id: string;
  motion: boolean;
  effects: boolean;
  particleMode: ParticleMode;
  dim: number;
  vivid: boolean;
  hdrBoost: number;
  quality: "auto" | "720p" | "1080p" | "4k";
  pauseOnBattery: boolean;
  customVideo: string;
  fallbackVideo?: string;
  gradientCss?: string;
  remoteLabel?: string;
  remoteCredit?: string;
}

export interface DesktopWidget {
  id: string;
  kind: DeskletKind;
  x: number;
  y: number;
  visible: boolean;
}

export interface DesktopLayoutPreferences {
  shortcutPositions: Record<string, { x: number; y: number }>;
  hiddenShortcuts: string[];
  dockOrder: string[];
  hiddenTopbarItems: string[];
  favoriteMenuApps: string[];
  hiddenMenuApps: string[];
  widgets: DesktopWidget[];
  stickyNote: string;
  plugins: PluginPreferences;
}

export const DEFAULT_DOCK_ORDER = [
  "browser",
  "play",
  "pyrite",
  "ripple",
  "ai",
  "chat",
  "terminal",
  "files",
  "wallpapers",
  "apps",
  "settings",
];

export const DEFAULT_MENU_FAVORITES = [
  "browser",
  "play",
  "pyrite",
  "ripple",
  "ai",
  "chat",
  "terminal",
  "wallpapers",
  "apps",
  "plugins",
];

export const DEFAULT_WIDGETS: DesktopWidget[] = [
  { id: "widget-day-cluster", kind: "day-cluster", x: 460, y: 240, visible: false },
  { id: "widget-weather", kind: "weather", x: 960, y: 40, visible: false },
  { id: "widget-clock", kind: "clock", x: 960, y: 190, visible: false },
  { id: "widget-notes", kind: "notes", x: 960, y: 340, visible: false },
  { id: "widget-pomodoro", kind: "pomodoro", x: 680, y: 340, visible: false },
  { id: "widget-system", kind: "system", x: 680, y: 40, visible: false },
  { id: "widget-search", kind: "search", x: 420, y: 40, visible: false },
  { id: "widget-quote", kind: "quote", x: 680, y: 200, visible: false },
  { id: "widget-calc", kind: "calc", x: 420, y: 140, visible: false },
  { id: "widget-bookmarks", kind: "bookmarks", x: 420, y: 310, visible: false },
  { id: "widget-mini-player", kind: "musicmini", x: 700, y: 500, visible: false },
];

export const DEFAULT_DESKTOP_LAYOUT: DesktopLayoutPreferences = {
  shortcutPositions: {},
  hiddenShortcuts: [],
  dockOrder: DEFAULT_DOCK_ORDER,
  hiddenTopbarItems: [],
  favoriteMenuApps: DEFAULT_MENU_FAVORITES,
  hiddenMenuApps: ["lethe", "contrast", "test", "changes", "updates", "links", "geforce"],
  widgets: DEFAULT_WIDGETS,
  stickyNote: "Galaxy × Lumen Notes\n• Switch between Mint, macOS & Lumen in Settings\n• Press Ctrl+K for Spotlight Search\n• Try Ciri AI, Lumen-Play, Weather & Lux Shop!",
  plugins: DEFAULT_PLUGINS,
};

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  colorScheme: "dark",
  menuStyle: "mint",
  accent: "#86efac",
  glassOpacity: 86,
  blur: 18,
  radius: 14,
  density: "comfortable",
  dock: "classic",
  animations: true,
  desktopIcons: false,
  clock24: false,
  openBrowserOnBoot: false,
  cursorPack: "system",
};

export const DEFAULT_WALLPAPER: WallpaperPreferences = {
  id: "aurora",
  motion: true,
  effects: true,
  particleMode: "auto",
  dim: 16,
  vivid: true,
  hdrBoost: 22,
  quality: "auto",
  pauseOnBattery: false,
  customVideo: "",
  fallbackVideo: "",
  gradientCss: "",
  remoteLabel: "Northern Lights",
  remoteCredit: "Cristian Manieri / Pexels",
};

const clamp = (n: unknown, fallback: number, min: number, max: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

const PARTICLE_MODES: ParticleMode[] = ["auto", "none", "petals", "rain", "stars", "fireflies", "aurora", "snow"];
const WIDGET_KINDS = new Set<string>(["clock", "notes", "pomodoro", "system", "search", "quote", "calc", "bookmarks", "weather", "day-cluster"]);
const WINDOW_STYLES = new Set<WindowControlsStyle>(["mint", "macos", "minimal", "sharp"]);
const UI_FONTS = new Set<UiFontChoice>(["default", "system", "modern", "mono", "display"]);
const BOOT_SPEEDS = new Set<BootSpeed>(["fast", "normal", "cinematic"]);
const DESKTOP_STYLES = new Set<DesktopStyle>(["mint", "macos", "lumen"]);
const BOOT_STYLES = new Set<BootStyle>(["fusion", "lumen", "macos", "mint"]);
const LOCK_STYLES = new Set<LockStyle>(["lumen", "macos", "minimal"]);

export function isSafeMediaRef(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value) return true;
  if (value.startsWith("local-video:") || value.startsWith("local-image:")) {
    return /^local-(video|image):[a-f0-9-]{36}$/i.test(value);
  }
  if (/^\/(?!\/)/.test(value)) return value.length <= 2000;
  if (/^https:\/\//i.test(value)) return value.length <= 2000;
  if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(value)) return value.length <= 400_000;
  return false;
}

function isSafeGradient(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value) return true;
  if (value.length > 800) return false;
  if (/url\(|javascript:|expression|;/i.test(value)) return false;
  return /^(radial|linear|conic)-gradient\(/i.test(value.trim());
}

export function normalizeLuxProfile(input: Partial<LuxProfile> | undefined, base = DEFAULT_LUX_PROFILE): LuxProfile {
  const v = input || {};
  const strList = (val: unknown, fallback: string[], max = 100) =>
    Array.isArray(val) ? [...new Set(val.filter((x): x is string => typeof x === "string" && x.length <= 48).slice(0, max))] : fallback;
  const eq = (v.equipped && typeof v.equipped === "object" ? v.equipped : base.equipped) || {};
  const optStr = (val: unknown) => (typeof val === "string" && val.length <= 48 ? val : undefined);
  return {
    username: typeof v.username === "string" ? v.username.slice(0, 32) : base.username,
    avatar: typeof v.avatar === "string" && v.avatar.trim() ? v.avatar.trim().slice(0, 8) : base.avatar,
    status: typeof v.status === "string" ? v.status.slice(0, 60) : base.status,
    balance: clamp(v.balance, base.balance, 0, 1_000_000),
    lastDaily: clamp(v.lastDaily, base.lastDaily, 0, Number.MAX_SAFE_INTEGER),
    owned: strList(v.owned, base.owned, 120),
    redeemed: strList(v.redeemed, base.redeemed, 60),
    equipped: {
      accessory: optStr(eq.accessory),
      effect: optStr(eq.effect),
      tag: optStr(eq.tag),
      color: optStr(eq.color),
      font: optStr(eq.font),
    },
  };
}

export function normalizePlugins(
  input: Partial<PluginPreferences> | undefined,
  base = DEFAULT_PLUGINS
): PluginPreferences {
  const v = input || {};
  const enabledApplets = Array.isArray(v.enabledApplets)
    ? [...new Set(v.enabledApplets.filter((id): id is AppletId => typeof id === "string" && VALID_APPLET_IDS.has(id)))]
    : base.enabledApplets;
  const enabledExtensions = Array.isArray(v.enabledExtensions)
    ? [...new Set(v.enabledExtensions.filter((id): id is ExtensionId => typeof id === "string" && VALID_EXTENSION_IDS.has(id)))]
    : base.enabledExtensions;
  const activeSpices = Array.isArray(v.activeSpices)
    ? [...new Set(v.activeSpices.filter((id): id is string => typeof id === "string" && id.length <= 64).slice(0, 28))]
    : base.activeSpices;
  return {
    desktopStyle: DESKTOP_STYLES.has(v.desktopStyle as DesktopStyle) ? (v.desktopStyle as DesktopStyle) : base.desktopStyle,
    enabledApplets,
    enabledExtensions,
    panelPosition: v.panelPosition === "top" || v.panelPosition === "bottom" ? v.panelPosition : base.panelPosition,
    panelHeight: clamp(v.panelHeight, base.panelHeight, 34, 68),
    panelOpacity: clamp(v.panelOpacity, base.panelOpacity, 0, 100),
    dockMagnify: bool(v.dockMagnify, base.dockMagnify),
    dockSize: clamp(v.dockSize, base.dockSize, 36, 68),
    windowStyle: WINDOW_STYLES.has(v.windowStyle as WindowControlsStyle) ? (v.windowStyle as WindowControlsStyle) : base.windowStyle,
    uiFont: UI_FONTS.has(v.uiFont as UiFontChoice) ? (v.uiFont as UiFontChoice) : base.uiFont,
    fontScale: clamp(v.fontScale, base.fontScale, 85, 120),
    menuLabel: typeof v.menuLabel === "string" ? v.menuLabel.slice(0, 28) : base.menuLabel,
    menuBadge: typeof v.menuBadge === "string" ? v.menuBadge.slice(0, 4) : base.menuBadge,
    osName: typeof v.osName === "string" ? v.osName.slice(0, 32) : base.osName,
    bootGreeting: typeof v.bootGreeting === "string" ? v.bootGreeting.slice(0, 80) : base.bootGreeting,
    bootStyle: BOOT_STYLES.has(v.bootStyle as BootStyle) ? (v.bootStyle as BootStyle) : base.bootStyle,
    bootSound: bool(v.bootSound, base.bootSound),
    showBootSplash: bool(v.showBootSplash, base.showBootSplash),
    showBootLogs: bool(v.showBootLogs, base.showBootLogs),
    autoBootDesktop: bool(v.autoBootDesktop, base.autoBootDesktop),
    bootSpeed: BOOT_SPEEDS.has(v.bootSpeed as BootSpeed) ? (v.bootSpeed as BootSpeed) : base.bootSpeed,
    lockStyle: LOCK_STYLES.has(v.lockStyle as LockStyle) ? (v.lockStyle as LockStyle) : base.lockStyle,
    idleLockMinutes: clamp(v.idleLockMinutes, base.idleLockMinutes, 1, 60),
    turboMode: bool(v.turboMode, base.turboMode),
    disableBlur: bool(v.disableBlur, base.disableBlur),
    disableShadows: bool(v.disableShadows, base.disableShadows),
    opaqueSurfaces: bool(v.opaqueSurfaces, base.opaqueSurfaces),
    gpuAccel: bool(v.gpuAccel, base.gpuAccel),
    fastImages: bool(v.fastImages, base.fastImages),
    disablePan: bool(v.disablePan, base.disablePan),
    pauseOnMaximized: bool(v.pauseOnMaximized, base.pauseOnMaximized),
    pauseOnAnyWindow: bool(v.pauseOnAnyWindow, base.pauseOnAnyWindow),
    lowMemoryMode: bool(v.lowMemoryMode, base.lowMemoryMode),
    hibernateMinimized: bool(v.hibernateMinimized, base.hibernateMinimized),
    wallpaperRate: clamp(v.wallpaperRate, base.wallpaperRate, 0.25, 2),
    activeSpices,
    customCss: typeof v.customCss === "string" ? sanitizeUserCss(v.customCss) : base.customCss,
  };
}

export function normalizeAppearance(
  input: Partial<AppearancePreferences> | undefined,
  base = DEFAULT_APPEARANCE
): AppearancePreferences {
  const v = input || {};
  return {
    colorScheme: v.colorScheme === "light" || v.colorScheme === "dark" ? v.colorScheme : base.colorScheme,
    menuStyle: v.menuStyle === "mint" || v.menuStyle === "launchpad" ? v.menuStyle : base.menuStyle,
    accent: typeof v.accent === "string" && /^#[a-f0-9]{6}$/i.test(v.accent) ? v.accent : base.accent,
    glassOpacity: clamp(v.glassOpacity, base.glassOpacity, 30, 100),
    blur: clamp(v.blur, base.blur, 0, 48),
    radius: clamp(v.radius, base.radius, 0, 28),
    density: v.density === "compact" || v.density === "comfortable" ? v.density : base.density,
    dock: v.dock === "classic" || v.dock === "floating" ? v.dock : base.dock,
    animations: bool(v.animations, base.animations),
    desktopIcons: bool(v.desktopIcons, base.desktopIcons),
    clock24: bool(v.clock24, base.clock24),
    openBrowserOnBoot: bool(v.openBrowserOnBoot, base.openBrowserOnBoot),
    cursorPack: ["system", "sparkles", "hearts", "pawprints", "bubbles"].includes(String(v.cursorPack)) ? v.cursorPack as CursorPack : base.cursorPack,
  };
}

export function normalizeWallpaper(
  input: Partial<WallpaperPreferences> | undefined,
  base = DEFAULT_WALLPAPER
): WallpaperPreferences {
  const v = input || {};
  return {
    id: typeof v.id === "string" && v.id.length > 0 ? v.id.slice(0, 140) : base.id,
    motion: bool(v.motion, base.motion),
    effects: bool(v.effects, base.effects),
    particleMode: PARTICLE_MODES.includes(v.particleMode as ParticleMode)
      ? (v.particleMode as ParticleMode)
      : base.particleMode,
    dim: clamp(v.dim, base.dim, 0, 80),
    vivid: bool(v.vivid, base.vivid),
    hdrBoost: clamp(v.hdrBoost, base.hdrBoost, 0, 100),
    quality: ["auto", "720p", "1080p", "4k"].includes(v.quality || "") ? v.quality! : base.quality,
    pauseOnBattery: bool(v.pauseOnBattery, base.pauseOnBattery),
    customVideo: isSafeMediaRef(v.customVideo) ? v.customVideo : base.customVideo,
    fallbackVideo: isSafeMediaRef(v.fallbackVideo) ? v.fallbackVideo : (base.fallbackVideo || ""),
    gradientCss: isSafeGradient(v.gradientCss) ? v.gradientCss : (base.gradientCss || ""),
    remoteLabel: typeof v.remoteLabel === "string" ? v.remoteLabel.slice(0, 140) : base.remoteLabel || "",
    remoteCredit: typeof v.remoteCredit === "string" ? v.remoteCredit.slice(0, 220) : base.remoteCredit || "",
  };
}

export function normalizeDesktopLayout(
  input: Partial<DesktopLayoutPreferences> | undefined,
  base = DEFAULT_DESKTOP_LAYOUT
): DesktopLayoutPreferences {
  const v = input || {};
  const positions: Record<string, { x: number; y: number }> = { ...base.shortcutPositions };
  if (v.shortcutPositions && typeof v.shortcutPositions === "object") {
    const clean: Record<string, { x: number; y: number }> = {};
    for (const [k, pos] of Object.entries(v.shortcutPositions).slice(0, 120)) {
      if (pos && typeof pos.x === "number" && typeof pos.y === "number" && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
        clean[k.slice(0, 80)] = {
          x: Math.max(0, Math.min(4000, Math.round(pos.x))),
          y: Math.max(0, Math.min(3000, Math.round(pos.y))),
        };
      }
    }
    Object.keys(positions).forEach((k) => delete positions[k]);
    Object.assign(positions, clean);
  }
  const strList = (val: unknown, fallback: string[], max = 60) =>
    Array.isArray(val) ? val.filter((x): x is string => typeof x === "string" && x.length > 0).map((x) => x.slice(0, 80)).slice(0, max) : fallback;

  const mergedMap = new Map<string, DesktopWidget>();
  for (const def of DEFAULT_WIDGETS) mergedMap.set(def.kind, def);
  for (const cur of base.widgets || []) mergedMap.set(cur.kind, cur);
  if (Array.isArray(v.widgets)) {
    for (const w of v.widgets.slice(0, 24)) {
      if (w && typeof w.id === "string" && WIDGET_KINDS.has(w.kind)) {
        mergedMap.set(w.kind, {
          id: w.id.slice(0, 60),
          kind: w.kind,
          x: clamp(w.x, 900, 0, 4000),
          y: clamp(w.y, 48, 8, 3000),
          visible: bool(w.visible, false),
        });
      }
    }
  }

  return {
    shortcutPositions: positions,
    hiddenShortcuts: strList(v.hiddenShortcuts, base.hiddenShortcuts, 120),
    dockOrder: Array.isArray(v.dockOrder) ? strList(v.dockOrder, base.dockOrder, 40) : base.dockOrder,
    hiddenTopbarItems: strList(v.hiddenTopbarItems, base.hiddenTopbarItems, 20),
    favoriteMenuApps: strList(v.favoriteMenuApps, base.favoriteMenuApps, 28),
    hiddenMenuApps: strList(v.hiddenMenuApps, base.hiddenMenuApps, 80),
    widgets: [...mergedMap.values()],
    stickyNote: typeof v.stickyNote === "string" ? v.stickyNote.slice(0, 4000) : base.stickyNote,
    plugins: normalizePlugins(v.plugins, base.plugins || DEFAULT_PLUGINS),
  };
}

export function upgradePreferences(state: Partial<GalaxyState>) {
  return {
    appearance: normalizeAppearance(state.appearance),
    wallpaper: normalizeWallpaper(
      state.wallpaper,
      state.background && state.background !== "/backgrounds/default.webp" && state.background !== "/wallpapers/aurora-4k.webp" && !state.wallpaper
        ? { ...DEFAULT_WALLPAPER, id: "custom" }
        : DEFAULT_WALLPAPER
    ),
    desktopLayout: normalizeDesktopLayout(state.desktopLayout),
    luxProfile: normalizeLuxProfile(state.luxProfile),
    weatherCities: Array.isArray(state.weatherCities)
      ? state.weatherCities.filter((c): c is string => typeof c === "string" && c.trim().length > 0).slice(0, 12)
      : ["New York", "Tokyo", "London"],
    weatherUnit: state.weatherUnit === "C" ? ("C" as const) : ("F" as const),
    quickExitKey: typeof state.quickExitKey === "string" ? state.quickExitKey.slice(0, 1) : "",
    quickExitUrl: typeof state.quickExitUrl === "string" && /^https:\/\//.test(state.quickExitUrl) ? state.quickExitUrl.slice(0, 500) : "https://www.google.com/",
    savedStations: Array.isArray(state.savedStations)
      ? state.savedStations.filter((id): id is string => typeof id === "string").slice(0, 100)
      : [],
    installedStoreApps: Array.isArray(state.installedStoreApps)
      ? [...new Set(state.installedStoreApps.filter((id): id is string => typeof id === "string").slice(0, 160))]
      : [],
    customAppNames:
      state.customAppNames && typeof state.customAppNames === "object"
        ? state.customAppNames
        : {},
    savedLiveUrls: Array.isArray(state.savedLiveUrls)
      ? state.savedLiveUrls.filter((u) => u && typeof u.id === "string" && typeof u.url === "string" && /^https:\/\//.test(u.url)).slice(0, 60)
      : [],
  };
}
