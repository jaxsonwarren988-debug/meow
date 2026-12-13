"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DEFAULT_PLUGINS,
  DESKTOP_DESKLETS,
  DESKTOP_EXTENSIONS,
  DESKTOP_PROFILES,
  GITHUB_SPICES,
  PANEL_APPLETS,
  sanitizeUserCss,
  type AppletId,
  type BootSpeed,
  type CommunitySpice,
  type DeskletKind,
  type ExtensionId,
  type PluginPreferences,
  type UiFontChoice,
  type WindowControlsStyle,
} from "@/lib/plugins";
import { DEFAULT_DESKTOP_LAYOUT } from "@/lib/preferences";
import { STORE_APPS } from "@/lib/app-store";
import { clearWallpaperCache, getWallpaperCacheStats } from "@/lib/local-media";
import { repairLegacyWorkers } from "@/lib/connections";
import type { GithubRepoSpice } from "@/app/api/spices/route";
import { useGalaxy } from "./galaxy-provider";
import { Icon, type IconName } from "./icons";
import { SiteHeader } from "./site-header";
import { PreferenceSwitch } from "./appearance-settings";

type SpiceTab = "github" | "tweaks" | "customize" | "applets" | "desklets" | "extensions";

const TABS: Array<{ id: SpiceTab; label: string; icon: IconName }> = [
  { id: "github", label: "GitHub Spices", icon: "code" },
  { id: "tweaks", label: "FPS & Speed", icon: "zap" },
  { id: "customize", label: "Names & UI", icon: "edit" },
  { id: "applets", label: "Applets", icon: "layout" },
  { id: "desklets", label: "Desklets", icon: "grid" },
  { id: "extensions", label: "Extensions", icon: "puzzle" },
];

const BUILTIN_NAMEABLE_APPS = [
  { id: "browser", name: "Browser", description: "Fast tabbed browser with smart launch cards" },
  { id: "play", name: "Lumen-Play", description: "PS5-style console launcher & cloud gaming hub" },
  { id: "ai", name: "Ciri & AI Hub", description: "Lumen's Ciri OS assistant + 12 AI providers" },
  { id: "chat", name: "Lumen Chat", description: "Live multi-channel community chat" },
  { id: "shop", name: "Lux Shop", description: "Daily Lux, promo codes & avatar cosmetics" },
  { id: "weather", name: "Weather", description: "Live city weather & 7-day forecast" },
  { id: "pyrite", name: "Pyrite", description: "Movies & TV streaming via direct cached bridge" },
  { id: "ripple", name: "Ripple Audio", description: "Ambient tracks, live SomaFM radio & local files" },
  { id: "books", name: "Game Library", description: "555 games and interactive experiences" },
  { id: "terminal", name: "Terminal", description: "Sandboxed Linux shell (xterm.js + local VFS)" },
  { id: "files", name: "Files", description: "Virtual file explorer synced with Terminal" },
  { id: "wallpapers", name: "Wallpapers", description: "DesktopHut live wallpapers & 4K gallery" },
  { id: "apps", name: "App Store", description: "Install & manage web apps in your Menu" },
  { id: "plugins", name: "Plugins & Tweaks", description: "GitHub spices, FPS tweaks, applets & naming" },
  { id: "tools", name: "Utilities", description: "Calculator, Pomodoro, notes, monitor & converter" },
  { id: "settings", name: "Settings", description: "Themes, dark/light mode, tabs & backups" },
  { id: "links", name: "Links", description: "Community directory" },
  { id: "lethe", name: "Connection Check", description: "Test DB, Pyrite, radio & clean legacy workers" },
  { id: "contrast", name: "Contrast Lab", description: "WCAG contrast & palette checker" },
  { id: "changes", name: "What's New", description: "Latest performance & UI upgrades" },
];

const BADGE_PRESETS = ["M", "G", "✦", "⚡", "🐧", "λ", "⌘", "●", "◈", "★"];

