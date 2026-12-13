"use client";

import { useCallback, useEffect, useState } from "react";
import { CATALOG, PERMISSION_LABELS, validateManifest, type PluginManifest } from "@/lib/plugin-manifest";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

const KEY = "omen_plugins_v1";
type Installed = { enabled: boolean };

const loadInstalled = (): Record<string, Installed> => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, Installed>) : {};
  } catch { return {}; }
};

export function PluginManager() {
  const { state, update, notify } = useGalaxy();
  const [installed, setInstalled] = useState<Record<string, Installed>>({});
  const [consent, setConsent] = useState<PluginManifest | null>(null);
  const [manifestInput, setManifestInput] = useState("");
  const [validation, setValidation] = useState<string>("");

  useEffect(() => {
    const t = setTimeout(() => setInstalled(loadInstalled()), 0);
    return () => clearTimeout(t);
  }, []);

  const persist = useCallback((next: Record<string, Installed>) => {
    setInstalled(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const applyPlugin = (manifest: PluginManifest) => {
    const p = manifest.permissions;
    update((s) => {
      const layout = { ...s.desktopLayout };
      const appearance = { ...s.appearance };
      const wallpaper = { ...s.wallpaper };
      if (p.includes("change-appearance")) {
        if (manifest.applies.accent) appearance.accent = manifest.applies.accent;
        if (manifest.applies.colorScheme) appearance.colorScheme = manifest.applies.colorScheme;
        if (typeof manifest.applies.blur === "number") appearance.blur = manifest.applies.blur;
        if (typeof manifest.applies.radius === "number") appearance.radius = manifest.applies.radius;
        if (typeof manifest.applies.fontScale === "number") layout.plugins = { ...layout.plugins, fontScale: manifest.applies.fontScale };
      }
      if (p.includes("change-wallpaper")) {
        if (manifest.applies.wallpaper) wallpaper.id = manifest.applies.wallpaper;
        if (manifest.applies.gradient) wallpaper.gradientCss = manifest.applies.gradient;
      }
      return { ...s, appearance, wallpaper, desktopLayout: layout };
    });
  };

  const requestEnable = (manifest: PluginManifest) => {
    setConsent(manifest);
  };

  const confirmEnable = () => {
    if (!consent) return;
    const next = { ...installed, [consent.id]: { enabled: true } };
    persist(next);
    applyPlugin(consent);
    notify(`${consent.name} enabled with your approved permissions.`);
    setConsent(null);
  };

  const disable = (manifest: PluginManifest) => {
    const next = { ...installed, [manifest.id]: { enabled: false } };
    persist(next);
    notify(`${manifest.name} disabled.`);
  };

  const remove = (manifest: PluginManifest) => {
    const next = { ...installed };
    delete next[manifest.id];
    persist(next);
    notify(`${manifest.name} removed from this device.`);
  };

  const validateCustom = async () => {
    const result = await validateManifest(manifestInput);
    if (result.ok) {
      setValidation(`Manifest is valid: ${result.manifest.name} v${result.manifest.version}`);
      setConsent(result.manifest);
    } else {
      setValidation(result.error);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Plugins &amp; Extensions</h1>
            <p className="page-subtitle">
              Every plugin declares its permissions before it is enabled. Plugins run in an isolated sandbox and never gain automatic access to your data.
            </p>
          </div>
          <button type="button" className="btn" onClick={() => persist({})}><Icon name="rotateCcw" size={14} /> Reset plugin state</button>
        </header>

        <div className="plugin-grid">
          {CATALOG.map((plugin) => {
            const enabled = installed[plugin.id]?.enabled === true;
            return (
              <article key={plugin.id} className={`plugin-card surface ${enabled ? "is-on" : ""}`}>
                <div className="plugin-icon"><Icon name={plugin.category === "Widget" ? "grid" : plugin.category === "Theme" ? "palette" : plugin.category === "Wallpaper" ? "image" : "puzzle"} size={18} /></div>
                <div className="plugin-info">
                  <div className="plugin-title-line"><h3>{plugin.name}</h3><small>v{plugin.version} · {plugin.category}</small></div>
                  <p>{plugin.description}</p>
                  <span className="plugin-meta">{plugin.author} · Permissions: {plugin.permissions.length}</span>
                  <div className="chip-row" style={{ marginTop: 8 }}>
                    {plugin.permissions.map((perm) => <span key={perm} className="chip" title={PERMISSION_LABELS[perm].detail}>{PERMISSION_LABELS[perm].title}</span>)}
                  </div>
                </div>
                <div className="plugin-actions">
                  <button type="button" className={`btn ${enabled ? "applied" : "primary"}`} onClick={() => (enabled ? disable(plugin) : requestEnable(plugin))}>
                    {enabled ? "Disable" : "Enable"}
                  </button>
                  {enabled && <button type="button" className="btn" onClick={() => remove(plugin)}>Remove</button>}
                </div>
              </article>
            );
          })}
        </div>

        <section className="surface studio-panel" style={{ marginTop: 18 }}>
          <div className="studio-panel-head"><Icon name="code" size={16} /><h2>Validate a Local Manifest</h2></div>
          <p className="studio-fineprint" style={{ marginTop: 8 }}>
            Paste a manifest to validate it locally. Nothing is uploaded and no code is executed. This project does not run a public marketplace or a remote plugin store.
          </p>
          <textarea
            className="code-output"
            style={{ minHeight: 140, width: "100%", marginTop: 12, fontFamily: "ui-monospace, Menlo, monospace" }}
            placeholder='{"id":"my-plugin","name":"My Plugin","version":"1.0.0","author":"Me","description":"Test","category":"Theme","permissions":["change-appearance"]}'
            value={manifestInput}
            onChange={(e) => setManifestInput(e.target.value)}
            aria-label="Plugin manifest input"
          />
          <button type="button" className="btn primary" style={{ marginTop: 10 }} onClick={validateCustom}><Icon name="check" size={14} /> Validate manifest</button>
          {validation && <p className="studio-fineprint" style={{ marginTop: 10 }}>{validation}</p>}
        </section>

        {consent && (
          <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="consent-title">
            <div className="modal-card">
              <h2 id="consent-title">Enable “{consent.name}”?</h2>
              <p className="page-subtitle">This plugin is requesting the following permissions:</p>
              <ul className="fix-list" style={{ marginTop: 12 }}>
                {consent.permissions.map((p) => (
                  <li key={p} className="fix-item"><Icon name="shield" size={14} /><span><strong>{PERMISSION_LABELS[p].title}</strong><br />{PERMISSION_LABELS[p].detail}</span></li>
                ))}
              </ul>
              <p className="studio-fineprint">Nothing runs until you approve. Plugins cannot read cookies, launch downloads, or access other plugins.</p>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setConsent(null)}>Cancel</button>
                <button type="button" className="btn primary" onClick={confirmEnable}><Icon name="check" size={14} /> Approve &amp; enable</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
