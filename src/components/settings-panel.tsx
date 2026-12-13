"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DEFAULT_STATE, TAB_PRESETS, THEMES } from "@/lib/data";
import { DEFAULT_LUX_PROFILE } from "@/lib/lumen";
import {
  DEFAULT_PLUGINS,
  DESKTOP_PROFILES,
  type BootSpeed,
  type DesktopStyle,
  type LockStyle,
  type PluginPreferences,
  type UiFontChoice,
  type WindowControlsStyle,
} from "@/lib/plugins";
import { DEFAULT_DESKTOP_LAYOUT } from "@/lib/preferences";
import { repairLegacyWorkers } from "@/lib/connections";
import type { SearchEngine } from "@/lib/types";
import { useGalaxy } from "./galaxy-provider";
import { AppearanceSettings, PreferenceSwitch } from "./appearance-settings";
import { WallpaperStudio } from "./wallpaper-studio";
import { PluginsManager } from "./plugins-manager";
import { LuxAvatar, LuxName } from "./lux-avatar";
import { Icon, type IconName } from "./icons";
import { SiteHeader } from "./site-header";

type Tab =
  | "style"
  | "appearance"
  | "dock"
  | "background"
  | "themes"
  | "plugins"
  | "boot"
  | "profile"
  | "preferences"
  | "proxy"
  | "data"
  | "about";

const TABS: { id: Tab; label: string; icon: IconName; group: string; keywords: string }[] = [
  { id: "style", label: "Desktop Style", icon: "monitor", group: "Desktop", keywords: "macos mint lumen cinnamon sequoia layout preset profile" },
  { id: "appearance", label: "Appearance", icon: "sliders", group: "Desktop", keywords: "dark light accent blur opacity radius density font animations" },
  { id: "dock", label: "Dock & Panel", icon: "layout", group: "Desktop", keywords: "taskbar dock magnify size position height auto-hide menu button" },
  { id: "background", label: "Wallpapers", icon: "image", group: "Desktop", keywords: "live wallpaper desktophut gradient snow particles upload gif" },
  { id: "themes", label: "Color Themes", icon: "palette", group: "Desktop", keywords: "palette color glass crimson emerald violet" },
  { id: "plugins", label: "Plugins & Tweaks", icon: "puzzle", group: "Features", keywords: "applets desklets extensions github spices fps turbo speed css rename" },
  { id: "boot", label: "Boot & Lock", icon: "power", group: "Features", keywords: "boot splash chime sound starfield lock screen idle timer" },
  { id: "profile", label: "Profile & Lux", icon: "user", group: "Features", keywords: "username avatar lux shop badge tag status" },
  { id: "preferences", label: "Browser & Tabs", icon: "browser", group: "System", keywords: "search engine cloak tab title icon blank blob quick exit panic" },
  { id: "proxy", label: "Connections", icon: "shield", group: "System", keywords: "health pyrite ripple database service worker repair" },
  { id: "data", label: "Backup & Data", icon: "database", group: "System", keywords: "export import reset save sync json" },
  { id: "about", label: "About & FAQ", icon: "info", group: "System", keywords: "version credits discord faq help shortcuts" },
];

const BACKUP_LOCAL_KEYS = new Set([
  "omen_tasks_v1", "omen_tasks_v1_backup", "galaxy_vfs_v1", "galaxy_webterm_history_v1",
  "omen_plugins_v1", "omen_first_party_plugins_v1", "omen_recent_apps_v1",
]);
const isBackupLocalKey = (key: string) => BACKUP_LOCAL_KEYS.has(key) || /^omen_workspace_v1_(notes|tasks|clock|calculator|json|markdown|diff)(?:_backup)?$/.test(key) || /^sglr\.best\.[a-z0-9-]{1,40}$/.test(key);

const STYLE_CARDS: Array<{
  id: DesktopStyle;
  name: string;
  badge: string;
  desc: string;
  accent: string;
  features: string[];
}> = [
  {
    id: "mint",
    name: "Linux Mint",
    badge: "Minimal",
    desc: "Clean single-button bottom taskbar with the 3-column Cinnamon Menu and zero clutter.",
    accent: "#86efac",
    features: ["1-button taskbar", "3-col Mint Menu", "20 optional applets"],
  },
  {
    id: "macos",
    name: "macOS Sequoia",
    badge: "New",
    desc: "Translucent top menu bar, magnifying bottom dock, traffic-light buttons, Spotlight & Launchpad.",
    accent: "#60a5fa",
    features: ["Top menu bar", "Magnifying dock", "Traffic lights + Spotlight"],
  },
  {
    id: "lumen",
    name: "Lumen-OS Fusion",
    badge: "Combined",
    desc: "Your Lumen-OS aesthetic: centered day wordmark, floating pill dock & right Quick-Access sidebar.",
    accent: "#818cf8",
    features: ["Day wordmark HUD", "Right sidebar", "Floating pill dock"],
  },
];

