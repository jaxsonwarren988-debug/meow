/**
 * Local Plugin System — honest, permission-gated, manifest-driven.
 *
 * Design decisions:
 *  - Plugins live in this repository's catalog and are NEVER executed as arbitrary JS in the
 *    main application context. There is no `eval`, no remote code execution, and no marketplace
 *    claim of "verified" plugins.
 *  - Each plugin declares a manifest with requested permissions. Users approve permissions
 *    before a plugin can be enabled and can disable/remove/review at any time.
 *  - Plugin previews run inside a restrictive sandboxed <iframe> using `srcdoc`; the plugin
 *    receives no application state, storage access, or network access unless the user
 *    explicitly grants that capability (which is applied by the host, not the plugin).
 *  - Design plugins (theme, wallpaper, icon, layout presets) are implemented by the host,
 *    which validates the manifest and applies only the specific requested capability.
 */

export type PluginPermission =
  | "read-settings"
  | "change-appearance"
  | "change-wallpaper"
  | "add-desktop-widget"
  | "read-virtual-fs"
  | "write-virtual-fs"
  | "network-fetch"
  | "clipboard-write";

export const PERMISSION_LABELS: Record<PluginPermission, { title: string; detail: string; risk: "low" | "medium" }> = {
  "read-settings": { title: "Read appearance settings", detail: "Can read your saved theme and layout preferences.", risk: "low" },
  "change-appearance": { title: "Change appearance", detail: "Can change colors, radius, blur, and font size.", risk: "low" },
  "change-wallpaper": { title: "Change wallpaper", detail: "Can select one of the OS wallpapers or add a CSS gradient.", risk: "low" },
  "add-desktop-widget": { title: "Add desktop widget", detail: "Can add a widget to the desktop area.", risk: "low" },
  "read-virtual-fs": { title: "Read sandboxed files", detail: "Can read text files in the browser-only virtual filesystem.", risk: "medium" },
  "write-virtual-fs": { title: "Write sandboxed files", detail: "Can add or edit text files in the browser-only virtual filesystem.", risk: "medium" },
  "network-fetch": { title: "Network request", detail: "Can request a URL through the host's safety-checked fetch.", risk: "medium" },
  "clipboard-write": { title: "Write to clipboard", detail: "Can place text on your clipboard when you trigger it.", risk: "low" },
};

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category: "Theme" | "Wallpaper" | "Widget" | "Layout" | "Developer" | "Accessibility";
  permissions: PluginPermission[];
  applies: Partial<{
    themeName: string;
    accent: string;
    colorScheme: "dark" | "light";
    wallpaper: string;
    gradient: string;
    blur: number;
    radius: number;
    fontScale: number;
    widget: "clock" | "notes" | "quote" | "calc" | "search";
    uiScript: string;
  }>;
  sandboxPreview?: string; // safe static HTML shown inside sandboxed iframe preview
}

