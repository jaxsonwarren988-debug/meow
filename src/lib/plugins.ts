/**
 * Galaxy × Lumen OS 11 — Spices, Desktop Styles (Mint / macOS / Lumen),
 * GitHub Community Tweaks, FPS & Customization Registry
 */

import type { IconName } from "@/components/icons";
import { EXTRA_APPLETS, EXTRA_DESKLETS, EXTRA_EXTENSIONS, EXTRA_SPICES } from "./plugins-extra";

export type PluginKind = "applet" | "desklet" | "extension";
export type DesktopStyle = "mint" | "macos" | "lumen";
export type BootStyle = "fusion" | "lumen" | "macos" | "mint";
export type LockStyle = "lumen" | "macos" | "minimal";

export type AppletId = string & {}; // base ids below plus EXTRA_APPLETS (see plugins-extra.ts)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type _BaseAppletId =
  | "window-list"
  | "pinned-launchers"
  | "workspaces"
  | "clock"
  | "fps-meter"
  | "net-status"
  | "battery-meter"
  | "turbo-toggle"
  | "theme-toggle"
  | "quick-terminal"
  | "wallpaper-btn"
  | "store-btn"
  | "sound-mini"
  | "quick-settings"
  | "fullscreen-btn"
  | "show-desktop"
  | "spotlight-btn"
  | "ciri-btn"
  | "weather-mini"
  | "mission-control";

export type ExtensionId = string & {}; // base ids below plus EXTRA_EXTENSIONS (see plugins-extra.ts)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type _BaseExtensionId =
  | "ext-window-snap"
  | "ext-desktop-icons"
  | "ext-top-bar"
  | "ext-auto-hide"
  | "ext-hot-corner"
  | "ext-dim-inactive"
  | "ext-drag-opacity"
  | "ext-double-click"
  | "ext-center-titles"
  | "ext-auto-maximize"
  | "ext-hover-focus"
  | "ext-compact-titlebar"
  | "ext-lumen-sidebar"
  | "ext-dock-magnify"
  | "ext-desktop-day"
  | "ext-spring-windows"
  | "ext-idle-lock";

export type DeskletKind =
  | "clock"
  | "notes"
  | "pomodoro"
  | "system"
  | "search"
  | "quote"
  | "calc"
  | "bookmarks"
  | "weather"
  | "day-cluster"
  | "musicmini";

export type WindowControlsStyle = "mint" | "macos" | "minimal" | "sharp";
export type UiFontChoice = "default" | "system" | "modern" | "mono" | "display";
export type BootSpeed = "fast" | "normal" | "cinematic";

export interface PluginDefinition {
  id: string;
  name: string;
  kind: PluginKind;
  icon: IconName;
  author: string;
  source?: string;
  version: string;
  description: string;
  position?: "left" | "center" | "right";
  defaultEnabled: boolean;
  performanceCost: "Zero" | "Tiny" | "Low";
  deskletKind?: DeskletKind;
}