const DOCK_CANDIDATES = [
  { id: "browser", label: "Browser" },
  { id: "play", label: "Lumen-Play" },
  { id: "pyrite", label: "Pyrite Movies" },
  { id: "ripple", label: "Ripple Audio" },
  { id: "ai", label: "Ciri & AI Hub" },
  { id: "chat", label: "Lumen Chat" },
  { id: "shop", label: "Lux Shop" },
  { id: "weather", label: "Weather" },
  { id: "terminal", label: "Terminal" },
  { id: "files", label: "Files" },
  { id: "books", label: "Game Library" },
  { id: "wallpapers", label: "Wallpapers" },
  { id: "apps", label: "App Store" },
  { id: "plugins", label: "Plugins & Tweaks" },
  { id: "tools", label: "Utilities" },
  { id: "settings", label: "Settings" },
];

const CREDITS = [
  { label: "GalaxyV7 Source", url: "https://gitlab.com/Hydra.Network/galaxy/galaxyv7" },
  { label: "Lumen (ModernCentral)", url: "https://moderncentral.b-cdn.net" },
  { label: "Galaxy Discord", url: "https://tinyurl.com/galaxyiscool" },
  { label: "Lumen Discord", url: "https://discord.gg/bQCRJgtC74" },
  { label: "DesktopHut Live Wallpapers", url: "https://www.desktophut.com/" },
  { label: "Open-Meteo Weather API", url: "https://open-meteo.com/" },
  { label: "SomaFM Independent Radio", url: "https://somafm.com/" },
  { label: "Pexels 4K Nature Video", url: "https://www.pexels.com/" },
];