const CORE_CATALOG: PluginManifest[] = [
  {
    id: "sakura-theme",
    name: "Sakura Night Theme",
    version: "1.2.0",
    author: "Omen Community",
    description: "Soft pink-lavender accent with deeper contrast for evening use.",
    category: "Theme",
    permissions: ["read-settings", "change-appearance"],
    applies: { accent: "#f9a8d4", colorScheme: "dark", blur: 22, radius: 18 },
  },
  {
    id: "midnight-blue-theme",
    name: "Midnight Blue Theme",
    version: "1.1.0",
    author: "Omen Community",
    description: "Cool midnight navy palette with soft cyan highlights.",
    category: "Theme",
    permissions: ["read-settings", "change-appearance"],
    applies: { accent: "#7dd3fc", colorScheme: "dark", blur: 18, radius: 14 },
  },
  {
    id: "daylight-theme",
    name: "Daylight Theme",
    version: "1.0.1",
    author: "Omen Community",
    description: "Bright, high-contrast light palette for daytime work.",
    category: "Theme",
    permissions: ["read-settings", "change-appearance"],
    applies: { accent: "#2563eb", colorScheme: "light", blur: 12, radius: 12, fontScale: 105 },
  },
  {
    id: "focus-wallpaper",
    name: "Focus Gradient Wallpaper",
    version: "1.0.0",
    author: "Omen Community",
    description: "A calm dark gradient wallpaper with light animated drift, tuned for reading.",
    category: "Wallpaper",
    permissions: ["change-wallpaper"],
    applies: { wallpaper: "focus-gradient", gradient: "radial-gradient(120% 90% at 20% 10%, #132238 0%, #0a1224 55%, #060a16 100%)" },
  },
  {
    id: "sunset-wallpaper",
    name: "Sunset Drift Wallpaper",
    version: "1.0.0",
    author: "Omen Community",
    description: "Warm gradient wallpaper with a gentle horizontal light drift.",
    category: "Wallpaper",
    permissions: ["change-wallpaper"],
    applies: { wallpaper: "sunset-gradient", gradient: "linear-gradient(135deg, #1d2b4f, #8b344d 50%, #f2b15e)" },
  },
  {
    id: "clock-widget",
    name: "Clock Desklet",
    version: "1.0.0",
    author: "Omen Community",
    description: "Adds a lightweight clock desklet to your desktop area.",
    category: "Widget",
    permissions: ["add-desktop-widget", "read-settings"],
    applies: { widget: "clock" },
    sandboxPreview: "<div style='font:16px system-ui;color:#e5e7eb;padding:16px;background:#0c1222;border-radius:12px'>Clock desklet preview</div>",
  },
  {
    id: "compact-layout",
    name: "Compact Layout Preset",
    version: "1.0.0",
    author: "Omen Community",
    description: "Tighter spacing, smaller blur and reduced motion-friendly defaults.",
    category: "Layout",
    permissions: ["read-settings", "change-appearance"],
    applies: { blur: 8, radius: 10, fontScale: 92 },
  },
  {
    id: "developer-theme",
    name: "Developer Monospace Pack",
    version: "1.0.0",
    author: "Omen Community",
    description: "Monospace display with sharper borders suited to terminal and editor work.",
    category: "Developer",
    permissions: ["read-settings", "change-appearance"],
    applies: { accent: "#34d399", radius: 8, fontScale: 98 },
    sandboxPreview: "<pre style='font:14px ui-monospace,monospace;color:#d1d5db;padding:16px;background:#0b0f19;border-radius:12px;overflow:auto'>$ omen plugins --list&#10;theme.sakura.enabled=true&#10;wallpaper.focus-gradient.enabled=false</pre>",
  },
  {
    id: "low-vision-pack",
    name: "High Readability Accessibility Pack",
    version: "1.0.0",
    author: "Omen Accessibility",
    description: "Larger text, minimal blur and stronger borders for comfortable reading.",
    category: "Accessibility",
    permissions: ["read-settings", "change-appearance"],
    applies: { blur: 0, radius: 8, fontScale: 114, accent: "#22d3ee" },
  },
];

export async function validateManifest(input: unknown): Promise<{ ok: true; manifest: PluginManifest } | { ok: false; error: string }> {
  try {
    const raw = typeof input === "string" ? JSON.parse(input) : input;
    if (!raw || typeof raw !== "object") return { ok: false, error: "Manifest must be a JSON object." };
    const m = raw as Partial<PluginManifest>;
    for (const key of ["id", "name", "version", "author", "description", "category"] as const) {
      if (typeof m[key] !== "string" || !(m[key] as string).trim()) return { ok: false, error: `Missing required field: ${key}` };
    }
    const validCategories: PluginManifest["category"][] = ["Theme", "Wallpaper", "Widget", "Layout", "Developer", "Accessibility"];
    if (!validCategories.includes(m.category as PluginManifest["category"])) return { ok: false, error: "Unknown category." };
    const permissions = Array.isArray(m.permissions) ? m.permissions.filter((p): p is PluginPermission => p in PERMISSION_LABELS) : [];
    if (!permissions.length) return { ok: false, error: "At least one recognized permission is required." };
    if (m.applies && typeof m.applies !== "object") return { ok: false, error: "The 'applies' field must be an object." };
    return { ok: true, manifest: { ...m, permissions, description: String(m.description).slice(0, 240), name: String(m.name).slice(0, 64) } as PluginManifest };
  } catch {
    return { ok: false, error: "Invalid JSON manifest." };
  }
}

export const CATALOG = CORE_CATALOG;
