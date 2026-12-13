"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { DEFAULT_STATE } from "@/lib/data";
import type { AppOverride, Bookmark, CustomApp, GalaxyState } from "@/lib/types";
import {
  normalizeAppearance,
  normalizeDesktopLayout,
  normalizeLuxProfile,
  normalizeWallpaper,
  upgradePreferences,
} from "@/lib/preferences";
import { GITHUB_SPICES, sanitizeUserCss } from "@/lib/plugins";
import { repairLegacyWorkers } from "@/lib/connections";
import { saveBootWallpaperHint } from "@/lib/local-media";
import { getWallpaper } from "@/lib/wallpapers";
import { getStartupModeServerSnapshot, isSafeMode, subscribeStartupMode } from "@/lib/startup-mode.js";
import { Icon } from "./icons";
import { CuteCursorLayer } from "./cute-cursor-layer";

const WallpaperStage = dynamic(() => import("./wallpaper-stage").then((module) => module.WallpaperStage), { ssr: false, loading: () => null });

type StatePatch = Partial<GalaxyState> | ((state: GalaxyState) => GalaxyState);

interface GalaxyContextValue {
  state: GalaxyState;
  hydrated: boolean;
  embedded: boolean;
  syncStatus: "syncing" | "saved" | "local";
  lastSavedAt: number;
  update: (patch: StatePatch, options?: { force?: boolean }) => void;
  saveNow: () => Promise<void>;
  notify: (message: string) => void;
  togglePin: (name: string) => void;
  toggleFavorite: (id: string) => void;
  addRecentGame: (id: string) => void;
  addBookmark: (bookmark: Omit<Bookmark, "id">) => void;
  removeBookmark: (id: string) => void;
  addCustomApp: (app: Omit<CustomApp, "id">) => CustomApp;
  removeCustomApp: (id: string) => void;
  installStoreApp: (id: string) => void;
  uninstallStoreApp: (id: string) => void;
  renameApp: (id: string, override: AppOverride | null) => void;
  setBackground: (background: string) => void;
  toggleColorScheme: () => void;
  setWindowActivity: (info: { hasOpen: boolean; hasMaximized: boolean }) => void;
  logLaunch: (appName: string, resource: string, engine?: string) => void;
}

const GalaxyContext = createContext<GalaxyContextValue | null>(null);
const STORAGE_KEY = "galaxy_v7_state";
const BACKUP_KEY = "galaxy_v7_state_backup";
const VISITOR_KEY = "galaxy_visitor_id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing && UUID_RE.test(existing)) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    return "";
  }
}

function writeLocalSafe(next: GalaxyState): boolean {
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(BACKUP_KEY, serialized);
    // Keep lightweight boot-screen wallpaper pointer fresh for instant first-frame boot
    const localWp = getWallpaper(next.wallpaper.id);
    const poster = localWp
      ? localWp.preview || localWp.poster
      : next.background.startsWith("local-image:")
        ? next.background
        : next.background;
    const video = localWp?.video1080 || (next.wallpaper.id === "custom-video" ? next.wallpaper.customVideo : "");
    const label = localWp?.name || next.wallpaper.remoteLabel || "Custom Wallpaper";
    saveBootWallpaperHint({ id: next.wallpaper.id, poster, video, label });
    return true;
  } catch {
    return false;
  }
}

function readLocalSafe(): Partial<GalaxyState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GalaxyState>;
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  try {
    const fallback = localStorage.getItem(BACKUP_KEY);
    if (fallback) return JSON.parse(fallback) as Partial<GalaxyState>;
  } catch {}
  return null;
}