export function SettingsPanel({ initialTab = "style" }: { initialTab?: string }) {
  const { state, update, saveNow, notify, syncStatus } = useGalaxy();
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initialTab) ? (initialTab as Tab) : "style");
  const [navSearch, setNavSearch] = useState("");
  const [status, setStatus] = useState("");
  const [checking, setChecking] = useState(false);
  const [services, setServices] = useState<{ name: string; ok: boolean; detail: string }[]>([]);
  const [reset, setReset] = useState(false);

  const layout = state.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
  const plugins = layout.plugins || DEFAULT_PLUGINS;
  const profile = state.luxProfile || DEFAULT_LUX_PROFILE;

  const patchPlugins = (patch: Partial<PluginPreferences>) => {
    update((s) => {
      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curP = curL.plugins || DEFAULT_PLUGINS;
      return { ...s, desktopLayout: { ...curL, plugins: { ...curP, ...patch } } };
    });
  };

  const applyDesktopStyle = (style: DesktopStyle) => {
    update((s) => {
      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curP = curL.plugins || DEFAULT_PLUGINS;
      const ext = new Set(curP.enabledExtensions);
      if (style === "macos") {
        ext.add("ext-dock-magnify");
        ext.add("ext-center-titles");
        ext.add("ext-spring-windows");
        ext.delete("ext-lumen-sidebar");
        ext.delete("ext-desktop-day");
      } else if (style === "lumen") {
        ext.add("ext-lumen-sidebar");
        ext.add("ext-desktop-day");
        ext.add("ext-dock-magnify");
        ext.add("ext-spring-windows");
      } else {
        ext.delete("ext-lumen-sidebar");
        ext.delete("ext-desktop-day");
      }
      return {
        ...s,
        appearance: {
          ...s.appearance,
          accent: style === "macos" ? "#60a5fa" : style === "lumen" ? "#818cf8" : "#86efac",
          dock: style === "mint" ? "classic" : "floating",
          radius: style === "mint" ? 12 : 16,
          blur: style === "macos" ? 24 : s.appearance.blur,
        },
        desktopLayout: {
          ...curL,
          plugins: {
            ...curP,
            desktopStyle: style,
            windowStyle: style === "macos" ? "macos" : style === "lumen" ? "minimal" : "mint",
            lockStyle: style === "macos" ? "macos" : "lumen",
            bootStyle: style === "macos" ? "macos" : style === "lumen" ? "lumen" : "fusion",
            dockMagnify: style !== "mint",
            enabledExtensions: [...ext],
          },
        },
      };
    });
    notify(`Switched desktop style to ${style === "macos" ? "macOS Sequoia" : style === "lumen" ? "Lumen-OS Fusion" : "Linux Mint"}!`);
  };

  const toggleDockApp = (id: string) => {
    update((s) => {
      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const exists = curL.dockOrder.includes(id);
      return {
        ...s,
        desktopLayout: {
          ...curL,
          dockOrder: exists ? curL.dockOrder.filter((x) => x !== id) : [...curL.dockOrder, id],
        },
      };
    });
  };

  const launchWindow = (blob = false) => {
    let target = "about:blank";
    if (blob) {
      const markup = `<!doctype html><html><head><title>${(state.tabName || "Galaxy × Lumen").replace(/[<>&]/g, "")}</title><style>html,body,iframe{width:100%;height:100%;margin:0;border:0;overflow:hidden;background:#0b1020}</style></head><body><iframe title="Desktop" src="${location.origin}/os" allow="autoplay;fullscreen"></iframe></body></html>`;
      target = URL.createObjectURL(new Blob([markup], { type: "text/html" }));
    }
    const opened = window.open(target, "_blank");
    if (!opened) { notify("Popup blocked. Allow popups to open a separate window."); return; }
    if (blob) { setTimeout(() => URL.revokeObjectURL(target), 60000); return; }
    opened.document.title = state.tabName;
    const icon = opened.document.createElement("link");
    icon.rel = "icon";
    icon.href = state.tabIcon;
    opened.document.head.appendChild(icon);
    opened.document.body.style.cssText = "margin:0;width:100vw;height:100vh;background:#0b1020;overflow:hidden";
    const iframe = opened.document.createElement("iframe");
    iframe.src = `${location.origin}/os`;
    iframe.title = "Galaxy × Lumen Desktop";
    iframe.allow = "autoplay;fullscreen";
    iframe.style.cssText = "width:100%;height:100%;border:0";
    opened.document.body.appendChild(iframe);
  };

  const checkConnections = async () => {
    setChecking(true);
    try {
      const response = await fetch("/api/connections", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setServices(data.services);
    } catch {
      notify("Could not reach connection check.");
    } finally {
      setChecking(false);
    }
  };

  const repair = async () => {
    setChecking(true);
    try {
      const count = await repairLegacyWorkers();
      notify(count ? `Removed ${count} legacy service worker(s).` : "Clean — no stale service workers found.");
    } catch {
      notify("Service worker inspection unavailable.");
    } finally {
      setChecking(false);
    }
  };

  const exportData = () => {
    const localData: Record<string, string> = {};
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key || !isBackupLocalKey(key)) continue;
        const value = localStorage.getItem(key);
        if (value !== null) localData[key] = value;
      }
    } catch { setStatus("Some browser-only app data could not be read for this backup."); }
    const blob = new Blob([JSON.stringify({ format: "galaxy-lumen-v12", version: 12, exportedAt: new Date().toISOString(), state, localData }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `galaxy-lumen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Backup downloaded.");
    notify("Backup exported!");
  };

  const importData = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = parsed.state || parsed;
      if (!incoming || typeof incoming !== "object" || (!("theme" in incoming) && !("bookmarks" in incoming) && !("appearance" in incoming))) {
        throw new Error();
      }
      const localEntries = parsed.localData && typeof parsed.localData === "object" && !Array.isArray(parsed.localData)
        ? Object.entries(parsed.localData as Record<string, unknown>).filter((entry): entry is [string, string] => isBackupLocalKey(entry[0]) && typeof entry[1] === "string" && (!entry[0].startsWith("sglr.best.") || /^\d{1,12}$/.test(entry[1])))
        : [];
      const totalBytes = localEntries.reduce((total, [, value]) => total + value.length, 0);
      if (localEntries.some(([, value]) => value.length > 5_000_000) || totalBytes > 20_000_000) throw new Error("Backup app data is too large.");
      for (const [key, value] of localEntries) localStorage.setItem(key, value);
      update((s) => ({ ...s, ...incoming, savedAt: Date.now() }), { force: true });
      const restoredItems = localEntries.length;
      setStatus(`Backup restored and synced${restoredItems ? ` · ${restoredItems} local app data records restored` : ""}.`);
      notify("Backup restored!");
    } catch {
      setStatus("That file isn't a valid Galaxy × Lumen backup.");
    }
  };

  const visibleTabs = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return TABS;
    return TABS.filter((t) => `${t.label} ${t.group} ${t.keywords}`.toLowerCase().includes(q));
  }, [navSearch]);

  const groups = ["Desktop", "Features", "System"];

  return (
    <>
      <SiteHeader />
      <main className="page page-wide">
        <div className="settings-layout settings-v11">
          <aside className="settings-nav settings-nav-v11" aria-label="Settings sections">
            <button type="button" className="settings-profile-head" onClick={() => setTab("profile")}>
              <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={36} />
              <div style={{ minWidth: 0, textAlign: "left" }}>
                <strong style={{ display: "block", fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile.username}</strong>
                <small style={{ fontSize: 10, color: "var(--subtle)" }}>✦ {profile.balance} Lux · {syncStatus}</small>
              </div>
            </button>
            <label className="search-box settings-nav-search">
              <Icon name="search" size={13} />
              <input value={navSearch} onChange={(e) => setNavSearch(e.target.value)} placeholder="Search settings…" aria-label="Search settings" />
            </label>
            {groups.map((grp) => {
              const items = visibleTabs.filter((t) => t.group === grp);
              if (!items.length) return null;
              return (
                <div key={grp} className="settings-nav-group">
                  <span className="settings-nav-group-label">{grp}</span>
                  {items.map((item) => (
                    <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>
                      <Icon name={item.icon} size={15} />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </aside>

          <div className="settings-content">
            {tab === "style" && (
              <>
                <div className="settings-title-row">
                  <div>
                    <p className="eyebrow">Desktop Environment</p>
                    <h1>Choose your OS style.</h1>
                    <p className="page-subtitle">Switch live between Linux Mint, macOS Sequoia, and Lumen-OS Fusion — all apps, files &amp; saves stay intact.</p>
                  </div>
                  <Link className="btn primary" href="/os"><Icon name="monitor" size={14} /> View Desktop</Link>
                </div>

                <div className="os-style-grid">
                  {STYLE_CARDS.map((card) => {
                    const active = plugins.desktopStyle === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        className={`os-style-card surface ${active ? "active" : ""}`}
                        onClick={() => applyDesktopStyle(card.id)}
                        aria-pressed={active}
                        style={{ ["--style-accent" as string]: card.accent }}
                      >
                        <div className={`os-mock mock-${card.id}`} aria-hidden="true">
                          {card.id === "macos" && <div className="mock-mac-top"><span /><span /><span /></div>}
                          {card.id === "lumen" && <div className="mock-lumen-day">FRIDAY</div>}
                          {card.id === "lumen" && <div className="mock-lumen-side"><i /><i /></div>}
                          <div className="mock-win">
                            <div className="mock-win-bar"><i /><i /><i /></div>
                          </div>
                          <div className={`mock-bar bar-${card.id}`}>
                            {card.id === "mint" ? <span className="mock-mint-pill">M Menu</span> : <><b /><b /><b /><b /><b /></>}
                          </div>
                        </div>
                        <div className="os-style-body">
                          <div className="store-title-row">
                            <h3>{card.name}</h3>
                            <span className="store-tag">{active ? "Active ✓" : card.badge}</span>
                          </div>
                          <p>{card.desc}</p>
                          <div className="chip-row" style={{ marginTop: 8 }}>
                            {card.features.map((f) => <span key={f} className="chip">{f}</span>)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <section className="settings-group" style={{ marginTop: 18 }}>
                  <div className="studio-panel-head"><Icon name="zap" size={16} /><h2>One-Click Complete Profiles</h2></div>
                  <div className="profiles-strip" style={{ marginTop: 12, marginBottom: 0 }}>
                    {DESKTOP_PROFILES.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        className="profile-tile surface"
                        onClick={() => {
                          update((s) => {
                            const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
                            const curP = curL.plugins || DEFAULT_PLUGINS;
                            return {
                              ...s,
                              appearance: {
                                ...s.appearance,
                                accent: prof.accent ?? s.appearance.accent,
                                dock: prof.dock ?? s.appearance.dock,
                                animations: prof.animations ?? s.appearance.animations,
                              },
                              wallpaper: {
                                ...s.wallpaper,
                                motion: prof.motion ?? s.wallpaper.motion,
                                effects: prof.effects ?? s.wallpaper.effects,
                              },
                              desktopLayout: { ...curL, plugins: { ...curP, ...prof.plugins } },
                            };
                          });
                          notify(`Applied "${prof.name}" profile!`);
                        }}
                      >
                        <strong>{prof.name}</strong>
                        <span>{prof.summary}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === "appearance" && <AppearanceSettings />}

            {tab === "dock" && (
              <>
                <p className="eyebrow">Taskbar, Dock &amp; Windows</p>
                <h1>Dock &amp; Panel</h1>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Panel Position</h3><p>Place the Linux Mint taskbar on the bottom or top edge.</p></div>
                    <div className="segmented-control">
                      <button type="button" className={plugins.panelPosition === "bottom" ? "selected" : ""} onClick={() => patchPlugins({ panelPosition: "bottom" })}>Bottom</button>
                      <button type="button" className={plugins.panelPosition === "top" ? "selected" : ""} onClick={() => patchPlugins({ panelPosition: "top" })}>Top</button>
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>Panel Style (Mint)</h3><p>Full-width Linux Mint bar or floating pill.</p></div>
                    <div className="segmented-control">
                      <button type="button" className={state.appearance.dock === "classic" ? "selected" : ""} onClick={() => update((s) => ({ ...s, appearance: { ...s.appearance, dock: "classic" } }))}>Full Bar</button>
                      <button type="button" className={state.appearance.dock === "floating" ? "selected" : ""} onClick={() => update((s) => ({ ...s, appearance: { ...s.appearance, dock: "floating" } }))}>Floating</button>
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>macOS / Lumen Dock Magnification</h3><p>Smoothly enlarges dock icons as your cursor glides over them.</p></div>
                    <PreferenceSwitch checked={plugins.dockMagnify} label="Dock magnification" onChange={() => patchPlugins({ dockMagnify: !plugins.dockMagnify })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Dock Icon Size</h3><p>Scale icons inside the macOS &amp; Lumen dock.</p></div>
                    <label className="preference-slider">
                      <input type="range" min="36" max="68" value={plugins.dockSize} onChange={(e) => patchPlugins({ dockSize: Number(e.target.value) })} />
                      <output>{plugins.dockSize}px</output>
                    </label>
                  </div>
                  <div className="settings-row">
                    <div><h3>Panel Height</h3><p>Height of the Linux Mint taskbar.</p></div>
                    <label className="preference-slider">
                      <input type="range" min="34" max="64" value={plugins.panelHeight} onChange={(e) => patchPlugins({ panelHeight: Number(e.target.value) })} />
                      <output>{plugins.panelHeight}px</output>
                    </label>
                  </div>
                  <div className="settings-row">
                    <div><h3>Panel Opacity</h3><p>0% makes the taskbar fully transparent.</p></div>
                    <label className="preference-slider">
                      <input type="range" min="0" max="100" value={plugins.panelOpacity} onChange={(e) => patchPlugins({ panelOpacity: Number(e.target.value) })} />
                      <output>{plugins.panelOpacity}%</output>
                    </label>
                  </div>
                  <div className="settings-row">
                    <div><h3>Window Button Style</h3><p>Titlebar control buttons (macOS mode uses traffic lights automatically).</p></div>
                    <div className="segmented-control">
                      {(["mint", "macos", "minimal", "sharp"] as WindowControlsStyle[]).map((ws) => (
                        <button key={ws} type="button" className={plugins.windowStyle === ws ? "selected" : ""} onClick={() => patchPlugins({ windowStyle: ws })} style={{ textTransform: "capitalize" }}>
                          {ws === "macos" ? "macOS" : ws}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>UI Font &amp; Scale</h3><p>Choose typography across the desktop.</p></div>
                    <div className="settings-controls">
                      <select className="text-input" style={{ width: 165 }} value={plugins.uiFont} onChange={(e) => patchPlugins({ uiFont: e.target.value as UiFontChoice })}>
                        <option value="default">Galaxy (Fabrica)</option>
                        <option value="system">System UI (Fast)</option>
                        <option value="modern">Clean Sans</option>
                        <option value="display">Lumen Display</option>
                        <option value="mono">Monospace</option>
                      </select>
                    </div>
                  </div>
                </section>

                <section className="settings-group">
                  <div className="studio-panel-head"><Icon name="pin" size={15} /><h2>Pinned Dock &amp; Launcher Apps</h2></div>
                  <p className="page-subtitle" style={{ fontSize: 12, margin: "8px 0 12px" }}>Click to add or remove apps from the macOS Dock, Lumen Dock, and Mint Panel Launchers applet.</p>
                  <div className="filter-row">
                    {DOCK_CANDIDATES.map((app) => {
                      const on = layout.dockOrder.includes(app.id);
                      return (
                        <button key={app.id} type="button" className={`pill ${on ? "active" : ""}`} onClick={() => toggleDockApp(app.id)}>
                          {on ? "✓ " : "+ "}{app.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {tab === "background" && <WallpaperStudio />}

            {tab === "themes" && (
              <>
                <p className="eyebrow">24 Palettes</p>
                <h1>Color Themes</h1>
                <p className="page-subtitle" style={{ marginBottom: 18 }}>
                  Pick a base palette below, or explore 22 full GitHub themes (Catppuccin, Tokyo Night, Dracula, Nord, WhiteSur, Lumen Obsidian) in <button type="button" className="mint-text-btn" style={{ color: "var(--accent)", textDecoration: "underline" }} onClick={() => setTab("plugins")}>Plugins &amp; Tweaks</button>.
                </p>
                <div className="theme-grid">
                  {THEMES.map((theme) => (
                    <button key={theme.id} className={`theme-card ${state.theme === theme.id ? "active" : ""}`} onClick={() => update({ theme: theme.id })}>
                      <div className="theme-preview" style={{ "--tw1": theme.colors[0], "--tw2": theme.colors[1] } as React.CSSProperties} />
                      <div className="theme-card-label"><span>{theme.label}</span>{state.theme === theme.id && <Icon name="check" size={14} />}</div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === "plugins" && <div className="embedded-plugins-wrap"><PluginsManager /></div>}

            {tab === "boot" && (
              <>
                <div className="settings-title-row">
                  <div>
                    <p className="eyebrow">Startup &amp; Security</p>
                    <h1>Boot &amp; Lock Screen</h1>
                    <p className="page-subtitle">Combines Lumen&apos;s warp starfield &amp; day wordmark with Galaxy&apos;s last-wallpaper boot.</p>
                  </div>
                  <Link className="btn primary" href="/"><Icon name="play" size={14} /> Replay Boot</Link>
                </div>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Auto-launch timing</h3><p>Controls only the optional auto-launch pause. Launch buttons open instantly.</p></div>
                    <div className="segmented-control">
                      {(["fast", "normal", "cinematic"] as BootSpeed[]).map((sp) => (
                        <button key={sp} type="button" className={plugins.bootSpeed === sp ? "selected" : ""} onClick={() => patchPlugins({ bootSpeed: sp })} style={{ textTransform: "capitalize" }}>
                          {sp}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>Startup Chime Sound</h3><p>Play a soft synthesized harmonic chord when entering the desktop.</p></div>
                    <PreferenceSwitch checked={plugins.bootSound} label="Boot sound" onChange={() => patchPlugins({ bootSound: !plugins.bootSound })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Auto-launch desktop</h3><p>Open the desktop after the intro animation. Launch buttons remain available immediately.</p></div>
                    <PreferenceSwitch checked={plugins.autoBootDesktop} label="Auto-boot desktop" onChange={() => patchPlugins({ autoBootDesktop: !plugins.autoBootDesktop })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Cinematic landing screen</h3><p>Show the animated wallpaper-aware intro at /. Turn off to open the desktop directly.</p></div>
                    <PreferenceSwitch checked={plugins.showBootSplash} label="Show desktop splash" onChange={() => patchPlugins({ showBootSplash: !plugins.showBootSplash })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Landing greeting</h3><p>Optional personal line on the cinematic intro.</p></div>
                    <input className="text-input" style={{ maxWidth: 240 }} value={plugins.bootGreeting} onChange={(e) => patchPlugins({ bootGreeting: e.target.value })} />
                  </div>
                </section>

                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Lock Screen Style</h3><p>Lumen uses the stylized day-of-week wordmark artwork.</p></div>
                    <div className="segmented-control">
                      {(["lumen", "macos", "minimal"] as LockStyle[]).map((ls) => (
                        <button key={ls} type="button" className={plugins.lockStyle === ls ? "selected" : ""} onClick={() => patchPlugins({ lockStyle: ls })} style={{ textTransform: "capitalize" }}>
                          {ls === "macos" ? "macOS" : ls}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>Idle Auto-Lock</h3><p>Automatically show the lock screen after inactivity.</p></div>
                    <PreferenceSwitch
                      checked={plugins.enabledExtensions.includes("ext-idle-lock")}
                      label="Idle auto-lock"
                      onChange={() => {
                        const on = plugins.enabledExtensions.includes("ext-idle-lock");
                        patchPlugins({
                          enabledExtensions: on
                            ? plugins.enabledExtensions.filter((x) => x !== "ext-idle-lock")
                            : [...plugins.enabledExtensions, "ext-idle-lock"],
                        });
                      }}
                    />
                  </div>
                  <div className="settings-row">
                    <div><h3>Idle Timeout</h3><p>Minutes of inactivity before locking.</p></div>
                    <label className="preference-slider">
                      <input type="range" min="1" max="30" value={plugins.idleLockMinutes} onChange={(e) => patchPlugins({ idleLockMinutes: Number(e.target.value) })} />
                      <output>{plugins.idleLockMinutes}m</output>
                    </label>
                  </div>
                </section>
              </>
            )}

            {tab === "profile" && (
              <>
                <div className="settings-title-row">
                  <div>
                    <p className="eyebrow">Identity &amp; Naming</p>
                    <h1>Profile &amp; Lux</h1>
                    <p className="page-subtitle">Your profile appears in the Menu, macOS bar &amp; Lumen Chat.</p>
                  </div>
                  <Link className="btn primary" href="/shop"><Icon name="gift" size={14} /> Open Lux Shop</Link>
                </div>
                <section className="settings-group" style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
                  <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={68} />
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <LuxName name={profile.username} colorId={profile.equipped.color} fontId={profile.equipped.font} tagId={profile.equipped.tag} />
                    <p className="page-subtitle" style={{ fontSize: 12, marginTop: 4 }}>{profile.status} · ✦ {profile.balance} Lux · {profile.owned.length} cosmetics</p>
                  </div>
                </section>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>OS Name</h3><p>Shown on the boot screen, header &amp; menu footer.</p></div>
                    <input className="text-input" style={{ maxWidth: 220 }} value={plugins.osName} onChange={(e) => patchPlugins({ osName: e.target.value })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Menu Button Label</h3><p>Leave blank for icon-only.</p></div>
                    <input className="text-input" style={{ maxWidth: 220 }} value={plugins.menuLabel} onChange={(e) => patchPlugins({ menuLabel: e.target.value })} placeholder="(Icon only)" />
                  </div>
                  <div className="settings-row">
                    <div><h3>Menu Emblem / Emoji</h3><p>Character inside the Menu badge &amp; boot reactor.</p></div>
                    <input className="text-input" style={{ maxWidth: 100, textAlign: "center" }} value={plugins.menuBadge} onChange={(e) => patchPlugins({ menuBadge: e.target.value.slice(0, 4) })} />
                  </div>
                  <div className="settings-row">
                    <div><h3>Rename Individual Apps</h3><p>Customize every app&apos;s name &amp; description in your Menu.</p></div>
                    <button type="button" className="btn" onClick={() => setTab("plugins")}>Open Names &amp; UI →</button>
                  </div>
                </section>
              </>
            )}

            {tab === "preferences" && (
              <>
                <p className="eyebrow">Slate &amp; Window Controls</p>
                <h1>Browser &amp; Tabs</h1>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Search Engine</h3><p>Default search engine in Slate Browser &amp; Spotlight.</p></div>
                    <select className="text-input" style={{ width: 180 }} value={state.searchEngine} onChange={(e) => update({ searchEngine: e.target.value as SearchEngine })}>
                      {[{ id: "default", name: "Google (default)" }, { id: "ddg", name: "DuckDuckGo" }, { id: "ecosia", name: "Ecosia" }, { id: "brave", name: "Brave" }, { id: "yahoo", name: "Yahoo" }, { id: "yep", name: "Yep" }, { id: "startpage", name: "Startpage" }, { id: "bing", name: "Bing" }].map((engine) => (
                        <option key={engine.id} value={engine.id}>{engine.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="settings-row">
                    <div><h3>Confirm Before Closing</h3><p>Ask the browser to show an unsaved-changes prompt before leaving.</p></div>
                    <PreferenceSwitch checked={state.antiClose} onChange={() => update({ antiClose: !state.antiClose })} label="Confirm before closing" />
                  </div>
                  <div className="settings-row">
                    <div><h3>Block Embedded Popups</h3><p>Prevent embedded websites inside Slate from opening new tabs.</p></div>
                    <PreferenceSwitch checked={state.popupInterceptor} onChange={() => update({ popupInterceptor: !state.popupInterceptor })} label="Block popups" />
                  </div>
                  <div className="settings-row">
                    <div><h3>Quick-Exit Shortcut Key</h3><p>Press a single key (outside text boxes) to navigate away. Leave blank to disable.</p></div>
                    <div className="settings-controls">
                      <input className="text-input" style={{ width: 64, textAlign: "center" }} maxLength={1} value={state.quickExitKey || ""} onChange={(e) => update({ quickExitKey: e.target.value.slice(0, 1) })} placeholder="—" aria-label="Quick exit key" />
                      <input className="text-input" style={{ width: 200 }} value={state.quickExitUrl || "https://www.google.com/"} onChange={(e) => update({ quickExitUrl: e.target.value })} placeholder="https://www.google.com/" aria-label="Quick exit URL" />
                    </div>
                  </div>
                </section>

                <section className="settings-group">
                  <h3 style={{ fontSize: 15, margin: "0 0 6px" }}>Tab Title &amp; Icon Presets</h3>
                  <p className="page-subtitle" style={{ fontSize: 12 }}>Includes presets from both Galaxy and Lumen. Cosmetic only — does not hide browsing from network or device monitoring.</p>
                  <div className="filter-row" style={{ marginTop: 14 }}>
                    {TAB_PRESETS.map((preset) => (
                      <button key={preset.name} type="button" className={`pill ${state.tabName === preset.title ? "active" : ""}`} onClick={() => update({ tabName: preset.title, tabIcon: preset.icon })}>
                        {preset.name}
                      </button>
                    ))}
                  </div>
                  <div className="settings-stack">
                    <label className="modal-field"><span>Custom Tab Title</span><input className="text-input" value={state.tabName} onChange={(e) => update({ tabName: e.target.value })} /></label>
                    <label className="modal-field"><span>Custom Tab Icon URL</span><input className="text-input" value={state.tabIcon} onChange={(e) => update({ tabIcon: e.target.value })} /></label>
                  </div>
                </section>

                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Open in Blank Window</h3><p>Launch the desktop inside an <code>about:blank</code> tab.</p></div>
                    <button type="button" className="btn" onClick={() => launchWindow(false)}>Open <Icon name="external" size={13} /></button>
                  </div>
                  <div className="settings-row">
                    <div><h3>Open in Blob Window</h3><p>Launch using a temporary local blob document URL.</p></div>
                    <button type="button" className="btn" onClick={() => launchWindow(true)}>Open <Icon name="external" size={13} /></button>
                  </div>
                </section>
              </>
            )}

            {tab === "proxy" && (
              <>
                <p className="eyebrow">Diagnostics</p>
                <h1>Connections</h1>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Direct-Origin Architecture</h3><p>Pyrite uses a cached local bridge, Ripple streams natively, and Lumen Chat uses PostgreSQL. Zero proxy service-worker loops.</p></div>
                    <span className="sync-badge"><span />Direct</span>
                  </div>
                  <div className="settings-row">
                    <div><h3>Run Live Health Checks</h3><p>Test PostgreSQL, Ripple audio, Pyrite catalog &amp; SomaFM radio.</p></div>
                    <button type="button" className="btn primary" disabled={checking} onClick={checkConnections}>
                      <Icon name="zap" size={14} /> {checking ? "Checking…" : "Run checks"}
                    </button>
                  </div>
                  {services.length > 0 && (
                    <div className="connection-results">
                      {services.map((service) => (
                        <div key={service.name}>
                          <span className={service.ok ? "status-ok" : "status-error"}><Icon name={service.ok ? "check" : "info"} size={14} /></span>
                          <div><strong>{service.name}</strong><small>{service.detail}</small></div>
                          <span>{service.ok ? "OK" : "Down"}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Repair Legacy Workers</h3><p>Unregister stale service workers left by older builds without deleting your saved data.</p></div>
                    <button type="button" className="btn" onClick={repair} disabled={checking}><Icon name="reload" size={14} /> Repair</button>
                  </div>
                </section>
              </>
            )}

            {tab === "data" && (
              <>
                <p className="eyebrow">Persistence</p>
                <h1>Backup &amp; Data</h1>
                <section className="settings-group">
                  <p className="page-subtitle" style={{ fontSize: 12 }}>Omen saves your preferences, favorites, menu setup and visit-independent app state under this browser profile. Workspace documents and sandbox files auto-save on this device; exported backups include those local records too. External websites keep data in their own accounts, and uploaded media blobs remain in this browser’s IndexedDB.</p>
                  <div className="settings-row">
                    <div><h3>Sync Status</h3><p>Preferences save to a local primary + recovery copy and sync to your Omen visitor profile when the database is available. Local-only workspace files stay on this device until you export them.</p></div>
                    <div className="settings-controls">
                      <span className={`sync-badge ${syncStatus}`}><span />{syncStatus === "saved" ? "Saved" : syncStatus === "syncing" ? "Saving…" : "Local"}</span>
                      <button type="button" className="btn" onClick={async () => { await saveNow(); notify("Saved to database!"); }}><Icon name="save" size={13} /> Save Now</button>
                    </div>
                  </div>
                  <div className="settings-row">
                    <div><h3>Export All App Data</h3><p>Download settings plus local notes, tasks, sandbox files, terminal history, plugin settings, recent apps &amp; bookmarks. Uploaded media blobs stay in this browser and are not included.</p></div>
                    <button type="button" className="btn primary" onClick={exportData}><Icon name="download" size={14} /> Export JSON</button>
                  </div>
                  <div className="settings-row">
                    <div><h3>Restore Backup</h3><p>Import a previously exported JSON backup (overwrites current preferences).</p></div>
                    <label className="btn upload-label"><Icon name="upload" size={14} /> Choose file<input type="file" accept="application/json,.json" hidden onChange={(e) => { void importData(e.target.files?.[0]); e.target.value = ""; }} /></label>
                  </div>
                  {status && <p className="page-subtitle" style={{ fontSize: 12, marginTop: 12 }} role="status">{status}</p>}
                </section>
                <section className="settings-group">
                  <div className="settings-row">
                    <div><h3>Reset All Preferences</h3><p>Return to factory defaults. Uploaded IndexedDB media files remain on your device.</p></div>
                    <button type="button" className="btn danger" onClick={() => setReset(true)}><Icon name="reload" size={14} /> Reset</button>
                  </div>
                </section>
              </>
            )}

            {tab === "about" && (
              <>
                <p className="eyebrow">Galaxy × Lumen Fusion</p>
                <h1>About &amp; Shortcuts</h1>
                <section className="settings-group">
                  <div className="info-rows" style={{ marginTop: 0 }}>
                    {[
                      { key: "Edition", value: "Galaxy × Lumen OS v11.0 (Fusion)" },
                      { key: "Desktop Styles", value: "Linux Mint · macOS Sequoia · Lumen-OS" },
                      { key: "Built-in Apps", value: "22 native apps + 65+ App Store + 555 games" },
                      { key: "Plugins", value: "20 Applets · 10 Desklets · 17 Extensions · 22 Spices" },
                      { key: "Stack", value: "Next.js · React 19 · PostgreSQL · Drizzle · xterm.js" },
                    ].map((row) => (
                      <div className="info-row" key={row.key}><span>{row.key}</span><span>{row.value}</span></div>
                    ))}
                  </div>
                </section>
                <section className="settings-group">
                  <h3 style={{ fontSize: 15, margin: "0 0 10px" }}>Keyboard Shortcuts</h3>
                  <div className="info-rows" style={{ marginTop: 0 }}>
                    {[
                      ["Ctrl / ⌘ + K", "Open Spotlight Search (any style)"],
                      ["Alt + M", "Toggle Menu / Launchpad"],
                      ["Alt + W", "Open Wallpaper Studio"],
                      ["Alt + T", "Open Linux Terminal"],
                      ["Alt + P", "Open Plugins & Tweaks"],
                      ["Alt + G", "Open Mission Control (all windows)"],
                      ["Double-tap Enter", "Skip boot sequence"],
                    ].map(([k, v]) => (
                      <div className="info-row" key={k}><span><code>{k}</code></span><span>{v}</span></div>
                    ))}
                  </div>
                </section>
                <section className="settings-group">
                  <h3 style={{ fontSize: 15, margin: "0 0 10px" }}>Credits &amp; Links</h3>
                  <div className="credit-grid">
                    {CREDITS.map((item) => (
                      <a className="credit-btn" key={item.label} href={item.url} target="_blank" rel="noopener noreferrer">
                        {item.label}<Icon name="external" size={12} />
                      </a>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </main>

      {reset && (
        <div className="modal-overlay">
          <div className="modal-card" role="dialog" aria-modal="true">
            <h2>Reset everything?</h2>
            <p className="page-subtitle">This resets preferences, plugins, Lux cosmetics, favorites, bookmarks &amp; custom apps. Export a backup first if you want to keep them.</p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setReset(false)}>Cancel</button>
              <button type="button" className="btn danger" onClick={() => { update({ ...DEFAULT_STATE }, { force: true }); setReset(false); notify("Preferences reset to defaults"); }}>Reset now</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
