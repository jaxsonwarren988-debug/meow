export type PluginEntry = { installed: boolean; enabled: boolean; settings: Record<string, string | number> };
export type PluginStore = { apiVersion: 1; entries: Record<string, PluginEntry> };
export const FIRST_PARTY_PLUGIN_STORAGE_KEY = "omen_first_party_plugins_v1";

export const DEFAULT_PLUGIN_STORE: PluginStore = { apiVersion: 1, entries: {
  "focus-widget": { installed: true, enabled: false, settings: { minutes: 25 } },
  "world-clock-widget": { installed: true, enabled: false, settings: { timezone: "America/Chicago" } },
  "wallpaper-pack": { installed: true, enabled: false, settings: { preset: "mist" } },
  "quick-notes-widget": { installed: true, enabled: false, settings: { note: "" } },
} };

const PRESETS = ["mist", "dusk", "moss"];
const TIMEZONES = ["America/Los_Angeles", "America/Chicago", "America/New_York", "Europe/London", "Asia/Tokyo"];

function normalizeSettings(id: string, input: unknown): Record<string, string | number> {
  const values = input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  if (id === "focus-widget") {
    const raw = Number(values.minutes);
    return { minutes: Number.isFinite(raw) ? Math.max(1, Math.min(180, Math.round(raw))) : 25 };
  }
  if (id === "world-clock-widget") return { timezone: TIMEZONES.includes(String(values.timezone)) ? String(values.timezone) : "America/Chicago" };
  if (id === "wallpaper-pack") return { preset: PRESETS.includes(String(values.preset)) ? String(values.preset) : "mist" };
  if (id === "quick-notes-widget") return { note: typeof values.note === "string" ? values.note.slice(0, 1600) : "" };
  return {};
}

export function normalizePluginStore(value: unknown): PluginStore {
  if (!value || typeof value !== "object" || (value as PluginStore).apiVersion !== 1) return structuredClone(DEFAULT_PLUGIN_STORE);
  const stored = (value as PluginStore).entries || {};
  return { apiVersion: 1, entries: Object.fromEntries(Object.entries(DEFAULT_PLUGIN_STORE.entries).map(([id, fallback]) => {
    const candidate = stored[id];
    if (!candidate || typeof candidate !== "object") return [id, structuredClone(fallback)];
    const installed = Boolean(candidate.installed);
    return [id, installed ? {
      installed: true, enabled: Boolean(candidate.enabled), settings: normalizeSettings(id, candidate.settings),
    } : { installed: false, enabled: false, settings: {} }];
  })) };
}

export function patchPluginEntry(store: PluginStore, id: string, updates: Partial<PluginEntry>): PluginStore {
  const current = store.entries[id];
  if (!current) return store;
  const next = { ...current, ...updates };
  const settings = updates.installed === false ? {} : updates.settings ? normalizeSettings(id, updates.settings) : current.settings;
  return { ...store, entries: { ...store.entries, [id]: { ...next, settings } } };
}

export function togglePlugin(store: PluginStore, id: string): PluginStore {
  const current = store.entries[id];
  if (!current?.installed) return store;
  return patchPluginEntry(store, id, { enabled: !current.enabled });
}

export function uninstallPlugin(store: PluginStore, id: string): PluginStore {
  if (!store.entries[id]) return store;
  return patchPluginEntry(store, id, { installed: false, enabled: false, settings: {} });
}

export function installPlugin(store: PluginStore, id: string): PluginStore {
  const defaults = DEFAULT_PLUGIN_STORE.entries[id];
  if (!defaults) return store;
  return { ...store, entries: { ...store.entries, [id]: { ...structuredClone(defaults), installed: true, enabled: false } } };
}