function mergeState(base: GalaxyState, incoming: Partial<GalaxyState>): GalaxyState {
  const next = { ...base, ...incoming };
  for (const key of [
    "pinnedApps",
    "favoriteGames",
    "recentGames",
    "bookmarks",
    "recentBackgrounds",
    "customApps",
    "savedStations",
    "installedStoreApps",
    "savedStoreApps",
    "savedGitHubRepos",
    "savedLiveUrls",
    "weatherCities",
  ] as const) {
    if (!Array.isArray(next[key])) Object.assign(next, { [key]: base[key] });
  }
  next.savedStoreApps = [...new Set(next.savedStoreApps.filter((id): id is string => typeof id === "string" && /^[\w-]{1,100}$/.test(id)))].slice(0, 300);
  next.savedGitHubRepos = [...new Set(next.savedGitHubRepos.filter((repo): repo is string => typeof repo === "string" && /^[A-Za-z0-9_.-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(repo)))].slice(0, 200);
  if (!next.customAppNames || typeof next.customAppNames !== "object" || Array.isArray(next.customAppNames)) {
    next.customAppNames = base.customAppNames || {};
  }
  return {
    ...next,
    savedAt: typeof incoming.savedAt === "number" && Number.isFinite(incoming.savedAt) ? incoming.savedAt : base.savedAt || 0,
    appearance: normalizeAppearance(incoming.appearance, base.appearance),
    wallpaper: normalizeWallpaper(incoming.wallpaper, base.wallpaper),
    desktopLayout: normalizeDesktopLayout(incoming.desktopLayout, base.desktopLayout),
    luxProfile: normalizeLuxProfile(incoming.luxProfile, base.luxProfile),
  };
}

export function GalaxyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GalaxyState>(DEFAULT_STATE);
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  const safeModeRoute = useSyncExternalStore(subscribeStartupMode, isSafeMode, getStartupModeServerSnapshot);
  const [syncStatus, setSyncStatus] = useState<"syncing" | "saved" | "local">("saved");
  const [toast, setToast] = useState("");
  const [winActivity, setWinActivity] = useState({ hasOpen: false, hasMaximized: false });

  const stateRef = useRef(state);
  const visitorRef = useRef("");
  const dirty = useRef(false);
  const forceNext = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const pending = useRef<Partial<GalaxyState>>({});
  const saving = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persistRef = useRef<(explicitState?: GalaxyState, force?: boolean) => Promise<void>>(async () => {});
  const storagePersistenceRequested = useRef(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const persist = useCallback(async (explicitState?: GalaxyState, force = false) => {
    if (saving.current && !explicitState) return;
    const hasPending = Object.keys(pending.current).length > 0;
    if (!hasPending && !explicitState) return;

    saving.current = true;
    const patch = explicitState ? { ...explicitState } : { ...pending.current };
    const useForce = force || forceNext.current;
    if (!explicitState) pending.current = {};
    forceNext.current = false;
    setSyncStatus("syncing");

    const vid = visitorRef.current || getOrCreateVisitorId();
    visitorRef.current = vid;
    let succeeded = false;

    try {
      const body = JSON.stringify({ patch, force: useForce });
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (vid) headers["x-galaxy-visitor"] = vid;
      const response = await fetch("/api/state", {
        method: "PUT",
        headers,
        body,
        keepalive: body.length < 60000,
      });
      if (!response.ok) throw new Error("Sync unavailable");
      const resData = (await response.json().catch(() => null)) as { visitorId?: string } | null;
      if (resData?.visitorId && UUID_RE.test(resData.visitorId)) {
        visitorRef.current = resData.visitorId;
        try { localStorage.setItem(VISITOR_KEY, resData.visitorId); } catch {}
      }
      succeeded = true;
      setSyncStatus("saved");
    } catch {
      pending.current = { ...patch, ...pending.current };
      setSyncStatus("local");
    } finally {
      saving.current = false;
      if (Object.keys(pending.current).length > 0 && !explicitState) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => { void persistRef.current(); }, succeeded ? 150 : 5000);
      }
    }
  }, []);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  useEffect(() => {
    if (!hydrated || storagePersistenceRequested.current || !navigator.storage?.persist) return;
    storagePersistenceRequested.current = true;
    void navigator.storage.persist().catch(() => false);
  }, [hydrated]);

  const saveNow = useCallback(async () => {
    const stamped: GalaxyState = { ...stateRef.current, savedAt: Date.now() };
    stateRef.current = stamped;
    setState(stamped);
    writeLocalSafe(stamped);
    pending.current = {};
    await persist(stamped, true);
  }, [persist]);

  const update = useCallback(
    (patch: StatePatch, options?: { force?: boolean }) => {
      dirty.current = true;
      const current = stateRef.current;
      const candidate = typeof patch === "function" ? patch(current) : patch;
      const changed: Partial<GalaxyState> = {};
      for (const key of Object.keys(candidate) as (keyof GalaxyState)[]) {
        if (key === "savedAt") continue;
        if (JSON.stringify(current[key]) !== JSON.stringify(candidate[key])) {
          Object.assign(changed, { [key]: candidate[key] });
        }
      }
      if (!Object.keys(changed).length && !options?.force) return;

      const now = Math.max(Date.now(), (current.savedAt || 0) + 1);
      changed.savedAt = now;
      if (options?.force) forceNext.current = true;

      const next = mergeState(current, changed);
      stateRef.current = next;
      setState(next);

      // Synchronous durable localStorage save so reloading 1ms later NEVER loses changes
      if (!writeLocalSafe(next)) setSyncStatus("local");

      // Sync to sibling tabs & parent desktop window immediately
      try { channel.current?.postMessage({ patch: changed, savedAt: now }); } catch {}
      try {
        if (window.parent !== window) {
          window.parent.postMessage({ type: "galaxy-state-sync", patch: changed, savedAt: now }, location.origin);
        }
      } catch {}

      pending.current = { ...pending.current, ...changed, savedAt: now };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => { void persist(); }, 120);
    },
    [persist]
  );

  useEffect(() => {
    let cancelled = false;
    const vid = getOrCreateVisitorId();
    visitorRef.current = vid;

    const hydrate = async () => {
      await Promise.resolve();
      let inside = new URLSearchParams(location.search).get("embedded") === "1";
      if (!inside && window.parent !== window) {
        try {
          inside =
            window.parent.location.origin === location.origin &&
            Boolean(window.parent.document.querySelector(".os-shell, .mint-desktop, .desktop-v2, .browser"));
        } catch {
          // External preview frame is NOT an embedded Galaxy app window
        }
      }
      setEmbedded(inside);
      document.documentElement.dataset.embedded = String(inside);

      // 1. Load local state immediately — NEVER overwrite it with a fresh/older server row!
      let localMerged: GalaxyState | null = null;
      const localRaw = readLocalSafe();
      if (localRaw && !dirty.current) {
        localMerged = mergeState(DEFAULT_STATE, { ...localRaw, ...upgradePreferences(localRaw) });
        // If user had legacy local state without savedAt, give it a small positive timestamp so default server rows don't wipe it
        if (!localMerged.savedAt) {
          const hasUserChanges =
            localRaw.background !== undefined ||
            localRaw.wallpaper !== undefined ||
            (Array.isArray(localRaw.customApps) && localRaw.customApps.length > 0) ||
            (Array.isArray(localRaw.favoriteGames) && localRaw.favoriteGames.length > 0) ||
            (Array.isArray(localRaw.bookmarks) && localRaw.bookmarks.length > 0);
          if (hasUserChanges) localMerged.savedAt = 1;
        }
        stateRef.current = localMerged;
        setState(localMerged);
      }

      // 2. Reconcile with PostgreSQL using monotonic savedAt timestamps
      try {
        const headers: Record<string, string> = {};
        if (vid) headers["x-galaxy-visitor"] = vid;
        const response = await fetch("/api/state", { cache: "no-store", headers });
        const data = await response.json();
        if (cancelled) return;

        if (data?.visitorId && UUID_RE.test(data.visitorId)) {
          visitorRef.current = data.visitorId;
          try { localStorage.setItem(VISITOR_KEY, data.visitorId); } catch {}
        }

        if (response.ok && data.state && !dirty.current) {
          const serverTs = typeof data.state.savedAt === "number" ? data.state.savedAt : 0;
          const localTs = localMerged?.savedAt || 0;
          const serverIsFreshDefault = Boolean(data.isNew) || serverTs === 0;

          if (localMerged && localTs > 0 && (serverIsFreshDefault || localTs > serverTs)) {
            // Local is newer (or server issued a fresh default row) -> push local UP to server so it never resets!
            const stamped = { ...localMerged, savedAt: localTs === 1 ? Date.now() : localTs };
            stateRef.current = stamped;
            writeLocalSafe(stamped);
            void persist(stamped, true);
          } else if (serverTs > localTs && !serverIsFreshDefault) {
            // Server has a strictly newer saved snapshot -> adopt it
            const next = mergeState(DEFAULT_STATE, { ...data.state, ...upgradePreferences(data.state) });
            stateRef.current = next;
            setState(next);
            writeLocalSafe(next);
          }
        } else if (!response.ok) {
          setSyncStatus("local");
        }

        if (!inside) {
          fetch("/api/visit", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(visitorRef.current ? { "x-galaxy-visitor": visitorRef.current } : {}) },
            body: JSON.stringify({ path: location.pathname }),
          }).catch(() => {});
        }
      } catch {
        setSyncStatus("local");
      }

      if (!cancelled) setHydrated(true);
      void repairLegacyWorkers().catch(() => {});
    };

    void hydrate();

    const receive = (patch: Partial<GalaxyState>, incomingTs?: number) => {
      const curTs = stateRef.current.savedAt || 0;
      const ts = typeof incomingTs === "number" ? incomingTs : typeof patch.savedAt === "number" ? patch.savedAt : 0;
      if (ts > 0 && curTs > 0 && ts < curTs) return;
      const next = mergeState(stateRef.current, patch);
      stateRef.current = next;
      setState(next);
    };

    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("galaxy-live-preferences");
      channel.current.onmessage = (event) => {
        if (event.data?.patch) receive(event.data.patch, event.data.savedAt);
      };
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin) return;
      if (event.data?.type === "galaxy-state-sync" && event.data?.patch) {
        receive(event.data.patch, event.data.savedAt);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as Partial<GalaxyState>;
          receive(parsed, parsed.savedAt);
        } catch {}
      }
    };

    const flushBeacon = () => {
      if (!Object.keys(pending.current).length) return;
      const patch = pending.current;
      const id = visitorRef.current;
      const payload = JSON.stringify({ patch });
      if (typeof navigator !== "undefined" && navigator.sendBeacon && payload.length < 60000) {
        const url = id ? `/api/state?vid=${encodeURIComponent(id)}` : "/api/state";
        const sent = navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
        if (sent) { pending.current = {}; return; }
      }
      void persist();
    };

    const onVis = () => { if (document.hidden) flushBeacon(); };
    const onOnline = () => { if (Object.keys(pending.current).length) void persist(); };

    window.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", flushBeacon);
    window.addEventListener("beforeunload", flushBeacon);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);

    return () => {
      cancelled = true;
      channel.current?.close();
      window.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", flushBeacon);
      window.removeEventListener("beforeunload", flushBeacon);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [persist]);

  // Apply CSS variables, data attributes, speed tweaks, and active GitHub Spices / custom CSS
  useEffect(() => {
    const root = document.documentElement;
    const plugins = state.desktopLayout?.plugins;
    const turbo = Boolean(plugins?.turboMode);
    const noBlur = turbo || Boolean(plugins?.disableBlur) || state.appearance.blur === 0;
    const noShadows = turbo || Boolean(plugins?.disableShadows);
    const opaque = turbo || Boolean(plugins?.opaqueSurfaces);

    root.dataset.theme = state.theme;
    root.dataset.scheme = state.appearance.colorScheme || "dark";
    root.dataset.cursorPack = state.appearance.cursorPack || "system";
    root.dataset.density = state.appearance.density;
    root.dataset.motion = turbo || !state.appearance.animations ? "reduced" : "full";
    root.dataset.blur = noBlur ? "off" : "on";
    root.dataset.shadows = noShadows ? "off" : "on";
    root.dataset.opaque = opaque ? "on" : "off";
    root.dataset.turbo = turbo ? "on" : "off";
    root.dataset.gpu = plugins?.gpuAccel === false ? "off" : "on";
    root.dataset.fastImg = plugins?.fastImages ? "on" : "off";
    root.dataset.windowStyle = plugins?.desktopStyle === "macos" ? "macos" : (plugins?.windowStyle || "mint");
    root.dataset.desktopStyle = plugins?.desktopStyle || "mint";
    root.dataset.font = plugins?.uiFont || "default";

    root.style.setProperty("--accent", state.appearance.accent);
    root.style.setProperty("--glass-opacity", opaque ? "1" : String(state.appearance.glassOpacity / 100));
    root.style.setProperty("--ui-blur", noBlur ? "0px" : `${state.appearance.blur}px`);
    root.style.setProperty("--ui-radius", `${state.appearance.radius}px`);
    root.style.setProperty("--font-scale", `${(plugins?.fontScale || 100) / 100}`);

    // Inject active GitHub Spice stylesheets + sanitized user custom CSS
    const activeIds = plugins?.activeSpices || [];
    const spiceCss = activeIds
      .map((id) => GITHUB_SPICES.find((sp) => sp.id === id)?.css || "")
      .filter(Boolean)
      .join("\n");
    const combinedCss = [spiceCss, sanitizeUserCss(plugins?.customCss || "")].filter(Boolean).join("\n");
    let styleTag = document.getElementById("galaxy-user-css") as HTMLStyleElement | null;
    if (combinedCss) {
      if (!styleTag) {
        styleTag = document.createElement("style");
        styleTag.id = "galaxy-user-css";
        document.head.appendChild(styleTag);
      }
      if (styleTag.textContent !== combinedCss) styleTag.textContent = combinedCss;
    } else if (styleTag) {
      styleTag.remove();
    }

    document.title = state.tabName || plugins?.osName || "GalaxyOS";
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = state.tabIcon || "/assets/icons/earth.png";
  }, [state.theme, state.appearance, state.desktopLayout?.plugins, state.tabName, state.tabIcon, pathname]);

  useEffect(() => {
    if (!state.antiClose || embedded) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [state.antiClose, embedded]);

  // Optional user-configured quick-exit shortcut key (ignores typing inside inputs)
  useEffect(() => {
    const key = (state.quickExitKey || "").trim().toLowerCase();
    if (!key || embedded) return;
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement | null)?.isContentEditable) return;
      if (e.key.toLowerCase() === key && !e.ctrlKey && !e.metaKey && !e.altKey) {
        window.location.replace(state.quickExitUrl || "https://www.google.com/");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [embedded, state.quickExitKey, state.quickExitUrl]);

  useEffect(() => {
    const handler = (event: Event) => notify(String((event as CustomEvent).detail || "Media playback is unavailable."));
    window.addEventListener("galaxy-media-error", handler);
    return () => window.removeEventListener("galaxy-media-error", handler);
  }, [notify]);

  const togglePin = useCallback((name: string) => update((s) => ({ ...s, pinnedApps: s.pinnedApps.includes(name) ? s.pinnedApps.filter((n) => n !== name) : [...s.pinnedApps, name] })), [update]);
  const toggleFavorite = useCallback((id: string) => update((s) => ({ ...s, favoriteGames: s.favoriteGames.includes(id) ? s.favoriteGames.filter((n) => n !== id) : [...s.favoriteGames, id] })), [update]);
  const addRecentGame = useCallback((id: string) => update((s) => ({ ...s, recentGames: [id, ...s.recentGames.filter((n) => n !== id)].slice(0, 30) })), [update]);
  const addBookmark = useCallback((bookmark: Omit<Bookmark, "id">) => update((s) => ({ ...s, bookmarks: [...s.bookmarks.filter((b) => b.url !== bookmark.url), { ...bookmark, id: crypto.randomUUID() }] })), [update]);
  const removeBookmark = useCallback((id: string) => update((s) => ({ ...s, bookmarks: s.bookmarks.filter((b) => b.id !== id) })), [update]);
  const addCustomApp = useCallback((app: Omit<CustomApp, "id">) => {
    const created: CustomApp = { ...app, id: `custom-${crypto.randomUUID().slice(0, 8)}` };
    update((s) => ({ ...s, customApps: [...s.customApps, created] }));
    return created;
  }, [update]);
  const removeCustomApp = useCallback((id: string) => update((s) => ({ ...s, customApps: s.customApps.filter((a) => a.id !== id) })), [update]);
  const installStoreApp = useCallback((id: string) => update((s) => ({ ...s, installedStoreApps: [...new Set([...(s.installedStoreApps || []), id])] })), [update]);
  const uninstallStoreApp = useCallback((id: string) => update((s) => ({ ...s, installedStoreApps: (s.installedStoreApps || []).filter((x) => x !== id) })), [update]);
  const renameApp = useCallback((id: string, override: AppOverride | null) => {
    update((s) => {
      const next = { ...(s.customAppNames || {}) };
      if (!override || (!override.name && override.description === undefined && !override.category && !override.icon && !override.color)) {
        delete next[id];
      } else {
        next[id] = {
          ...(next[id] || {}),
          ...override,
          name: override.name ? override.name.slice(0, 48) : undefined,
        };
      }
      return { ...s, customAppNames: next };
    });
  }, [update]);
  const setBackground = useCallback((background: string) => update((s) => ({ ...s, background, wallpaper: { ...s.wallpaper, id: "custom", customVideo: "", fallbackVideo: "", remoteLabel: "", remoteCredit: "" }, recentBackgrounds: [background, ...s.recentBackgrounds.filter((b) => b !== background)].slice(0, 3) })), [update]);
  const toggleColorScheme = useCallback(() => update((s) => ({ ...s, appearance: { ...s.appearance, colorScheme: s.appearance.colorScheme === "light" ? "dark" : "light" } })), [update]);
  const setWindowActivity = useCallback((info: { hasOpen: boolean; hasMaximized: boolean }) => {
    setWinActivity((prev) => (prev.hasOpen === info.hasOpen && prev.hasMaximized === info.hasMaximized ? prev : info));
  }, []);
  const logLaunch = useCallback((appName: string, resource: string, engine?: string) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (visitorRef.current) headers["x-galaxy-visitor"] = visitorRef.current;
    fetch("/api/launch", { method: "POST", headers, body: JSON.stringify({ appName, resource, engine }) }).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      state,
      hydrated,
      embedded,
      syncStatus,
      lastSavedAt: state.savedAt || 0,
      update,
      saveNow,
      notify,
      togglePin,
      toggleFavorite,
      addRecentGame,
      addBookmark,
      removeBookmark,
      addCustomApp,
      removeCustomApp,
      installStoreApp,
      uninstallStoreApp,
      renameApp,
      setBackground,
      toggleColorScheme,
      setWindowActivity,
      logLaunch,
    }),
    [state, hydrated, embedded, syncStatus, update, saveNow, notify, togglePin, toggleFavorite, addRecentGame, addBookmark, removeBookmark, addCustomApp, removeCustomApp, installStoreApp, uninstallStoreApp, renameApp, setBackground, toggleColorScheme, setWindowActivity, logLaunch]
  );

  const plugins = state.desktopLayout?.plugins;

  return (
    <GalaxyContext.Provider value={value}>
      {pathname !== "/" && !safeModeRoute && <WallpaperStage
        preferences={state.wallpaper}
        background={state.background}
        embedded={embedded}
        playbackRate={plugins?.wallpaperRate ?? 1}
        disablePan={Boolean(plugins?.disablePan || plugins?.turboMode)}
        forcePause={
          Boolean(plugins?.pauseOnMaximized && winActivity.hasMaximized) ||
          Boolean(plugins?.pauseOnAnyWindow && winActivity.hasOpen)
        }
      />}
      <CuteCursorLayer pack={state.appearance.cursorPack || "system"} reducedMotion={!state.appearance.animations || Boolean(plugins?.turboMode)} />
      <div id="main-content" tabIndex={-1}>{children}</div>
      <div className={`galaxy-toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        <Icon name="info" size={16} />
        <span>{toast}</span>
      </div>
    </GalaxyContext.Provider>
  );
}

export function useGalaxy() {
  const context = useContext(GalaxyContext);
  if (!context) throw new Error("useGalaxy must be used inside GalaxyProvider");
  return context;
}
