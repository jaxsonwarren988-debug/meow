"use client";

import { useEffect, useRef, useState } from "react";
import { FIRST_PARTY_PLUGINS } from "@/lib/first-party-plugins";
import { DEFAULT_PLUGIN_STORE, FIRST_PARTY_PLUGIN_STORAGE_KEY, installPlugin, normalizePluginStore, patchPluginEntry, togglePlugin, uninstallPlugin, type PluginStore } from "@/lib/first-party-plugin-state";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";

const PRESETS: Record<string, { label: string; accent: string; background: string }> = {
  mist: { label: "Sea Glass", accent: "#72b8ac", background: "/wallpapers/ocean-preview.webp" },
  dusk: { label: "Violet Dusk", accent: "#b19ae6", background: "/wallpapers/midnight-preview.webp" },
  moss: { label: "Soft Moss", accent: "#9ebb79", background: "/wallpapers/alpine-mirror-preview.webp" },
};

export function FirstPartyPluginCenter() {
  const [store, setStore] = useState<PluginStore>(DEFAULT_PLUGIN_STORE);
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [now, setNow] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [notice, setNotice] = useState("");
  const { setBackground, update, notify } = useGalaxy();
  const worldClockEnabled = Boolean(store.entries["world-clock-widget"]?.enabled);
  const timerRef = useRef<number | null>(null);
  const timerEndAt = useRef<number | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(FIRST_PARTY_PLUGIN_STORAGE_KEY);
        if (raw) {
          const restored = normalizePluginStore(JSON.parse(raw));
          setStore(restored);
          setSecondsLeft((Number(restored.entries["focus-widget"]?.settings.minutes) || 25) * 60);
        }
      } catch { setSaveStatus("error"); }
      setReady(true);
    }, 0);
    const onStorage = (event: StorageEvent) => { if (event.key === FIRST_PARTY_PLUGIN_STORAGE_KEY && event.newValue) { try { setStore(normalizePluginStore(JSON.parse(event.newValue))); } catch { /* ignore malformed cross-tab value */ } } };
    window.addEventListener("storage", onStorage);
    return () => { window.clearTimeout(t); window.removeEventListener("storage", onStorage); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => {
      try { localStorage.setItem(FIRST_PARTY_PLUGIN_STORAGE_KEY, JSON.stringify(store)); setSaveStatus("saved"); }
      catch { setSaveStatus("error"); }
    }, 180);
    return () => window.clearTimeout(t);
  }, [ready, store]);

  useEffect(() => {
    if (!worldClockEnabled) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [worldClockEnabled]);

  useEffect(() => {
    if (!timerRunning) return;
    timerRef.current = window.setInterval(() => {
      const endAt = timerEndAt.current;
      if (!endAt) return;
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        timerEndAt.current = null;
        setTimerRunning(false);
        setNotice("Focus session complete. Take a short break.");
      }
    }, 1000);
    return () => { if (timerRef.current !== null) window.clearInterval(timerRef.current); };
  }, [timerRunning]);

  const patch = (id: string, updates: Parameters<typeof patchPluginEntry>[2]) => { setSaveStatus("saving"); setStore((old) => patchPluginEntry(old, id, updates)); };
  const toggle = (id: string) => {
    const entry = store.entries[id];
    if (!entry) return;
    const enabled = !entry.enabled;
    setSaveStatus("saving");
    setStore((old) => togglePlugin(old, id));
    if (!enabled && id === "focus-widget") { setTimerRunning(false); timerEndAt.current = null; }
    const label = FIRST_PARTY_PLUGINS.find((plugin) => plugin.id === id)?.name ?? id;
    notify(`${label} ${enabled ? "enabled" : "disabled"}`);
  };
  const uninstall = (id: string) => {
    if (!window.confirm("Uninstall this bundled plugin and remove its saved settings?")) return;
    if (id === "focus-widget") setTimerRunning(false);
    setSaveStatus("saving");
    setStore((old) => uninstallPlugin(old, id));
  };
  const install = (id: string) => {
    setSaveStatus("saving");
    setStore((old) => installPlugin(old, id));
  };
  const format = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const focus = store.entries["focus-widget"];
  const clock = store.entries["world-clock-widget"];
  const theme = store.entries["wallpaper-pack"];
  const quickNotes = store.entries["quick-notes-widget"];
  const minutes = Number(focus?.settings.minutes) || 25;
  const timezone = String(clock?.settings.timezone || "America/Chicago");
  const preset = PRESETS[String(theme?.settings.preset || "mist")] || PRESETS.mist;
  const applyTheme = () => {
    update((state) => ({ ...state, appearance: { ...state.appearance, accent: preset.accent } }));
    setBackground(preset.background);
    notify(`${preset.label} theme applied`);
  };

  return <section className="fp-center">
    <header className="fp-heading"><div><p className="eyebrow"><Icon name="puzzle" size={13}/> First-party · API v1</p><h2>Plugin Center</h2><p>Bundled plugins are individually enabled. Their settings are local to this browser; no downloaded JavaScript is executed.</p></div><span className={`fp-save ${saveStatus}`}>{saveStatus === "saved" ? "● Saved locally" : saveStatus === "saving" ? "◌ Saving…" : "! Couldn’t save"}</span></header>
    <div className="fp-security-note"><strong>Source & permissions</strong><span>Every plugin shows its bundled source module and requested capabilities. Plugins receive no unrestricted app state, filesystem access, or network API.</span></div>
    <div className="fp-grid">{FIRST_PARTY_PLUGINS.map((plugin) => {
      const entry = store.entries[plugin.id];
      const installed = Boolean(entry?.installed);
      const enabled = Boolean(entry?.enabled);
      return <article className={`fp-card ${enabled ? "enabled" : ""}`} key={plugin.id}>
        <div className="fp-card-top"><span className="fp-plugin-icon"><Icon name={plugin.id === "focus-widget" ? "timer" : plugin.id === "world-clock-widget" ? "clock" : plugin.id === "wallpaper-pack" ? "image" : "note"} size={18}/></span><span className={`fp-state ${enabled ? "on" : ""}`}>{!installed ? "Uninstalled" : enabled ? "Enabled" : "Disabled"}</span></div>
        <h3>{plugin.name}</h3><p>{plugin.description}</p>
        <details className="fp-details"><summary>Source, permissions & settings</summary><dl><dt>Manifest</dt><dd>API v{plugin.apiVersion} · v{plugin.version}</dd><dt>Compatibility</dt><dd>API v1 compatible · bundled implementation</dd><dt>Source</dt><dd>{plugin.source}</dd><dt>Requested capabilities</dt><dd>{plugin.requestedCapabilities.join(", ")}</dd><dt>Lifecycle</dt><dd>{plugin.lifecycle.join(" → ")}</dd></dl>{installed && plugin.id === "focus-widget" && <label className="fp-setting">Session minutes<input type="number" min={1} max={180} value={minutes} onChange={(e) => { const n = Math.max(1, Math.min(180, Number(e.target.value) || 1)); patch(plugin.id, { settings: { ...entry.settings, minutes: n } }); if (!timerRunning) setSecondsLeft(n * 60); }}/></label>}{installed && plugin.id === "world-clock-widget" && <label className="fp-setting">Timezone<select value={timezone} onChange={(e) => patch(plugin.id, { settings: { ...entry.settings, timezone: e.target.value } })}>{plugin.settingsSchema[0].options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}{installed && plugin.id === "wallpaper-pack" && <label className="fp-setting">Theme preset<select value={String(theme.settings.preset)} onChange={(e) => patch(plugin.id, { settings: { ...entry.settings, preset: e.target.value } })}>{Object.entries(PRESETS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}</select></label>}</details>
        <div className="fp-actions">{installed ? <><button className={`btn ${enabled ? "" : "primary"}`} onClick={() => toggle(plugin.id)}>{enabled ? "Disable" : "Enable"}</button><button className="fp-uninstall" onClick={() => uninstall(plugin.id)}>Uninstall</button></> : <button className="btn primary" onClick={() => install(plugin.id)}>Install</button>}</div>
      </article>;
    })}</div>
    <h3 className="fp-live-title">Enabled plugin features</h3>
    {!focus?.enabled && !clock?.enabled && !theme?.enabled && !quickNotes?.enabled && <div className="fp-empty">No first-party plugins are enabled. Enable one above to mount its feature.</div>}
    <div className="fp-feature-grid">
      {focus?.enabled && <article className="fp-feature fp-focus"><span className="fp-feature-label">FOCUS TIMER</span><strong>{format(secondsLeft)}</strong><div className="fp-actions"><button className="btn primary" onClick={() => { if (timerRunning) { setTimerRunning(false); timerEndAt.current = null; } else { const duration = secondsLeft === 0 ? minutes * 60 : secondsLeft; setSecondsLeft(duration); timerEndAt.current = Date.now() + duration * 1000; setNotice(""); setTimerRunning(true); } }}>{timerRunning ? "Pause" : "Start"}</button><button className="btn" onClick={() => { setTimerRunning(false); timerEndAt.current = null; setSecondsLeft(minutes * 60); }}>Reset</button></div>{notice && <small role="status">{notice}</small>}</article>}
      {clock?.enabled && <article className="fp-feature"><span className="fp-feature-label">WORLD CLOCK · {timezone}</span><strong>{now ? new Intl.DateTimeFormat(undefined, { timeZone: timezone, hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now) : "--:--:--"}</strong><small>{now ? new Intl.DateTimeFormat(undefined, { timeZone: timezone, weekday: "long", month: "long", day: "numeric" }).format(now) : ""}</small></article>}
      {theme?.enabled && <article className="fp-feature fp-theme-preview" style={{ background: `linear-gradient(140deg,${preset.accent}88,#121a28 78%),url('${preset.background}') center/cover` }}><span className="fp-feature-label">THEME PACK · {preset.label}</span><strong>Calm workspace</strong><button className="btn" onClick={applyTheme}>Apply accent & wallpaper</button></article>}
      {quickNotes?.enabled && <article className="fp-feature fp-note-widget"><span className="fp-feature-label">QUICK NOTES · PRIVATE TO THIS BROWSER</span><textarea aria-label="Quick notes widget" maxLength={1600} value={String(quickNotes.settings.note || "")} onChange={(event) => patch("quick-notes-widget", { settings: { ...quickNotes.settings, note: event.target.value.slice(0, 1600) } })} placeholder="Jot down a thought…"/><small>{String(quickNotes.settings.note || "").length}/1600 · saved locally</small></article>}
    </div>
    <style jsx global>{CSS}</style>
  </section>;
}

const CSS = `
.fp-center{margin:18px 0 40px;padding:22px;border:1px solid var(--color-border);border-radius:22px;background:linear-gradient(140deg,rgba(47,74,91,.17),transparent 42%),color-mix(in srgb,var(--color-surface) 76%,transparent)}.fp-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:18px}.fp-heading h2{margin:0 0 8px;font-size:25px;letter-spacing:-.7px}.fp-heading p:not(.eyebrow){margin:0;max-width:700px;color:var(--color-text-muted);font-size:12px;line-height:1.6}.fp-save{font-size:10px;color:#9bdcb3;white-space:nowrap}.fp-save.error{color:#ff9994}.fp-security-note{display:grid;gap:5px;margin:19px 0;padding:13px 15px;border-radius:12px;border:1px solid #72b8ac33;background:#72b8ac0c;font-size:11px}.fp-security-note span{color:var(--color-text-muted);line-height:1.6}.fp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.fp-card{padding:16px;border:1px solid var(--color-border);border-radius:16px;background:color-mix(in srgb,var(--color-surface-2) 86%,transparent)}.fp-card.enabled{border-color:#72b8ac66;box-shadow:0 0 0 1px #72b8ac18}.fp-card-top{display:flex;align-items:center;justify-content:space-between}.fp-plugin-icon{width:36px;height:36px;display:grid;place-items:center;border-radius:11px;color:#a4ddd0;background:#72b8ac19}.fp-state{font-size:9px;color:var(--color-text-subtle);padding:5px 8px;border-radius:999px;background:#ffffff08}.fp-state.on{color:#9ee1bd;background:#4eaf7822}.fp-card h3{margin:13px 0 5px;font-size:14px}.fp-card>p{min-height:48px;margin:0;color:var(--color-text-muted);font-size:10px;line-height:1.6}.fp-details{margin:12px 0}.fp-details summary{cursor:pointer;color:#a9cfc7;font-size:10px}.fp-details dl{display:grid;grid-template-columns:90px 1fr;gap:6px;margin:11px 0;font-size:9px;overflow-wrap:anywhere}.fp-details dt{color:var(--color-text-subtle)}.fp-details dd{margin:0;color:var(--color-text-muted)}.fp-setting{display:grid;gap:5px;margin-top:10px;color:var(--color-text-muted);font-size:10px}.fp-setting input,.fp-setting select{min-height:32px;padding:5px 8px;border-radius:8px;border:1px solid var(--color-border);background:#111a26;color:var(--color-text)}.fp-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fp-actions .btn{min-height:32px;padding:6px 12px;font-size:10px}.fp-uninstall{border:0;background:transparent;color:#ffaaa5;font-size:10px;padding:7px}.fp-live-title{font-size:14px;margin:24px 0 10px}.fp-empty{padding:17px;border:1px dashed var(--color-border-strong);border-radius:12px;color:var(--color-text-muted);font-size:11px}.fp-feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.fp-feature{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:145px;padding:17px;border:1px solid var(--color-border);border-radius:16px;background:linear-gradient(140deg,#ffffff09,transparent),#182333}.fp-feature strong{font-size:25px;letter-spacing:-.8px;font-variant-numeric:tabular-nums}.fp-feature small{color:#c1cbd5;font-size:10px}.fp-feature-label{font-size:9px;letter-spacing:.12em;color:#b5c7d1}.fp-theme-preview{background-size:cover!important}.fp-theme-preview .btn{margin-top:auto}.fp-note-widget textarea{width:100%;min-height:100px;resize:vertical;border:1px solid var(--color-border);border-radius:10px;padding:10px;background:#070d1688;color:var(--color-text);font:11px/1.6 ui-monospace,SFMono-Regular,monospace}.fp-note-widget small{margin-top:auto;color:var(--color-text-subtle)}
@media(max-width:850px){.fp-grid,.fp-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.fp-center{padding:14px}.fp-grid,.fp-feature-grid{grid-template-columns:1fr}.fp-heading{flex-direction:column}.fp-card>p{min-height:0}}
`;
