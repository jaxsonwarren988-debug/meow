"use client";

import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import {
  DEFAULT_APPEARANCE,
  DEFAULT_DESKTOP_LAYOUT,
  type AppearancePreferences,
} from "@/lib/preferences";

export function PreferenceSwitch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      className={`toggle ${checked ? "on" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
    />
  );
}

export function AppearanceSettings() {
  const { state, update, notify, syncStatus } = useGalaxy();
  const a = state.appearance;
  const change = (patch: Partial<AppearancePreferences>) =>
    update((s) => ({ ...s, appearance: { ...s.appearance, ...patch } }));

  return (
    <section className="appearance-page">
      <div className="settings-title-row">
        <div>
          <p className="eyebrow">Designed around you</p>
          <h1>Make it feel like home.</h1>
          <p className="page-subtitle">Switch between dark and light glass, choose Linux Mint or Launchpad menus, and tune every surface.</p>
        </div>
        <span className={`sync-badge ${syncStatus}`}>
          <span />
          {syncStatus === "saved" ? "Preferences saved" : syncStatus === "syncing" ? "Saving…" : "Saved on this device"}
        </span>
      </div>

      <div className="appearance-preview" style={{ borderRadius: a.radius }}>
        <div className="preview-orbs" />
        <div className="mini-window" style={{ borderRadius: a.radius / 1.4 }}>
          <div className="mini-window-bar"><span /><span /><span /><i>{a.colorScheme} · {a.menuStyle}</i></div>
          <div className="mini-window-body">
            <Icon name="sparkles" size={25} />
            <strong>Hello, you.</strong>
            <span>GalaxyOS 8 · Cinnamon Glass</span>
            <button tabIndex={-1} className="btn primary">Looking good <Icon name="check" size={13} /></button>
          </div>
        </div>
        <div className="mini-dock">
          {(["terminal", "browser", "folder", "image", "settings"] as const).map((name) => (
            <span key={name}><Icon name={name} size={15} /></span>
          ))}
        </div>
        <span className="preview-label">LIVE PREVIEW</span>
      </div>

      <section className="settings-group">
        <div className="settings-row">
          <div>
            <h3>Color mode</h3>
            <p>High-contrast frosted glass in both dark and light mode.</p>
          </div>
          <div className="segmented-control" role="group" aria-label="Color mode">
            <button type="button" className={a.colorScheme === "dark" ? "selected" : ""} onClick={() => change({ colorScheme: "dark" })}>
              Dark
            </button>
            <button type="button" className={a.colorScheme === "light" ? "selected" : ""} onClick={() => change({ colorScheme: "light" })}>
              Light
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <h3>Application menu style</h3>
            <p>Classic 3-column Linux Mint Cinnamon menu or Launchpad icon grid.</p>
          </div>
          <div className="segmented-control" role="group" aria-label="Application menu style">
            <button type="button" className={a.menuStyle === "mint" ? "selected" : ""} onClick={() => change({ menuStyle: "mint" })}>
              Linux Mint
            </button>
            <button type="button" className={a.menuStyle === "launchpad" ? "selected" : ""} onClick={() => change({ menuStyle: "launchpad" })}>
              Launchpad
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <h3>Accent colour</h3>
            <p>A little personality for buttons, toggles, Mint highlights, and focus rings.</p>
          </div>
          <div className="accent-swatches">
            {["#86efac", "#a5b4fc", "#7dd3fc", "#d8b4fe", "#f9a8d4", "#fbbf94"].map((color) => (
              <button
                key={color}
                title={color}
                aria-label={`Use accent ${color}`}
                aria-pressed={a.accent === color}
                style={{ background: color }}
                onClick={() => change({ accent: color })}
              >
                {a.accent === color && <Icon name="check" size={13} />}
              </button>
            ))}
            <label className="custom-accent" title="Custom accent">
              <input type="color" aria-label="Custom accent colour" value={a.accent} onChange={(e) => change({ accent: e.target.value })} />
              <Icon name="plus" size={14} />
            </label>
          </div>
        </div>

        <div className="settings-row cursor-packs-row">
          <div><h3>Animated cursor charms</h3><p>Pick a tiny local cursor accent. The browser’s pointer remains functional; text fields and touch devices use their usual cursors. Reduced motion disables the charm animation.</p></div>
          <div className="cursor-pack-options" role="group" aria-label="Animated cursor style">
            {([
              { id: "system", label: "System", charm: "↖" },
              { id: "sparkles", label: "Stardust", charm: "✦" },
              { id: "hearts", label: "Sweethearts", charm: "♥" },
              { id: "pawprints", label: "Paw prints", charm: "🐾" },
              { id: "bubbles", label: "Bubbles", charm: "◌" },
            ] as const).map((option) => <button key={option.id} type="button" className={`cursor-pack-option ${a.cursorPack === option.id ? "selected" : ""}`} aria-pressed={a.cursorPack === option.id} onClick={() => change({ cursorPack: option.id })}><span aria-hidden="true">{option.charm}</span><small>{option.label}</small></button>)}
          </div>
        </div>

        {(
          [
            { key: "glassOpacity", name: "Window opacity", text: "Keep your wallpaper in view, or focus on what’s in front.", min: 35, max: 100, unit: "%" },
            { key: "blur", name: "Glass blur", text: "Dial in that soft, frosted-glass finish.", min: 0, max: 48, unit: "px" },
            { key: "radius", name: "Rounded corners", text: "From crisp edges to a softer silhouette.", min: 4, max: 28, unit: "px" },
          ] as const
        ).map((item) => (
          <div className="settings-row" key={item.key}>
            <div><h3>{item.name}</h3><p>{item.text}</p></div>
            <label className="preference-slider">
              <input
                type="range"
                min={item.min}
                max={item.max}
                value={a[item.key]}
                aria-label={item.name}
                onChange={(e) => change({ [item.key]: Number(e.target.value) })}
              />
              <output>{a[item.key]}{item.unit}</output>
            </label>
          </div>
        ))}
      </section>

      <section className="settings-group">
        <div className="settings-row">
          <div><h3>Dock / panel style</h3><p>A floating glass island or a classic full-width Linux Mint panel.</p></div>
          <div className="segmented-control">
            <button type="button" className={a.dock === "floating" ? "selected" : ""} onClick={() => change({ dock: "floating" })}>Floating</button>
            <button type="button" className={a.dock === "classic" ? "selected" : ""} onClick={() => change({ dock: "classic" })}>Mint Panel</button>
          </div>
        </div>
        <div className="settings-row">
          <div><h3>Interface spacing</h3><p>Room to breathe, or more on your screen.</p></div>
          <div className="segmented-control">
            <button type="button" className={a.density === "comfortable" ? "selected" : ""} onClick={() => change({ density: "comfortable" })}>Comfortable</button>
            <button type="button" className={a.density === "compact" ? "selected" : ""} onClick={() => change({ density: "compact" })}>Compact</button>
          </div>
        </div>
        {(
          [
            { key: "animations", name: "Smooth animations", text: "Gentle movement throughout the interface." },
            { key: "desktopIcons", name: "Desktop shortcuts", text: "Show draggable shortcut icons on the desktop." },
            { key: "clock24", name: "24-hour clock", text: "Use 24-hour time across the desktop and header." },
            { key: "openBrowserOnBoot", name: "Open browser on startup", text: "Launch Slate Browser automatically when opening /os." },
          ] as const
        ).map((item) => (
          <div className="settings-row" key={item.key}>
            <div><h3>{item.name}</h3><p>{item.text}</p></div>
            <PreferenceSwitch checked={a[item.key]} label={item.name} onChange={() => change({ [item.key]: !a[item.key] })} />
          </div>
        ))}
        <div className="settings-row">
          <div>
            <h3>Desktop icons &amp; removed buttons</h3>
            <p>Restore all default desktop shortcuts, dock pins, topbar controls, and icon grid positions.</p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              update((s) => ({
                ...s,
                desktopLayout: {
                  ...DEFAULT_DESKTOP_LAYOUT,
                  stickyNote: s.desktopLayout?.stickyNote || DEFAULT_DESKTOP_LAYOUT.stickyNote,
                },
              }));
              notify("Restored default desktop layout & buttons");
            }}
          >
            <Icon name="rotateCcw" size={13} /> Restore layout
          </button>
        </div>
      </section>

      <div className="settings-reset">
        <span>Changes apply instantly across all open Galaxy windows.</span>
        <button type="button" className="btn" onClick={() => { change(DEFAULT_APPEARANCE); notify("Appearance restored to defaults"); }}>
          <Icon name="reload" size={13} />Reset appearance
        </button>
      </div>
    </section>
  );
}