export function PluginsManager() {
  const { state, syncStatus, update, saveNow, renameApp, notify } = useGalaxy();
  const [tab, setTab] = useState<SpiceTab>("github");
  const [query, setQuery] = useState("");
  const [spiceCat, setSpiceCat] = useState<string>("All");
  const [cacheBytes, setCacheBytes] = useState(0);
  const [cacheCount, setCacheCount] = useState(0);

  // Live GitHub search & raw CSS/JSON importer
  const [ghQuery, setGhQuery] = useState("");
  const [ghResults, setGhResults] = useState<GithubRepoSpice[]>([]);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghNote, setGhNote] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importBusy, setImportBusy] = useState(false);

  const layout = state.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
  const plugins = layout.plugins || DEFAULT_PLUGINS;
  const [cssDraft, setCssDraft] = useState(plugins.customCss || "");

  useEffect(() => {
    const t = setTimeout(() => {
      setCssDraft(plugins.customCss || "");
    }, 0);
    return () => clearTimeout(t);
  }, [plugins.customCss]);

  useEffect(() => {
    const t = setTimeout(() => {
      void getWallpaperCacheStats().then((s) => {
        setCacheBytes(s.bytes);
        setCacheCount(s.count);
      });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const patchPlugins = (patch: Partial<PluginPreferences> | ((cur: PluginPreferences) => PluginPreferences)) => {
    update((s) => {
      const curLayout = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curPlugins = curLayout.plugins || DEFAULT_PLUGINS;
      const nextPlugins = typeof patch === "function" ? patch(curPlugins) : { ...curPlugins, ...patch };
      return {
        ...s,
        desktopLayout: { ...curLayout, plugins: nextPlugins },
      };
    });
  };

  const toggleSpice = (spice: CommunitySpice) => {
    const isActive = (plugins.activeSpices || []).includes(spice.id);
    if (isActive) {
      patchPlugins((cur) => ({
        ...cur,
        activeSpices: (cur.activeSpices || []).filter((id) => id !== spice.id),
      }));
      notify(`Removed "${spice.name}"`);
      return;
    }
    update((s) => {
      const curLayout = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curPlugins = curLayout.plugins || DEFAULT_PLUGINS;
      // If applying a Theme spice, swap out previous Theme spices so palettes don't clash
      const filtered = (curPlugins.activeSpices || []).filter((id) => {
        if (spice.category !== "Theme") return true;
        const other = GITHUB_SPICES.find((x) => x.id === id);
        return other?.category !== "Theme";
      });
      return {
        ...s,
        appearance: {
          ...s.appearance,
          accent: spice.accent ?? s.appearance.accent,
          colorScheme: spice.colorScheme ?? s.appearance.colorScheme,
          radius: spice.radius ?? s.appearance.radius,
          blur: spice.blur ?? s.appearance.blur,
        },
        wallpaper: spice.disableMotion ? { ...s.wallpaper, motion: false } : s.wallpaper,
        desktopLayout: {
          ...curLayout,
          plugins: {
            ...curPlugins,
            ...(spice.pluginPatch || {}),
            windowStyle: spice.windowStyle ?? spice.pluginPatch?.windowStyle ?? curPlugins.windowStyle,
            activeSpices: [...filtered, spice.id],
          },
        },
      };
    });
    notify(`Applied "${spice.name}" (${spice.repo})`);
  };

  const searchGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    setGhLoading(true);
    setGhNote("");
    try {
      const res = await fetch(`/api/spices?q=${encodeURIComponent(ghQuery.trim() || "cinnamon-spices")}`);
      const d = await res.json();
      setGhResults(d.items || []);
      if (d.message) setGhNote(d.message);
      else if (!(d.items || []).length) setGhNote("No matching GitHub theme/tweak repos found.");
    } catch {
      setGhNote("Could not reach GitHub API.");
    } finally {
      setGhLoading(false);
    }
  };

  const handleImportGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) return;
    setImportBusy(true);
    try {
      const res = await fetch(`/api/spices?importUrl=${encodeURIComponent(importUrl.trim())}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Import failed");
      if (d.kind === "css") {
        const nextCss = sanitizeUserCss(`${plugins.customCss || ""}\n/* Imported from ${importUrl.trim()} */\n${d.css}`);
        setCssDraft(nextCss);
        patchPlugins({ customCss: nextCss });
        notify("Imported & saved CSS tweak from GitHub!");
      } else if (d.kind === "json" && d.data && typeof d.data === "object") {
        const pack = d.data as { plugins?: Partial<PluginPreferences>; accent?: string; customCss?: string };
        update((s) => {
          const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
          const curP = curL.plugins || DEFAULT_PLUGINS;
          return {
            ...s,
            appearance: pack.accent ? { ...s.appearance, accent: pack.accent } : s.appearance,
            desktopLayout: {
              ...curL,
              plugins: {
                ...curP,
                ...(pack.plugins || {}),
                customCss: pack.customCss ? sanitizeUserCss(pack.customCss) : curP.customCss,
              },
            },
          };
        });
        notify("Imported JSON tweak pack from GitHub!");
      }
      setImportUrl("");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not import URL");
    } finally {
      setImportBusy(false);
    }
  };

  const exportTweakPack = () => {
    const pack = {
      name: `${plugins.osName} Tweak Pack`,
      version: 1,
      accent: state.appearance.accent,
      plugins,
      customAppNames: state.customAppNames,
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "galaxy-tweak-pack.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Exported tweak pack JSON");
  };

  const toggleApplet = (id: AppletId, name: string) => {
    const active = plugins.enabledApplets.includes(id);
    patchPlugins((cur) => ({
      ...cur,
      enabledApplets: active ? cur.enabledApplets.filter((x) => x !== id) : [...cur.enabledApplets, id],
    }));
    notify(active ? `Removed ${name} from taskbar` : `Added ${name} to taskbar`);
  };

  const moveApplet = (id: AppletId, dir: -1 | 1) => {
    patchPlugins((cur) => {
      const idx = cur.enabledApplets.indexOf(id);
      if (idx === -1) return cur;
      const target = idx + dir;
      if (target < 0 || target >= cur.enabledApplets.length) return cur;
      const next = [...cur.enabledApplets];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...cur, enabledApplets: next };
    });
  };

  const toggleDesklet = (kind: DeskletKind, name: string) => {
    const isOn = layout.widgets.some((w) => w.kind === kind && w.visible);
    update((s) => {
      const cur = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      return {
        ...s,
        desktopLayout: {
          ...cur,
          widgets: cur.widgets.map((w) =>
            w.kind === kind ? { ...w, visible: !w.visible, x: Math.min(w.x, Math.max(40, window.innerWidth - 280)) } : w
          ),
        },
      };
    });
    notify(isOn ? `Hid ${name}` : `Added ${name} to desktop`);
  };

  const toggleExtension = (id: ExtensionId, name: string) => {
    const active = plugins.enabledExtensions.includes(id);
    update((s) => {
      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curP = curL.plugins || DEFAULT_PLUGINS;
      const nextExt = active ? curP.enabledExtensions.filter((x) => x !== id) : [...curP.enabledExtensions, id];
      return {
        ...s,
        appearance: id === "ext-desktop-icons" ? { ...s.appearance, desktopIcons: !active } : s.appearance,
        desktopLayout: { ...curL, plugins: { ...curP, enabledExtensions: nextExt } },
      };
    });
    notify(active ? `Disabled ${name}` : `Enabled ${name}`);
  };

  const applyProfile = (profile: (typeof DESKTOP_PROFILES)[number]) => {
    update((s) => {
      const curLayout = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
      const curPlugins = curLayout.plugins || DEFAULT_PLUGINS;
      return {
        ...s,
        appearance: {
          ...s.appearance,
          accent: profile.accent ?? s.appearance.accent,
          dock: profile.dock ?? s.appearance.dock,
          animations: profile.animations ?? s.appearance.animations,
          desktopIcons: profile.plugins.enabledExtensions?.includes("ext-desktop-icons") ?? false,
        },
        wallpaper: {
          ...s.wallpaper,
          motion: profile.motion ?? s.wallpaper.motion,
          effects: profile.effects ?? s.wallpaper.effects,
        },
        desktopLayout: {
          ...curLayout,
          plugins: { ...curPlugins, ...profile.plugins },
        },
      };
    });
    notify(`Applied "${profile.name}"`);
  };

  const q = query.trim().toLowerCase();
  const filterList = <T extends { name: string; description: string; author: string }>(list: T[]) =>
    !q ? list : list.filter((p) => `${p.name} ${p.description} ${p.author}`.toLowerCase().includes(q));

  const nameableApps = [
    ...BUILTIN_NAMEABLE_APPS,
    ...(state.installedStoreApps || [])
      .map((id) => STORE_APPS.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => ({ id: a.id, name: a.name, description: a.description })),
    ...(state.customApps || []).map((c) => ({ id: c.id, name: c.name, description: c.description || c.url })),
  ];

  const filteredSpices = GITHUB_SPICES.filter((sp) => {
    if (spiceCat !== "All" && sp.category !== spiceCat) return false;
    return !q || `${sp.name} ${sp.repo} ${sp.description} ${sp.category}`.toLowerCase().includes(q);
  });

  return (
    <>
      <SiteHeader />
      <main className="page page-medium plugins-page">
        <header className="compact-page-head">
          <div>
            <h1>Plugins, Spices &amp; Tweaks</h1>
            <p className="page-subtitle">
              GitHub themes &amp; tweaks, FPS boosters, custom naming, and Linux Mint applets/desklets/extensions. Auto-saves every change.
            </p>
          </div>
          <div className="head-stats">
            <span className={`sync-badge ${syncStatus}`}>
              <span />
              {syncStatus === "saved" ? "Saved" : syncStatus === "syncing" ? "Saving…" : "Saved locally"}
            </span>
            <button type="button" className="btn" style={{ minHeight: 30, padding: "4px 10px", fontSize: 11 }} onClick={async () => { await saveNow(); notify("Saved to browser & database!"); }}>
              <Icon name="save" size={12} /> Save Now
            </button>
          </div>
        </header>

        {/* One-Click Presets */}
        <section className="profiles-strip" aria-label="Quick presets">
          {DESKTOP_PROFILES.map((prof) => (
            <button key={prof.id} type="button" className="profile-tile surface" onClick={() => applyProfile(prof)}>
              <strong>{prof.name}</strong>
              <span>{prof.summary}</span>
            </button>
          ))}
        </section>

        {/* Clean Tab Bar */}
        <div className="clean-toolbar">
          <div className="cat-scroll" style={{ marginBottom: 0, paddingBottom: 2, flex: 1 }} role="tablist" aria-label="Tweak tabs">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`pill ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                <Icon name={item.icon} size={13} /> {item.label}
              </button>
            ))}
          </div>
          {["github", "applets", "desklets", "extensions"].includes(tab) && (
            <label className="search-box compact-search">
              <Icon name="search" size={14} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter…" aria-label="Filter tweaks" />
            </label>
          )}
        </div>

        {/* 1. GITHUB & COMMUNITY SPICES */}
        {tab === "github" && (
          <div className="tweaks-stack">
            <div className="inline-note">
              <div className="filter-row">
                {["All", "Theme", "FPS & Speed", "Window Style", "Visual Tweak"].map((c) => (
                  <button key={c} type="button" className={`cat-chip ${spiceCat === c ? "active" : ""}`} onClick={() => setSpiceCat(c)}>
                    {c}
                  </button>
                ))}
              </div>
              {(plugins.activeSpices?.length || 0) > 0 && (
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 28, padding: "3px 9px", fontSize: 11 }}
                  onClick={() => { patchPlugins({ activeSpices: [] }); notify("Cleared active spices"); }}
                >
                  Clear active ({plugins.activeSpices.length})
                </button>
              )}
            </div>

            <div className="plugin-grid">
              {filteredSpices.map((sp) => {
                const active = (plugins.activeSpices || []).includes(sp.id);
                return (
                  <article key={sp.id} className={`plugin-card surface ${active ? "is-on" : ""}`}>
                    <div className="spice-swatches" aria-hidden="true">
                      <span style={{ background: sp.swatches[0] }} />
                      <span style={{ background: sp.swatches[1] }} />
                      <span style={{ background: sp.swatches[2] }} />
                    </div>
                    <div className="plugin-info">
                      <div className="plugin-title-line">
                        <h3>{sp.name}</h3>
                        <small>{sp.category} · ★ {sp.stars}</small>
                      </div>
                      <p>{sp.description}</p>
                      <a className="spice-repo-link" href={sp.repoUrl} target="_blank" rel="noopener noreferrer">
                        <Icon name="code" size={11} /> {sp.repo} <Icon name="external" size={10} />
                      </a>
                    </div>
                    <div className="plugin-actions">
                      <button
                        type="button"
                        className={`btn wp-btn ${active ? "applied" : "primary"}`}
                        onClick={() => toggleSpice(sp)}
                      >
                        {active ? "Remove" : "Apply"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Import from GitHub Raw URL + Custom CSS Tweak Editor */}
            <section className="settings-group">
              <div className="studio-panel-head" style={{ justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="code" size={16} />
                  <h2>Custom CSS &amp; GitHub Raw Importer</h2>
                </span>
                <button type="button" className="btn" style={{ minHeight: 28, padding: "3px 10px", fontSize: 11 }} onClick={exportTweakPack}>
                  <Icon name="download" size={12} /> Export Pack
                </button>
              </div>
              <form onSubmit={handleImportGithub} style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <input
                  className="text-input"
                  style={{ flex: 1, minWidth: 240 }}
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  placeholder="https://raw.githubusercontent.com/user/repo/main/tweak.css (or .json)"
                  aria-label="GitHub raw CSS or JSON URL"
                />
                <button type="submit" className="btn" disabled={importBusy}>
                  {importBusy ? "Importing…" : "Import from GitHub"}
                </button>
              </form>
              <label className="modal-field" style={{ marginTop: 12, marginBottom: 8 }}>
                <span>Live Custom CSS (sanitized &amp; saved across reloads)</span>
                <textarea
                  className="code-output"
                  style={{ minHeight: 110, fontSize: 12 }}
                  value={cssDraft}
                  onChange={(e) => setCssDraft(e.target.value)}
                  placeholder={`/* Example: glow around Menu button */\n.mint-menu-btn { border-radius: 999px !important; }`}
                  spellCheck={false}
                />
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn primary" onClick={() => { patchPlugins({ customCss: sanitizeUserCss(cssDraft) }); notify("Custom CSS applied & saved!"); }}>
                  <Icon name="save" size={13} /> Apply &amp; Save CSS
                </button>
                {cssDraft && (
                  <button type="button" className="btn" onClick={() => { setCssDraft(""); patchPlugins({ customCss: "" }); notify("Cleared custom CSS"); }}>
                    Clear CSS
                  </button>
                )}
              </div>
            </section>

            {/* Live GitHub Spices Repository Search */}
            <section className="settings-group">
              <div className="studio-panel-head">
                <Icon name="search" size={16} />
                <h2>Browse Live GitHub Themes &amp; Cinnamon Spices</h2>
              </div>
              <form onSubmit={searchGithub} style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <input
                  className="text-input"
                  style={{ flex: 1, minWidth: 220 }}
                  value={ghQuery}
                  onChange={(e) => setGhQuery(e.target.value)}
                  placeholder="Search GitHub (e.g. catppuccin, cinnamon-spices, hyprland, dracula)…"
                  aria-label="Search GitHub themes"
                />
                <button type="submit" className="btn primary" disabled={ghLoading}>
                  {ghLoading ? "Searching…" : "Search GitHub"}
                </button>
              </form>
              {ghNote && <p className="studio-fineprint">{ghNote}</p>}
              {ghResults.length > 0 && (
                <div className="plugin-grid" style={{ marginTop: 12 }}>
                  {ghResults.map((repo) => (
                    <article key={repo.id} className="plugin-card surface">
                      <div className="plugin-info">
                        <div className="plugin-title-line">
                          <h3>{repo.name}</h3>
                          <small>★ {repo.stars.toLocaleString()} · {repo.language}</small>
                        </div>
                        <p>{repo.description}</p>
                        <span className="plugin-meta">{repo.fullName}</span>
                      </div>
                      <a className="btn wp-btn" href={repo.url} target="_blank" rel="noopener noreferrer">
                        View <Icon name="external" size={11} />
                      </a>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 2. FPS & SPEED TWEAKS */}
        {tab === "tweaks" && (
          <div className="tweaks-stack">
            <section className="settings-group">
              <div className="studio-panel-head"><Icon name="zap" size={16} /><h2>Compositor &amp; FPS Boosters</h2></div>
              <div className="settings-row">
                <div><h3>Turbo Fast Mode (Master Boost)</h3><p>Maximum FPS for Chromebooks &amp; older laptops: turns off blur, shadows, transparency, UI transitions &amp; wallpaper pan.</p></div>
                <PreferenceSwitch
                  checked={plugins.turboMode}
                  label="Turbo Fast Mode"
                  onChange={() => {
                    const next = !plugins.turboMode;
                    update((s) => {
                      const curL = s.desktopLayout || DEFAULT_DESKTOP_LAYOUT;
                      const curP = curL.plugins || DEFAULT_PLUGINS;
                      return {
                        ...s,
                        appearance: { ...s.appearance, animations: !next },
                        desktopLayout: {
                          ...curL,
                          plugins: {
                            ...curP,
                            turboMode: next,
                            disableBlur: next,
                            disableShadows: next,
                            opaqueSurfaces: next,
                            disablePan: next,
                            gpuAccel: true,
                          },
                        },
                      };
                    });
                    notify(next ? "Turbo Fast Mode ON" : "Turbo Fast Mode OFF");
                  }}
                />
              </div>
              <div className="settings-row">
                <div><h3>GPU Layer Acceleration</h3><p>Promotes windows, panel &amp; wallpaper to dedicated GPU compositor layers (`translate3d`).</p></div>
                <PreferenceSwitch checked={plugins.gpuAccel} label="GPU acceleration" onChange={() => patchPlugins({ gpuAccel: !plugins.gpuAccel })} />
              </div>
              <div className="settings-row">
                <div><h3>Disable Compositor Blur</h3><p>Removes GPU-heavy <code>backdrop-filter: blur()</code> — biggest FPS gain on integrated graphics.</p></div>
                <PreferenceSwitch checked={plugins.disableBlur} label="Disable blur" onChange={() => patchPlugins({ disableBlur: !plugins.disableBlur })} />
              </div>
              <div className="settings-row">
                <div><h3>Flat Shadows (GPU Saver)</h3><p>Turns off large diffused window &amp; card shadows for faster dragging.</p></div>
                <PreferenceSwitch checked={plugins.disableShadows} label="Flat shadows" onChange={() => patchPlugins({ disableShadows: !plugins.disableShadows })} />
              </div>
              <div className="settings-row">
                <div><h3>Opaque Fast Surfaces</h3><p>Eliminates alpha blending behind windows and menus to reduce overdraw.</p></div>
                <PreferenceSwitch checked={plugins.opaqueSurfaces} label="Opaque surfaces" onChange={() => patchPlugins({ opaqueSurfaces: !plugins.opaqueSurfaces })} />
              </div>
              <div className="settings-row">
                <div><h3>Instant UI Transitions</h3><p>Disables CSS open/close animations without freezing your live wallpaper.</p></div>
                <PreferenceSwitch checked={!state.appearance.animations} label="Instant transitions" onChange={() => update((s) => ({ ...s, appearance: { ...s.appearance, animations: !s.appearance.animations } }))} />
              </div>
              <div className="settings-row">
                <div><h3>Fast Image Scaling</h3><p>Uses lightweight image sampling when scrolling large catalogs.</p></div>
                <PreferenceSwitch checked={plugins.fastImages} label="Fast image scaling" onChange={() => patchPlugins({ fastImages: !plugins.fastImages })} />
              </div>
              <div className="settings-row">
                <div><h3>Native System Font (Fast Paint)</h3><p>Skips custom webfont loading and uses your device&apos;s crisp system font.</p></div>
                <PreferenceSwitch checked={plugins.uiFont === "system"} label="Native system font" onChange={() => patchPlugins({ uiFont: plugins.uiFont === "system" ? "default" : "system" })} />
              </div>
            </section>

            <section className="settings-group">
              <div className="studio-panel-head"><Icon name="cpu" size={16} /><h2>Live Wallpaper &amp; RAM Savers</h2></div>
              <div className="settings-row">
                <div><h3>Pause Live Wallpaper When Maximized</h3><p>Automatically pauses background video while any app or game fills the screen.</p></div>
                <PreferenceSwitch checked={plugins.pauseOnMaximized} label="Pause when maximized" onChange={() => patchPlugins({ pauseOnMaximized: !plugins.pauseOnMaximized })} />
              </div>
              <div className="settings-row">
                <div><h3>Pause Live Wallpaper When Any Window Is Open</h3><p>Only plays your live wallpaper when viewing the desktop (huge battery saver).</p></div>
                <PreferenceSwitch checked={plugins.pauseOnAnyWindow} label="Pause when window open" onChange={() => patchPlugins({ pauseOnAnyWindow: !plugins.pauseOnAnyWindow })} />
              </div>
              <div className="settings-row">
                <div><h3>Hibernate Minimized Windows</h3><p>Unloads minimized app iframes to free RAM immediately (reloads when restored).</p></div>
                <PreferenceSwitch checked={plugins.hibernateMinimized} label="Hibernate minimized windows" onChange={() => patchPlugins({ hibernateMinimized: !plugins.hibernateMinimized })} />
              </div>
              <div className="settings-row">
                <div><h3>Low-Memory Gallery Mode</h3><p>Disables hover video previews while scrolling DesktopHut wallpapers.</p></div>
                <PreferenceSwitch checked={plugins.lowMemoryMode} label="Low-memory mode" onChange={() => patchPlugins({ lowMemoryMode: !plugins.lowMemoryMode })} />
              </div>
              <div className="settings-row">
                <div><h3>Disable Still-Image Pan</h3><p>Stops the slow Ken Burns zoom animation on static wallpapers.</p></div>
                <PreferenceSwitch checked={plugins.disablePan} label="Disable pan" onChange={() => patchPlugins({ disablePan: !plugins.disablePan })} />
              </div>
              <div className="settings-row">
                <div><h3>Live Wallpaper Speed</h3><p>Slow down video playback (0.5×) for calmer motion &amp; lower CPU/GPU load.</p></div>
                <label className="preference-slider">
                  <input type="range" min="0.25" max="1.5" step="0.25" value={plugins.wallpaperRate ?? 1} aria-label="Wallpaper speed" onChange={(e) => patchPlugins({ wallpaperRate: Number(e.target.value) })} />
                  <output>{(plugins.wallpaperRate ?? 1).toFixed(2)}×</output>
                </label>
              </div>
              <div className="settings-row">
                <div><h3>Maintenance &amp; Cleanup</h3><p>Cache: {cacheCount} items · {(cacheBytes / (1024 * 1024)).toFixed(1)} MB in IndexedDB.</p></div>
                <div className="settings-controls">
                  <button
                    type="button"
                    className="btn"
                    onClick={async () => {
                      await clearWallpaperCache();
                      setCacheBytes(0);
                      setCacheCount(0);
                      notify("Wallpaper cache cleared");
                    }}
                  >
                    Clear cache
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={async () => {
                      const n = await repairLegacyWorkers();
                      notify(n ? `Removed ${n} old service worker(s)` : "No stale service workers found");
                    }}
                  >
                    Clean workers
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 3. CUSTOMIZATION, NAMING & BOOT SCREEN */}
        {tab === "customize" && (
          <div className="tweaks-stack">
            <section className="settings-group">
              <div className="studio-panel-head"><Icon name="edit" size={16} /><h2>Rename Menu &amp; OS</h2></div>
              <div className="settings-row">
                <div><h3>Menu Button Text</h3><p>Rename the taskbar Menu button (e.g. &ldquo;Menu&rdquo;, &ldquo;Start&rdquo;, &ldquo;Mint&rdquo;, or leave blank for icon-only).</p></div>
                <input
                  className="text-input"
                  style={{ maxWidth: 220 }}
                  value={plugins.menuLabel}
                  onChange={(e) => patchPlugins({ menuLabel: e.target.value })}
                  placeholder="(Icon only)"
                  aria-label="Menu button label"
                />
              </div>
              <div className="settings-row">
                <div><h3>Menu Emblem / Icon</h3><p>Custom letter or emoji inside the Menu badge.</p></div>
                <div className="settings-controls" style={{ flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <input
                    className="text-input"
                    style={{ width: 96, textAlign: "center" }}
                    value={plugins.menuBadge}
                    onChange={(e) => patchPlugins({ menuBadge: e.target.value.slice(0, 4) })}
                    aria-label="Menu emblem"
                  />
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {BADGE_PRESETS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        className={`badge-pick ${plugins.menuBadge === b ? "active" : ""}`}
                        onClick={() => patchPlugins({ menuBadge: b })}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="settings-row">
                <div><h3>OS Name</h3><p>Shown on the boot screen, Menu footer, and optional top bar.</p></div>
                <input
                  className="text-input"
                  style={{ maxWidth: 220 }}
                  value={plugins.osName}
                  onChange={(e) => patchPlugins({ osName: e.target.value })}
                  placeholder="GalaxyOS"
                  aria-label="OS name"
                />
              </div>
            </section>

            <section className="settings-group">
              <div className="studio-panel-head"><Icon name="layout" size={16} /><h2>Window, Panel &amp; Typography Tweaks</h2></div>
              <div className="settings-row">
                <div><h3>Window Button Style</h3><p>Choose your window titlebar controls aesthetic.</p></div>
                <div className="segmented-control">
                  {(["mint", "macos", "minimal", "sharp"] as WindowControlsStyle[]).map((s) => (
                    <button key={s} type="button" className={plugins.windowStyle === s ? "selected" : ""} onClick={() => patchPlugins({ windowStyle: s })} style={{ textTransform: "capitalize" }}>
                      {s === "macos" ? "macOS" : s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="settings-row">
                <div><h3>UI Font</h3><p>Switch font family across the entire desktop.</p></div>
                <select className="text-input" style={{ maxWidth: 190 }} value={plugins.uiFont} aria-label="UI font" onChange={(e) => patchPlugins({ uiFont: e.target.value as UiFontChoice })}>
                  <option value="default">Galaxy (Fabrica)</option>
                  <option value="system">System UI (Fastest)</option>
                  <option value="modern">Clean Sans</option>
                  <option value="display">Lumen Display</option>
                  <option value="mono">Monospace (Hacker)</option>
                </select>
              </div>
              <div className="settings-row">
                <div><h3>Font Scale</h3><p>Make text slightly smaller or bigger everywhere.</p></div>
                <label className="preference-slider">
                  <input type="range" min="85" max="118" value={plugins.fontScale} aria-label="Font scale" onChange={(e) => patchPlugins({ fontScale: Number(e.target.value) })} />
                  <output>{plugins.fontScale}%</output>
                </label>
              </div>
              <div className="settings-row">
                <div><h3>Taskbar Position</h3><p>Place the taskbar on the bottom or top edge.</p></div>
                <div className="segmented-control">
                  <button type="button" className={plugins.panelPosition === "bottom" ? "selected" : ""} onClick={() => patchPlugins({ panelPosition: "bottom" })}>Bottom</button>
                  <button type="button" className={plugins.panelPosition === "top" ? "selected" : ""} onClick={() => patchPlugins({ panelPosition: "top" })}>Top</button>
                </div>
              </div>
              <div className="settings-row">
                <div><h3>Taskbar Style</h3><p>Full-width Linux Mint bar or compact floating pill.</p></div>
                <div className="segmented-control">
                  <button type="button" className={state.appearance.dock === "classic" ? "selected" : ""} onClick={() => update((s) => ({ ...s, appearance: { ...s.appearance, dock: "classic" } }))}>Mint Bar</button>
                  <button type="button" className={state.appearance.dock === "floating" ? "selected" : ""} onClick={() => update((s) => ({ ...s, appearance: { ...s.appearance, dock: "floating" } }))}>Floating</button>
                </div>
              </div>
              <div className="settings-row">
                <div><h3>Taskbar Height</h3><p>Adjust height in pixels.</p></div>
                <label className="preference-slider">
                  <input type="range" min="34" max="64" value={plugins.panelHeight} aria-label="Taskbar height" onChange={(e) => patchPlugins({ panelHeight: Number(e.target.value) })} />
                  <output>{plugins.panelHeight}px</output>
                </label>
              </div>
              <div className="settings-row">
                <div><h3>Taskbar Opacity</h3><p>0% makes the bar completely transparent around the Menu button.</p></div>
                <label className="preference-slider">
                  <input type="range" min="0" max="100" value={plugins.panelOpacity} aria-label="Taskbar opacity" onChange={(e) => patchPlugins({ panelOpacity: Number(e.target.value) })} />
                  <output>{plugins.panelOpacity}%</output>
                </label>
              </div>
            </section>

            <section className="settings-group">
              <div className="studio-panel-head" style={{ justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="power" size={16} />
                  <h2>Boot Screen (Last Wallpaper)</h2>
                </span>
                <Link className="btn" href="/" style={{ minHeight: 28, padding: "3px 10px", fontSize: 11 }}>Preview Boot</Link>
              </div>
              <div className="settings-row">
                <div><h3>Quick Boot Splash on Desktop</h3><p>Shows a brief boot overlay over your last wallpaper on fresh session open.</p></div>
                <PreferenceSwitch checked={plugins.showBootSplash} label="Show boot splash" onChange={() => patchPlugins({ showBootSplash: !plugins.showBootSplash })} />
              </div>
              <div className="settings-row">
                <div><h3>Auto-Enter Desktop</h3><p>Automatically jump straight to Desktop once boot finishes.</p></div>
                <PreferenceSwitch checked={plugins.autoBootDesktop} label="Auto-boot desktop" onChange={() => patchPlugins({ autoBootDesktop: !plugins.autoBootDesktop })} />
              </div>
              <div className="settings-row">
                <div><h3>Show Boot Status Lines</h3><p>Displays concise Linux-style `[ OK ]` steps during boot.</p></div>
                <PreferenceSwitch checked={plugins.showBootLogs} label="Show boot logs" onChange={() => patchPlugins({ showBootLogs: !plugins.showBootLogs })} />
              </div>
              <div className="settings-row">
                <div><h3>Boot Speed</h3><p>Control how fast the loading screen finishes.</p></div>
                <div className="segmented-control">
                  {(["fast", "normal", "cinematic"] as BootSpeed[]).map((sp) => (
                    <button key={sp} type="button" className={plugins.bootSpeed === sp ? "selected" : ""} onClick={() => patchPlugins({ bootSpeed: sp })} style={{ textTransform: "capitalize" }}>
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
              <div className="settings-row">
                <div><h3>Boot Greeting</h3><p>Custom text displayed as the desktop becomes ready.</p></div>
                <input className="text-input" style={{ maxWidth: 240 }} value={plugins.bootGreeting} onChange={(e) => patchPlugins({ bootGreeting: e.target.value })} aria-label="Boot greeting" />
              </div>
            </section>

            <section className="settings-group">
              <div className="studio-panel-head" style={{ justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="grid" size={16} />
                  <h2>Rename Any App in Your Menu</h2>
                </span>
                {Object.keys(state.customAppNames || {}).length > 0 && (
                  <button type="button" className="btn" style={{ minHeight: 28, padding: "3px 10px", fontSize: 11 }} onClick={() => { update({ customAppNames: {} }); notify("Reset all custom app names"); }}>
                    Reset all names
                  </button>
                )}
              </div>
              <div className="rename-list">
                {nameableApps.map((app) => {
                  const ov = state.customAppNames?.[app.id];
                  return (
                    <div key={app.id} className="rename-row">
                      <span className="rename-orig" title={app.description}>{app.name}</span>
                      <input
                        className="text-input"
                        value={ov?.name ?? ""}
                        placeholder={app.name}
                        aria-label={`Custom name for ${app.name}`}
                        onChange={(e) => {
                          const val = e.target.value;
                          renameApp(app.id, val ? { name: val } : null);
                        }}
                      />
                      {ov?.name && (
                        <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} title="Reset name" onClick={() => renameApp(app.id, null)}>
                          <Icon name="rotateCcw" size={12} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* 4. PANEL APPLETS */}
        {tab === "applets" && (
          <>
            <div className="inline-note">
              <span>
                {plugins.enabledApplets.length === 0
                  ? "Taskbar currently shows ONLY your Menu button."
                  : `Active on taskbar: ${plugins.enabledApplets.length} applet${plugins.enabledApplets.length === 1 ? "" : "s"}.`}
              </span>
              {plugins.enabledApplets.length > 0 && (
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 28, padding: "3px 10px", fontSize: 11 }}
                  onClick={() => { patchPlugins({ enabledApplets: [] }); notify("Taskbar reset to Menu button only"); }}
                >
                  Menu button only
                </button>
              )}
            </div>
            <div className="plugin-grid">
              {filterList(PANEL_APPLETS).map((item) => {
                const id = item.id as AppletId;
                const enabled = plugins.enabledApplets.includes(id);
                const idx = plugins.enabledApplets.indexOf(id);
                return (
                  <article key={item.id} className={`plugin-card surface ${enabled ? "is-on" : ""}`}>
                    <div className="plugin-icon"><Icon name={item.icon} size={18} /></div>
                    <div className="plugin-info">
                      <div className="plugin-title-line"><h3>{item.name}</h3><small>{item.position} · v{item.version}</small></div>
                      <p>{item.description}</p>
                      <span className="plugin-meta">{item.author} · Cost: {item.performanceCost}</span>
                    </div>
                    <div className="plugin-actions">
                      <PreferenceSwitch checked={enabled} label={`Toggle ${item.name}`} onChange={() => toggleApplet(id, item.name)} />
                      {enabled && plugins.enabledApplets.length > 1 && (
                        <div className="plugin-order">
                          <button type="button" disabled={idx === 0} onClick={() => moveApplet(id, -1)} aria-label={`Move ${item.name} left`}>‹</button>
                          <button type="button" disabled={idx === plugins.enabledApplets.length - 1} onClick={() => moveApplet(id, 1)} aria-label={`Move ${item.name} right`}>›</button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* 5. DESKLETS */}
        {tab === "desklets" && (
          <div className="plugin-grid">
            {filterList(DESKTOP_DESKLETS).map((item) => {
              const kind = item.deskletKind!;
              const enabled = layout.widgets.some((w) => w.kind === kind && w.visible);
              return (
                <article key={item.id} className={`plugin-card surface ${enabled ? "is-on" : ""}`}>
                  <div className="plugin-icon"><Icon name={item.icon} size={18} /></div>
                  <div className="plugin-info">
                    <div className="plugin-title-line"><h3>{item.name}</h3><small>v{item.version}</small></div>
                    <p>{item.description}</p>
                    <span className="plugin-meta">{item.author} · Draggable</span>
                  </div>
                  <div className="plugin-actions">
                    <PreferenceSwitch checked={enabled} label={`Toggle ${item.name}`} onChange={() => toggleDesklet(kind, item.name)} />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* 6. EXTENSIONS */}
        {tab === "extensions" && (
          <div className="plugin-grid">
            {filterList(DESKTOP_EXTENSIONS).map((item) => {
              const id = item.id as ExtensionId;
              const enabled = plugins.enabledExtensions.includes(id);
              return (
                <article key={item.id} className={`plugin-card surface ${enabled ? "is-on" : ""}`}>
                  <div className="plugin-icon"><Icon name={item.icon} size={18} /></div>
                  <div className="plugin-info">
                    <div className="plugin-title-line"><h3>{item.name}</h3><small>v{item.version}</small></div>
                    <p>{item.description}</p>
                    <span className="plugin-meta">{item.author} · Cost: {item.performanceCost}</span>
                  </div>
                  <div className="plugin-actions">
                    <PreferenceSwitch checked={enabled} label={`Toggle ${item.name}`} onChange={() => toggleExtension(id, item.name)} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