export const PANEL_APPLETS: PluginDefinition[] = [
  { id: "window-list", name: "Grouped Window List", kind: "applet", icon: "layers", author: "linuxmint/cinnamon", version: "3.1", description: "Shows open and minimized window tabs right on the taskbar.", position: "center", defaultEnabled: false, performanceCost: "Zero" },
  { id: "pinned-launchers", name: "Panel Launchers", kind: "applet", icon: "pin", author: "linuxmint/cinnamon", version: "2.5", description: "Pinned quick-launch app buttons beside the Menu button.", position: "left", defaultEnabled: false, performanceCost: "Zero" },
  { id: "workspaces", name: "Workspace Switcher", kind: "applet", icon: "grid", author: "cinnamon-spices", version: "1.9", description: "Switch between 4 virtual desktops to keep windows separated.", position: "left", defaultEnabled: false, performanceCost: "Zero" },
  { id: "spotlight-btn", name: "Spotlight Search", kind: "applet", icon: "search", author: "macos-spices", version: "1.0", description: "Instant global search for apps, actions, math & web (Ctrl+K).", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "mission-control", name: "Mission Control", kind: "applet", icon: "layout", author: "macos-spices", version: "1.0", description: "Exposé grid of every open window for instant switching.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ciri-btn", name: "Ciri AI Assistant", kind: "applet", icon: "sparkles", author: "lumen-os", version: "2.0", description: "Quick toggle for Lumen's Ciri OS assistant & AI Hub.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "weather-mini", name: "Weather Applet", kind: "applet", icon: "sun", author: "lumen-os", version: "1.1", description: "One-click live weather launcher on the panel.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "sound-mini", name: "Lumify Ambient Audio", kind: "applet", icon: "music", author: "lumen-spices", version: "1.6", description: "One-click ambient lo-fi / rain / space audio (right-click cycles track).", position: "right", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "fps-meter", name: "Live FPS Meter", kind: "applet", icon: "cpu", author: "galaxy-perf", version: "2.0", description: "Lightweight frame-rate readout on the taskbar.", position: "right", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "net-status", name: "Network Indicator", kind: "applet", icon: "globe", author: "cinnamon-spices", version: "1.2", description: "Displays online/offline and connection status.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "battery-meter", name: "Power / Battery", kind: "applet", icon: "zap", author: "linuxmint/cinnamon", version: "1.3", description: "Shows live Chromebook/laptop battery percentage & charging status.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "turbo-toggle", name: "Turbo FPS Button", kind: "applet", icon: "zap", author: "galaxy-perf", version: "1.1", description: "Instant single-click switch for Turbo Fast Mode on the panel.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "quick-terminal", name: "Terminal Launcher", kind: "applet", icon: "terminal", author: "webshell", version: "1.4", description: "Single-click button to open the sandboxed Linux Terminal.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "store-btn", name: "App Store Shortcut", kind: "applet", icon: "download", author: "linuxmint/mintinstall", version: "1.0", description: "Quick access to the Software Manager / App Store.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "wallpaper-btn", name: "Wallpaper Switcher", kind: "applet", icon: "image", author: "desktophut-spice", version: "1.8", description: "Open live wallpapers and DesktopHut in one click.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "theme-toggle", name: "Dark / Light Switch", kind: "applet", icon: "sun", author: "cinnamon-spices", version: "1.4", description: "Flip between dark and light glass directly from the taskbar.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "quick-settings", name: "Control Center", kind: "applet", icon: "sliders", author: "galaxy-mint", version: "2.8", description: "Tray popover with OS style, Turbo, motion, dim & theme controls.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "fullscreen-btn", name: "Fullscreen Toggle", kind: "applet", icon: "fullscreen", author: "cinnamon-spices", version: "1.1", description: "Enter or exit browser fullscreen mode.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "clock", name: "Panel Clock & Date", kind: "applet", icon: "clock", author: "linuxmint/cinnamon", version: "2.2", description: "Live clock and date on the right side of the taskbar.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
  { id: "show-desktop", name: "Show Desktop", kind: "applet", icon: "monitor", author: "linuxmint/cinnamon", version: "1.1", description: "Corner button that minimizes or restores all open windows.", position: "right", defaultEnabled: false, performanceCost: "Zero" },
];

export const DESKTOP_DESKLETS: PluginDefinition[] = [
  { id: "widget-day-cluster", deskletKind: "day-cluster", name: "Lumen Day Wordmark", kind: "desklet", icon: "sparkles", author: "lumen-os", version: "2.0", description: "Iconic stylized day-of-week art with date and time from Lumen-OS.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-weather", deskletKind: "weather", name: "Live Weather Card", kind: "desklet", icon: "sun", author: "lumen-os", version: "1.3", description: "Real-time temperature & conditions for your saved city.", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "widget-clock", deskletKind: "clock", name: "Digital Clock Desklet", kind: "desklet", icon: "clock", author: "cinnamon-spices", version: "1.6", description: "Minimal draggable time & date widget floating over your wallpaper.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-notes", deskletKind: "notes", name: "Sticky Notes", kind: "desklet", icon: "note", author: "linuxmint/sticky", version: "2.0", description: "Auto-saved translucent note card pinned on your desktop.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-pomodoro", deskletKind: "pomodoro", name: "Pomodoro Timer", kind: "desklet", icon: "timer", author: "cinnamon-spices", version: "1.4", description: "Compact 25-minute focus timer right on the desktop.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-system", deskletKind: "system", name: "System Info (Conky)", kind: "desklet", icon: "cpu", author: "brndnmtthws/conky", version: "1.8", description: "Conky-inspired readout showing open windows, VFS files, Turbo & sync.", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "widget-search", deskletKind: "search", name: "Quick Search Bar", kind: "desklet", icon: "search", author: "cinnamon-spices", version: "1.2", description: "Floating search input that opens web searches in a new tab.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-quote", deskletKind: "quote", name: "Daily Quote", kind: "desklet", icon: "sparkles", author: "cinnamon-spices", version: "1.1", description: "Minimal rotating focus quote widget.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-calc", deskletKind: "calc", name: "Mini Calculator", kind: "desklet", icon: "calculator", author: "cinnamon-spices", version: "1.0", description: "Type quick math like `(48*12)/3` and press Enter directly on desktop.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "widget-bookmarks", deskletKind: "bookmarks", name: "Quick Launch Pad", kind: "desklet", icon: "star", author: "galaxy-mint", version: "1.0", description: "Compact draggable card with your favorite apps in one place.", defaultEnabled: false, performanceCost: "Zero" },
];

export const DESKTOP_EXTENSIONS: PluginDefinition[] = [
  { id: "ext-window-snap", name: "Edge Window Tiling", kind: "extension", icon: "layout", author: "linuxmint/cinnamon", version: "2.2", description: "Drag windows to left, right, or top screen edges to snap or maximize.", defaultEnabled: true, performanceCost: "Zero" },
  { id: "ext-drag-opacity", name: "Translucent Window Drag", kind: "extension", icon: "move", author: "cinnamon-spices", version: "1.2", description: "Slightly fades windows while dragging so you can see behind them.", defaultEnabled: true, performanceCost: "Zero" },
  { id: "ext-spring-windows", name: "Spring Window Physics", kind: "extension", icon: "sparkles", author: "macos-spices", version: "1.0", description: "Silky spring-eased open, focus, and modal animations.", defaultEnabled: true, performanceCost: "Zero" },
  { id: "ext-dock-magnify", name: "macOS Dock Magnification", kind: "extension", icon: "maximize", author: "macos-spices", version: "1.0", description: "Smoothly magnifies hovered icons on the macOS & Lumen docks.", defaultEnabled: true, performanceCost: "Zero" },
  { id: "ext-lumen-sidebar", name: "Lumen Quick Sidebar", kind: "extension", icon: "layers", author: "lumen-os", version: "3.0", description: "Floating right-hand glass widget rail: Jump Back In, Lumify player & Updates.", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "ext-desktop-day", name: "Lumen Centered Day HUD", kind: "extension", icon: "clock", author: "lumen-os", version: "2.0", description: "Displays Lumen's dramatic day-of-week wordmark centered on the desktop.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-idle-lock", name: "Idle Auto-Lock", kind: "extension", icon: "lock", author: "lumen-os", version: "1.0", description: "Automatically locks the screen after inactivity (configure minutes in Settings).", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-desktop-icons", name: "Desktop Shortcut Icons", kind: "extension", icon: "folder", author: "linuxmint/nemo", version: "2.3", description: "Allows pinning app icons on the desktop. OFF by default so everything launches from Menu.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-hot-corner", name: "Hot Corner Menu", kind: "extension", icon: "zap", author: "linuxmint/cinnamon", version: "1.3", description: "Move cursor into the bottom-left corner to pop open the Menu.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-auto-hide", name: "Auto-Hide Taskbar / Dock", kind: "extension", icon: "eyeOff", author: "linuxmint/cinnamon", version: "1.6", description: "Slides the taskbar or dock away until your pointer touches the edge.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-dim-inactive", name: "Dim Inactive Windows", kind: "extension", icon: "moon", author: "gnome-extensions", version: "1.2", description: "Dims unfocused background windows for better focus.", defaultEnabled: false, performanceCost: "Tiny" },
  { id: "ext-center-titles", name: "Centered Titlebars", kind: "extension", icon: "layout", author: "gnome-tweaks", version: "1.0", description: "Centers app names in window titlebars like GNOME / macOS.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-compact-titlebar", name: "Slim Titlebars (26px)", kind: "extension", icon: "minus", author: "github/pixel-saver", version: "1.1", description: "Shrinks window titlebars to save vertical space on laptops & Chromebooks.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-auto-maximize", name: "Auto-Maximize New Apps", kind: "extension", icon: "maximize", author: "github/maximus", version: "1.0", description: "Opens every app window maximized automatically for small screens.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-hover-focus", name: "Focus Follows Mouse", kind: "extension", icon: "eye", author: "linuxmint/muffin", version: "1.0", description: "Classic Linux window manager tweak: hovering a window focuses it.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-top-bar", name: "Optional Top Status Bar", kind: "extension", icon: "menu", author: "galaxy-classic", version: "1.0", description: "Adds a slim status bar at the top edge in Mint mode.", defaultEnabled: false, performanceCost: "Zero" },
  { id: "ext-double-click", name: "Double-Click Icons", kind: "extension", icon: "monitor", author: "linuxmint/nemo", version: "1.0", description: "Require double-click to launch pinned desktop icons (when enabled).", defaultEnabled: false, performanceCost: "Zero" },
];

export interface CommunitySpice {
  id: string;
  name: string;
  category: "Theme" | "FPS & Speed" | "Window Style" | "Visual Tweak";
  repo: string;
  repoUrl: string;
  author: string;
  stars: string;
  description: string;
  accent?: string;
  colorScheme?: "dark" | "light";
  windowStyle?: WindowControlsStyle;
  radius?: number;
  blur?: number;
  css?: string;
  pluginPatch?: Partial<PluginPreferences>;
  disableMotion?: boolean;
  swatches: [string, string, string];
}

export const GITHUB_SPICES: CommunitySpice[] = [
  {
    id: "macos-sequoia-glass",
    name: "macOS Sequoia Liquid Glass",
    category: "Window Style",
    repo: "vinceliuice/WhiteSur-gtk-theme",
    repoUrl: "https://github.com/vinceliuice/WhiteSur-gtk-theme",
    author: "Galaxy × WhiteSur",
    stars: "7.2k+",
    description: "Full macOS top menu bar, magnifying bottom dock, traffic lights & ultra-frosted glass.",
    accent: "#60a5fa",
    windowStyle: "macos",
    radius: 16,
    blur: 26,
    swatches: ["#1e293b", "#60a5fa", "#28c840"],
    pluginPatch: { desktopStyle: "macos", windowStyle: "macos", bootStyle: "macos", lockStyle: "macos", dockMagnify: true },
    css: `.os-window{border-radius:16px!important;box-shadow:0 28px 80px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.18)!important}`,
  },
  {
    id: "lumen-obsidian-neon",
    name: "Lumen Obsidian Fusion",
    category: "Theme",
    repo: "lumen-softwares/lumen-os",
    repoUrl: "https://moderncentral.b-cdn.net",
    author: "Lumen Softwares",
    stars: "Official",
    description: "Signature Lumen-OS deep obsidian black with luminous white & electric blue glow.",
    accent: "#60a5fa",
    colorScheme: "dark",
    radius: 16,
    swatches: ["#030307", "#121218", "#3b82f6"],
    pluginPatch: { desktopStyle: "lumen", bootStyle: "fusion", lockStyle: "lumen" },
    css: `:root[data-scheme="dark"]{--glass:rgba(10,10,14,.86)!important;--text:#f8fafc!important;--muted:#a1a1aa!important;--subtle:#71717a!important;--line:rgba(255,255,255,.12)!important;--surface-rgb:10,10,14!important}.os-window,.mint-menu,.mint-panel{background:rgba(8,8,12,.92)!important}`,
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    category: "Theme",
    repo: "catppuccin/catppuccin",
    repoUrl: "https://github.com/catppuccin/catppuccin",
    author: "Catppuccin",
    stars: "16k+",
    description: "Soothing warm-pastel dark palette with mauve/lavender accents.",
    accent: "#cba6f7",
    colorScheme: "dark",
    radius: 14,
    swatches: ["#1e1e2e", "#313244", "#cba6f7"],
    css: `:root[data-scheme="dark"]{--glass:rgba(30,30,46,.86)!important;--text:#cdd6f4!important;--muted:#bac2de!important;--subtle:#a6adc8!important;--line:rgba(205,214,244,.12)!important;--surface-rgb:30,30,46!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(24,24,37,.92)!important}`,
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    category: "Theme",
    repo: "tokyo-night/tokyo-night-vscode-theme",
    repoUrl: "https://github.com/tokyo-night/tokyo-night-vscode-theme",
    author: "enkia",
    stars: "1.8k+",
    description: "Clean midnight-blue theme inspired by downtown Tokyo lights.",
    accent: "#7aa2f7",
    colorScheme: "dark",
    radius: 12,
    swatches: ["#1a1b26", "#24283b", "#7aa2f7"],
    css: `:root[data-scheme="dark"]{--glass:rgba(26,27,38,.88)!important;--text:#c0caf5!important;--muted:#9aa5ce!important;--subtle:#787c99!important;--line:rgba(122,162,247,.16)!important;--surface-rgb:26,27,38!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(22,22,30,.93)!important}`,
  },
  {
    id: "kanagawa-wave",
    name: "Kanagawa Wave",
    category: "Theme",
    repo: "rebelot/kanagawa.nvim",
    repoUrl: "https://github.com/rebelot/kanagawa.nvim",
    author: "rebelot",
    stars: "5.2k+",
    description: "Rich ink-and-gold palette inspired by Hokusai's Great Wave.",
    accent: "#e6c384",
    colorScheme: "dark",
    radius: 12,
    swatches: ["#1f1f28", "#2a2a37", "#e6c384"],
    css: `:root[data-scheme="dark"]{--glass:rgba(31,31,40,.9)!important;--text:#dcd7ba!important;--muted:#c8c093!important;--subtle:#938aa9!important;--line:rgba(220,215,186,.14)!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(22,22,29,.94)!important}`,
  },
  {
    id: "gruvbox-dark",
    name: "Gruvbox Material",
    category: "Theme",
    repo: "sainnhe/gruvbox-material",
    repoUrl: "https://github.com/sainnhe/gruvbox-material",
    author: "sainnhe",
    stars: "3.1k+",
    description: "Retro warm earthy dark palette designed for long comfortable sessions.",
    accent: "#d8a657",
    colorScheme: "dark",
    radius: 10,
    swatches: ["#282828", "#3c3836", "#d8a657"],
    css: `:root[data-scheme="dark"]{--glass:rgba(40,40,40,.9)!important;--text:#ebdbb2!important;--muted:#d5c4a1!important;--subtle:#a89984!important;--line:rgba(235,219,178,.14)!important;--surface-rgb:40,40,40!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(29,32,33,.94)!important}`,
  },
  {
    id: "dracula-theme",
    name: "Dracula Official",
    category: "Theme",
    repo: "dracula/dracula-theme",
    repoUrl: "https://github.com/dracula/dracula-theme",
    author: "Dracula Theme",
    stars: "24k+",
    description: "High-contrast purple-pink dark theme popular across Linux desktops.",
    accent: "#ff79c6",
    colorScheme: "dark",
    radius: 13,
    swatches: ["#282a36", "#44475a", "#ff79c6"],
    css: `:root[data-scheme="dark"]{--glass:rgba(40,42,54,.88)!important;--text:#f8f8f2!important;--muted:#bd93f9!important;--subtle:#9da5c9!important;--line:rgba(189,147,249,.2)!important;--surface-rgb:40,42,54!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(33,34,44,.94)!important}`,
  },
  {
    id: "nord-frost",
    name: "Nord Arctic Frost",
    category: "Theme",
    repo: "nordtheme/nord",
    repoUrl: "https://github.com/nordtheme/nord",
    author: "Arctic Ice Studio",
    stars: "6.4k+",
    description: "Arctic, north-bluish color palette with crisp glacier accents.",
    accent: "#88c0d0",
    colorScheme: "dark",
    radius: 11,
    swatches: ["#2e3440", "#3b4252", "#88c0d0"],
    css: `:root[data-scheme="dark"]{--glass:rgba(46,52,64,.88)!important;--text:#eceff4!important;--muted:#d8dee9!important;--subtle:#9aa8be!important;--line:rgba(136,192,208,.18)!important;--surface-rgb:46,52,64!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(36,41,51,.93)!important}`,
  },
  {
    id: "rose-pine",
    name: "Rosé Pine",
    category: "Theme",
    repo: "rose-pine/rose-pine-theme",
    repoUrl: "https://github.com/rose-pine/rose-pine-theme",
    author: "Rosé Pine",
    stars: "1.9k+",
    description: "All-natural pine, faux fur and soft muted rose vibes.",
    accent: "#ebbcba",
    colorScheme: "dark",
    radius: 15,
    swatches: ["#191724", "#26233a", "#ebbcba"],
    css: `:root[data-scheme="dark"]{--glass:rgba(25,23,36,.88)!important;--text:#e0def4!important;--muted:#c4a7e7!important;--subtle:#908caa!important;--line:rgba(235,188,186,.16)!important;--surface-rgb:25,23,36!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(25,23,36,.94)!important}`,
  },
  {
    id: "everforest-dark",
    name: "Everforest Green",
    category: "Theme",
    repo: "sainnhe/everforest",
    repoUrl: "https://github.com/sainnhe/everforest",
    author: "sainnhe",
    stars: "3.2k+",
    description: "Comfortable, eye-friendly forest green palette from Vim/Linux.",
    accent: "#a7c080",
    colorScheme: "dark",
    radius: 12,
    swatches: ["#272e33", "#374145", "#a7c080"],
    css: `:root[data-scheme="dark"]{--glass:rgba(39,46,51,.89)!important;--text:#d3c6aa!important;--muted:#a7c080!important;--subtle:#859289!important;--line:rgba(167,192,128,.18)!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(30,35,38,.94)!important}`,
  },
  {
    id: "solarized-dark",
    name: "Solarized Dark",
    category: "Theme",
    repo: "altercation/solarized",
    repoUrl: "https://github.com/altercation/solarized",
    author: "Ethan Schoonover",
    stars: "15k+",
    description: "Precision-engineered teal-slate palette with balanced contrast.",
    accent: "#2aa198",
    colorScheme: "dark",
    radius: 10,
    swatches: ["#002b36", "#073642", "#2aa198"],
    css: `:root[data-scheme="dark"]{--glass:rgba(0,43,54,.9)!important;--text:#eee8d5!important;--muted:#93a1a1!important;--subtle:#657b83!important;--line:rgba(42,161,152,.22)!important}.mint-panel,.mint-menu,.os-window,.window-bar,.mac-menubar,.mac-dock{background:rgba(0,33,43,.94)!important}`,
  },
  {
    id: "mint-y-classic",
    name: "Linux Mint-Y Classic",
    category: "Theme",
    repo: "linuxmint/mint-themes",
    repoUrl: "https://github.com/linuxmint/mint-themes",
    author: "Linux Mint",
    stars: "800+",
    description: "Authentic Linux Mint-Y dark slate with signature sage-green accent.",
    accent: "#86efac",
    colorScheme: "dark",
    windowStyle: "mint",
    radius: 10,
    swatches: ["#1f2421", "#2f3632", "#86efac"],
    css: `:root[data-scheme="dark"]{--glass:rgba(30,33,31,.9)!important;--line:rgba(134,239,172,.16)!important}.mint-panel,.mint-menu,.os-window,.window-bar{background:rgba(24,27,25,.94)!important}`,
  },
  {
    id: "catppuccin-latte",
    name: "Catppuccin Latte (Light)",
    category: "Theme",
    repo: "catppuccin/catppuccin",
    repoUrl: "https://github.com/catppuccin/catppuccin",
    author: "Catppuccin",
    stars: "16k+",
    description: "Soft warm paper-light desktop theme with vivid sapphire highlights.",
    accent: "#7dd3fc",
    colorScheme: "light",
    radius: 14,
    swatches: ["#eff1f5", "#dce0e8", "#1e66f5"],
    css: `:root[data-scheme="light"]{--glass:rgba(239,241,245,.9)!important;--text:#4c4f69!important;--muted:#5c5f77!important;--subtle:#6c6f85!important}`,
  },
  {
    id: "fluent-win11",
    name: "Fluent Mica Sharp",
    category: "Window Style",
    repo: "vinceliuice/Fluent-gtk-theme",
    repoUrl: "https://github.com/vinceliuice/Fluent-gtk-theme",
    author: "vinceliuice",
    stars: "2.3k+",
    description: "Crisp Windows 11 / Fluent window buttons with tight 8px corners.",
    accent: "#7dd3fc",
    windowStyle: "sharp",
    radius: 8,
    blur: 18,
    swatches: ["#1f2229", "#2c313c", "#60cdff"],
    pluginPatch: { windowStyle: "sharp" },
    css: `.os-window,.mint-menu,.surface{border-radius:8px!important}`,
  },
  {
    id: "hyprland-neon",
    name: "Hyprland Neon Borders",
    category: "Window Style",
    repo: "hyprwm/Hyprland",
    repoUrl: "https://github.com/hyprwm/Hyprland",
    author: "vaxerski",
    stars: "25k+",
    description: "Glowing active window border inspired by Hyprland Wayland rices.",
    accent: "#38bdf8",
    radius: 12,
    swatches: ["#0f172a", "#33ccff", "#00ff99"],
    css: `.os-window.active{border:2px solid var(--accent)!important;box-shadow:0 0 24px color-mix(in srgb,var(--accent) 40%,transparent)!important}.mint-menu,.mac-dock{border:1.5px solid var(--accent)!important}`,
  },
  {
    id: "oled-pitch-black",
    name: "OLED True Black (Battery)",
    category: "FPS & Speed",
    repo: "galaxy-perf/oled-black",
    repoUrl: "https://github.com/topics/oled-theme",
    author: "Galaxy Perf",
    stars: "Fast",
    description: "Pure #000000 panels, zero blur & zero alpha blending for max FPS + battery.",
    accent: "#86efac",
    colorScheme: "dark",
    pluginPatch: { disableBlur: true, disableShadows: true, opaqueSurfaces: true, panelOpacity: 100 },
    swatches: ["#000000", "#111111", "#86efac"],
    css: `:root[data-scheme="dark"] .mint-panel,:root[data-scheme="dark"] .mac-menubar,:root[data-scheme="dark"] .mac-dock,:root[data-scheme="dark"] .mint-menu,:root[data-scheme="dark"] .os-window,:root[data-scheme="dark"] .window-bar,:root[data-scheme="dark"] .surface,:root[data-scheme="dark"] .settings-group{background:#000!important;border-color:#262626!important}`,
  },
  {
    id: "chromebook-120fps",
    name: "Chromebook Zero-Lag Pack",
    category: "FPS & Speed",
    repo: "galaxy-perf/chromebook-fps",
    repoUrl: "https://github.com/topics/performance-optimization",
    author: "Galaxy Perf",
    stars: "Fast",
    description: "Disables blur, shadows, pan & idle tabs; keeps fast GPU compositing + system font.",
    pluginPatch: {
      turboMode: true,
      disableBlur: true,
      disableShadows: true,
      opaqueSurfaces: true,
      gpuAccel: true,
      fastImages: true,
      disablePan: true,
      hibernateMinimized: true,
      pauseOnMaximized: true,
      lowMemoryMode: true,
      uiFont: "system",
      bootSpeed: "fast",
    },
    swatches: ["#0b1220", "#10b981", "#a7f3d0"],
  },
  {
    id: "gaming-fps-saver",
    name: "Smart Game Mode (Live Kept)",
    category: "FPS & Speed",
    repo: "FeralInteractive/gamemode",
    repoUrl: "https://github.com/FeralInteractive/gamemode",
    author: "GameMode Inspired",
    stars: "4.6k+",
    description: "Keeps live wallpapers on desktop, auto-pauses them when any app/game is maximized.",
    pluginPatch: {
      pauseOnMaximized: true,
      hibernateMinimized: true,
      gpuAccel: true,
      disableShadows: true,
      wallpaperRate: 0.75,
    },
    swatches: ["#141923", "#22c55e", "#facc15"],
  },
  {
    id: "retro-crt",
    name: "Retro CRT Scanlines",
    category: "Visual Tweak",
    repo: "Swordfish90/cool-retro-term",
    repoUrl: "https://github.com/Swordfish90/cool-retro-term",
    author: "cool-retro-term",
    stars: "16k+",
    description: "Subtle vintage phosphor scanline overlay across the screen.",
    accent: "#4ade80",
    swatches: ["#051008", "#15803d", "#4ade80"],
    css: `body::after{content:"";position:fixed;inset:0;z-index:99998;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0,rgba(0,0,0,.14) 1px,transparent 1px,transparent 3px);opacity:.45}`,
  },
  {
    id: "thin-scrollbars",
    name: "Ultra-Thin Scrollbars",
    category: "Visual Tweak",
    repo: "galaxy-spices/thin-scroll",
    repoUrl: "https://github.com/topics/css-tricks",
    author: "Community",
    stars: "Clean",
    description: "Minimal 4px sleek accent scrollbars across every page and panel.",
    swatches: ["#111827", "#475569", "#86efac"],
    css: `*{scrollbar-width:thin}::-webkit-scrollbar{width:4px!important;height:4px!important}::-webkit-scrollbar-thumb{background:var(--accent)!important;border-radius:99px!important}`,
  },
  {
    id: "transparent-panel",
    name: "Transparent Floating Menu",
    category: "Visual Tweak",
    repo: "linuxmint/cinnamon-spices-extensions",
    repoUrl: "https://github.com/linuxmint/cinnamon-spices-extensions",
    author: "cinnamon-spices",
    stars: "1.1k+",
    description: "Makes the taskbar invisible so only your sleek Menu button floats over the live wallpaper!",
    pluginPatch: { panelOpacity: 20, panelHeight: 42 },
    swatches: ["#000000", "#334155", "#86efac"],
    css: `.mint-panel.menu-only{background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}.mint-panel.menu-only .mint-menu-btn{background:rgba(10,16,28,.72)!important;border:1px solid rgba(255,255,255,.2)!important;backdrop-filter:blur(14px)!important;border-radius:999px!important}`,
  },
  {
    id: "ambient-glow-cards",
    name: "Luminous Glass Borders",
    category: "Visual Tweak",
    repo: "galaxy-spices/luminous-glass",
    repoUrl: "https://github.com/topics/glassmorphism",
    author: "Galaxy × Lumen",
    stars: "New",
    description: "Adds subtle prismatic top-edge specular glow on windows, cards & docks.",
    swatches: ["#0f172a", "#a78bfa", "#38bdf8"],
    css: `.surface,.os-window,.mint-menu,.mac-dock,.store-card,.plugin-card{box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 18px 50px rgba(0,0,0,.42)!important}`,
  },
];

export const DAILY_QUOTES = [
  "Simplicity is the ultimate sophistication.",
  "Fast software feels respectful.",
  "Focus on what matters; hide the rest.",
  "Small consistent steps build extraordinary things.",
  "A calm workspace makes a clear mind.",
  "Two universes, one seamless desktop.",
];

export interface PluginPreferences {
  desktopStyle: DesktopStyle;
  enabledApplets: AppletId[];
  enabledExtensions: ExtensionId[];
  panelPosition: "bottom" | "top";
  panelHeight: number;
  panelOpacity: number;
  dockMagnify: boolean;
  dockSize: number;
  windowStyle: WindowControlsStyle;
  uiFont: UiFontChoice;
  fontScale: number;
  // Naming & Branding customization
  menuLabel: string;
  menuBadge: string;
  osName: string;
  bootGreeting: string;
  bootStyle: BootStyle;
  bootSound: boolean;
  showBootSplash: boolean;
  showBootLogs: boolean;
  autoBootDesktop: boolean;
  bootSpeed: BootSpeed;
  lockStyle: LockStyle;
  idleLockMinutes: number;
  // Speed & FPS tweaks
  turboMode: boolean;
  disableBlur: boolean;
  disableShadows: boolean;
  opaqueSurfaces: boolean;
  gpuAccel: boolean;
  fastImages: boolean;
  disablePan: boolean;
  pauseOnMaximized: boolean;
  pauseOnAnyWindow: boolean;
  lowMemoryMode: boolean;
  hibernateMinimized: boolean;
  wallpaperRate: number;
  // Community / GitHub Spices & Custom CSS
  activeSpices: string[];
  customCss: string;
}

export const DEFAULT_PLUGINS: PluginPreferences = {
  desktopStyle: "mint",
  enabledApplets: [],
  enabledExtensions: ["ext-window-snap", "ext-drag-opacity", "ext-spring-windows", "ext-dock-magnify"],
  panelPosition: "bottom",
  panelHeight: 44,
  panelOpacity: 82,
  dockMagnify: true,
  dockSize: 48,
  windowStyle: "mint",
  uiFont: "default",
  fontScale: 100,
  menuLabel: "Menu",
  menuBadge: "Ω",
  osName: "Omen",
  bootGreeting: "Welcome to Omen.",
  bootStyle: "fusion",
  bootSound: false,
  showBootSplash: true,
  showBootLogs: true,
  autoBootDesktop: false,
  bootSpeed: "normal",
  lockStyle: "lumen",
  idleLockMinutes: 3,
  turboMode: false,
  disableBlur: false,
  disableShadows: false,
  opaqueSurfaces: false,
  gpuAccel: true,
  fastImages: false,
  disablePan: false,
  pauseOnMaximized: true,
  pauseOnAnyWindow: false,
  lowMemoryMode: false,
  hibernateMinimized: false,
  wallpaperRate: 1,
  activeSpices: [],
  customCss: "",
};

export const VALID_APPLET_IDS = new Set<string>(PANEL_APPLETS.map((p) => p.id));
export const VALID_EXTENSION_IDS = new Set<string>(DESKTOP_EXTENSIONS.map((p) => p.id));

export function sanitizeUserCss(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .slice(0, 12000)
    .replace(/<\/?style[^>]*>/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/expression\s*\(/gi, "(")
    .replace(/@import\b[^;]*/gi, "")
    .replace(/behavior\s*:/gi, "");
}

export const DESKTOP_PROFILES: Array<{
  id: string;
  name: string;
  summary: string;
  accent?: string;
  plugins: Partial<PluginPreferences>;
  dock?: "floating" | "classic";
  animations?: boolean;
  motion?: boolean;
  effects?: boolean;
}> = [
  {
    id: "pure-mint",
    name: "Linux Mint (Minimal)",
    summary: "Single Menu button on taskbar, zero clutter, pure live wallpaper.",
    accent: "#86efac",
    plugins: {
      desktopStyle: "mint",
      windowStyle: "mint",
      bootStyle: "fusion",
      enabledApplets: [],
      enabledExtensions: ["ext-window-snap", "ext-drag-opacity", "ext-spring-windows"],
      panelPosition: "bottom",
      panelHeight: 44,
      turboMode: false,
      disableBlur: false,
      disableShadows: false,
      opaqueSurfaces: false,
      pauseOnMaximized: true,
    },
    dock: "classic",
    animations: true,
    motion: true,
  },
  {
    id: "macos-sequoia",
    name: "macOS Sequoia",
    summary: "Top menu bar, magnifying bottom dock, traffic lights, Spotlight & Launchpad.",
    accent: "#60a5fa",
    plugins: {
      desktopStyle: "macos",
      windowStyle: "macos",
      bootStyle: "macos",
      lockStyle: "macos",
      dockMagnify: true,
      dockSize: 50,
      enabledExtensions: ["ext-window-snap", "ext-drag-opacity", "ext-spring-windows", "ext-dock-magnify", "ext-center-titles"],
      panelPosition: "bottom",
      turboMode: false,
      disableBlur: false,
      disableShadows: false,
      opaqueSurfaces: false,
    },
    dock: "floating",
    animations: true,
    motion: true,
  },
  {
    id: "lumen-os",
    name: "Lumen-OS Fusion",
    summary: "Centered day wordmark, floating pill dock, right sidebar & snow/starfield glow.",
    accent: "#818cf8",
    plugins: {
      desktopStyle: "lumen",
      windowStyle: "minimal",
      bootStyle: "lumen",
      lockStyle: "lumen",
      dockMagnify: true,
      dockSize: 46,
      enabledExtensions: ["ext-window-snap", "ext-drag-opacity", "ext-spring-windows", "ext-dock-magnify", "ext-lumen-sidebar", "ext-desktop-day"],
      panelPosition: "bottom",
      turboMode: false,
      disableBlur: false,
      disableShadows: false,
    },
    dock: "floating",
    animations: true,
    motion: true,
    effects: true,
  },
  {
    id: "classic-cinnamon",
    name: "Full Linux Mint",
    summary: "Menu, Workspaces, Window List, Spotlight, Sound, Battery, Clock & Show Desktop.",
    accent: "#86efac",
    plugins: {
      desktopStyle: "mint",
      windowStyle: "mint",
      enabledApplets: ["workspaces", "window-list", "spotlight-btn", "sound-mini", "battery-meter", "theme-toggle", "quick-settings", "clock", "show-desktop"],
      enabledExtensions: ["ext-window-snap", "ext-drag-opacity", "ext-spring-windows"],
      panelPosition: "bottom",
      panelHeight: 46,
      turboMode: false,
      disableBlur: false,
      disableShadows: false,
    },
    dock: "classic",
    animations: true,
  },
  {
    id: "turbo-fast",
    name: "Max FPS / Turbo",
    summary: "Zero blur, zero shadows, instant UI, system font, hibernate tabs & 1-button bar.",
    accent: "#4ade80",
    plugins: {
      desktopStyle: "mint",
      enabledApplets: [],
      enabledExtensions: ["ext-window-snap", "ext-compact-titlebar"],
      panelPosition: "bottom",
      panelHeight: 40,
      turboMode: true,
      disableBlur: true,
      disableShadows: true,
      opaqueSurfaces: true,
      gpuAccel: true,
      fastImages: true,
      hibernateMinimized: true,
      pauseOnMaximized: true,
      lowMemoryMode: true,
      uiFont: "system",
      bootSpeed: "fast",
    },
    dock: "classic",
    animations: false,
    motion: false,
    effects: false,
  },
];
