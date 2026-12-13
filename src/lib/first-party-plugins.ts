/**
 * First-party plugin contract, version 1.
 * Plugins are modules bundled with the application, not downloaded scripts.
 * A plugin declares the narrow capabilities it requests and a settings schema;
 * components receive no generic GalaxyState object or host filesystem access.
 */
export type FirstPartyCapability = "local-settings" | "clock-read" | "appearance-write";
export type PluginSetting = { key: string; label: string; type: "number" | "select" | "text"; min?: number; max?: number; maxLength?: number; options?: Array<{ value: string; label: string }> };
export interface FirstPartyPluginManifest {
  apiVersion: 1;
  id: string;
  name: string;
  version: string;
  description: string;
  source: string;
  requestedCapabilities: FirstPartyCapability[];
  settingsSchema: PluginSetting[];
  lifecycle: readonly ["load", "enable", "configure", "disable", "uninstall"];
}

export const FIRST_PARTY_PLUGINS: FirstPartyPluginManifest[] = [
  { apiVersion: 1, id: "focus-widget", name: "Focus Timer Widget", version: "1.0.0", description: "A configurable countdown timer with start, pause, reset, and a focus-complete state.", source: "Bundled first-party module · src/components/first-party-plugin-center.tsx", requestedCapabilities: ["local-settings"], settingsSchema: [{ key: "minutes", label: "Session length (minutes)", type: "number", min: 1, max: 180 }], lifecycle: ["load", "enable", "configure", "disable", "uninstall"] },
  { apiVersion: 1, id: "world-clock-widget", name: "World Clock Widget", version: "1.0.0", description: "A live clock for a selected IANA timezone. Reads only the browser's current time.", source: "Bundled first-party module · src/components/first-party-plugin-center.tsx", requestedCapabilities: ["local-settings", "clock-read"], settingsSchema: [{ key: "timezone", label: "Timezone", type: "select", options: [{ value: "America/Los_Angeles", label: "Los Angeles" }, { value: "America/Chicago", label: "Chicago" }, { value: "America/New_York", label: "New York" }, { value: "Europe/London", label: "London" }, { value: "Asia/Tokyo", label: "Tokyo" }] }], lifecycle: ["load", "enable", "configure", "disable", "uninstall"] },
  { apiVersion: 1, id: "wallpaper-pack", name: "Calm Theme Pack", version: "1.0.0", description: "An optional small theme selector that applies bundled local wallpaper and accent presets.", source: "Bundled first-party module · src/components/first-party-plugin-center.tsx", requestedCapabilities: ["local-settings", "appearance-write"], settingsSchema: [{ key: "preset", label: "Preset", type: "select", options: [{ value: "mist", label: "Sea Glass" }, { value: "dusk", label: "Violet Dusk" }, { value: "moss", label: "Soft Moss" }] }], lifecycle: ["load", "enable", "configure", "disable", "uninstall"] },
  { apiVersion: 1, id: "quick-notes-widget", name: "Quick Notes Widget", version: "1.0.0", description: "A small, private scratchpad whose text is stored separately in this browser.", source: "Bundled first-party module · src/components/first-party-plugin-center.tsx", requestedCapabilities: ["local-settings"], settingsSchema: [{ key: "note", label: "Quick note", type: "text", maxLength: 1600 }], lifecycle: ["load", "enable", "configure", "disable", "uninstall"] },
];
