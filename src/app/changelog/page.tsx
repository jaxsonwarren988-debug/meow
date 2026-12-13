import type { Metadata } from "next";
import changelogData from "@/lib/changelog.json";
import type { ChangelogEntry } from "@/lib/types";
import { SiteHeader } from "@/components/site-header";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Updates — GalaxyV7" };

const omenV12: ChangelogEntry = {
  key: "12.0-omen",
  title: "Omen 12.0 — Renamed, Cinematic Boot & Origin-Hiding Launcher",
  date: "Latest",
  sections: [
    { area: "Rebranded to OMEN", items: ["OS renamed to Omen everywhere (default Ω emblem) with a dedicated naming editor in Settings → Profile & Lux and Plugins → Names & UI", "Tab cloaks to a classroom title/icon by default so game origins never show in the tab strip"] },
    { area: "Cinematic Boot", items: ["Rebuilt the boot into a multi-stage cinematic sequence: canvas warp-starfield that accelerates, letter-by-letter glitch logo reveal, scanning lines, rotating fusion reactor, ring progress, typed [ OK ] kernel logs, optional Web Audio chime, white-flash handoff and 4 styles (Fusion / Lumen / macOS / Mint)", "Double-tap Enter or click anywhere to skip; auto-enters desktop when ready"] },
    { area: "Origin-Hiding Game Launcher", items: ["New /g/* streaming proxy serves all 555 games through Omen's own origin with <base> rewriting, immutable asset caching & friendly error cards — the upstream origin never appears in the address bar or inspector", "Game viewers now have 18s watchdogs that replace blank screens with Retry / Open-in-tab error cards; Slate shows a slow-load note after 10s"] },
    { area: "Cleaner Menu", items: ["Dev/diagnostic apps (Connection Check, Contrast Lab, Test, What's New, Changelog, Links, GeForce) are hidden from the Menu by default and only appear on search", "Menu footer reduced to your Lux profile + lock button"] },
    { area: "More Real Plugins & Apps", items: ["New functional plugins: RAM Meter, Screen Screenshot (native capture API → PNG), Battery Saver, Night Light, High Contrast, Reduce Motion, Moving Glass Sheen, Lumify Mini Player desklet, Omen Aurora Glow FX", "9 new GitHub spices: One Dark, Synthwave '84, Ayu Mirage, Monokai, Palenight, Solarized Light, PaperColor Light, Base16 Ocean", "4 new native Linux apps: Paint (canvas → PNG), Text Editor (VFS-synced), Media Player (IndexedDB), Gallery — plus 35+ new App Store web apps across News, Tools, Design, Coding, Media, Social, Education, Shopping & Travel"] },
    { area: "Flashier UI", items: ["Sheen sweeps on buttons & glass panels, spring card lifts, staggered menu rows, animated page entrances & bouncy toasts", "Night Light / High Contrast / Reduce Motion extensions apply real CSS effects"] },
  ],
};

const fusionV11: ChangelogEntry = {
  key: "11.0-galaxy-lumen-fusion",
  title: "Galaxy × Lumen OS 11.0 · Fusion + macOS Style",
  date: "Latest",
  sections: [
    { area: "Combined with Lumen (moderncentral.b-cdn.net)", items: ["Flashy new Fusion Boot Screen combining Lumen's warp-speed starfield & glowing typography with Galaxy's live last-wallpaper boot, 3-ring fusion reactor, [ OK ] logs, optional Web Audio startup chime & double-tap Enter skip (4 styles: Fusion, Lumen, macOS, Mint)", "Lumen-Play Console (/play): PS5-inspired horizontal game launcher with dynamic backdrop, arrow-key navigation, 555 games & 8 Cloud Gaming / VM cards (Xbox Cloud, GeForce NOW, Fortnite, Rocket League, Roblox, Crunchyroll, Browserling, AppOnFly)", "Ciri & AI Hub (/ai): interactive on-device Ciri OS assistant (switches OS styles, themes, Turbo, snow/petals, wallpapers, live weather, VFS notes, math & launches apps) + all 12 Lumen AI providers", "Lumen Community Chat (/chat): real PostgreSQL-backed multi-channel chat with replies, emoji reactions, +5 Lux rewards & equipped Lux cosmetics", "Lux Cosmetic Shop (/shop): daily +120 Lux claim, promo codes (FUSION, LUMEN, GALAXY11, WINTER, MACOS), 28 accessories/aura rings/tags/colors/fonts", "Lumen Weather (/weather): live Open-Meteo city search, hourly strip, 7-day forecast, °F/°C toggle & saved cities", "Lumen Day Wordmark Lock Screen & Desktop HUD (all 7 original day PNGs), Right Quick-Access Sidebar (Jump Back In + Lumify audio + Updates), 15 instant 0 KB gradient wallpapers & Lumen Snow particle mode"] },
    { area: "macOS Sequoia Desktop Style", items: ["Full switchable Desktop Styles: Linux Mint (minimal default), macOS Sequoia & Lumen-OS Fusion", "Translucent macOS Top Menu Bar with interactive Apple/System, File, View, Window & Go dropdowns + tray icons & live clock", "Centered floating macOS Dock with smooth proximity magnification, squircle icons, bounce-on-launch & running dots", "Universal Spotlight Search (Ctrl/⌘+K or Alt+Space) with app search, quick OS actions, live math & web search", "Full-screen Launchpad app drawer & Mission Control (Alt+G) window overview"] },
    { area: "Plugins, Settings & Graphics", items: ["Expanded to 20 Panel Applets, 10 Desklets (incl. Weather & Day Wordmark), 17 Extensions (incl. Spring Physics, Dock Magnify, Lumen Sidebar, Idle Auto-Lock) & 22 GitHub Spices", "Overhauled Settings into a 12-section searchable Control Center controlling every feature, style, dock pin, boot/lock option, profile & backup", "Upgraded glassmorphism with specular highlights, spring easing, better typography legibility & smooth GPU animations"] },
    { area: "Bug Fixes", items: ["Fixed menuStyle 'launchpad' being ignored in Desktop", "Fixed Slate Browser keydown listener re-binding on every render + guarded URL parsing", "Fixed Lethe Diagnostics /pyrite/ navigation to use full document load", "Fixed Settings backup restore to pass force: true so savedAt never rejects imported snapshots", "Updated /api/health metadata and embedded iframe detection"] },
  ],
};

const mintUltra: ChangelogEntry = {
  key: "10.0-mint-ultra",
  title: "GalaxyOS 10.0 · Mint Ultra, App Store & Live Boot",
  date: "Latest",
  sections: [
    { area: "Live Wallpapers Fixed", items: ["Added strict allowlist /api/desktophut/media streaming proxy with HTTP 206 Range requests & Content-Disposition: inline so DesktopHut MP4s always play live", "Defaulted to real looping Northern Lights video (MP4 + WebM fallback) and decoupled live wallpaper motion from UI window transitions", "Added automatic fallbackVideo retry, muted autoplay unlock on first click/key, and smooth fade-in with zero black flicker", "Added dedicated 'My Live Uploads' gallery showing all uploaded live videos, animated GIFs, animated WebPs, APNGs, static photos & saved live URLs with rename/delete/live preview"] },
    { area: "Bulletproof Persistence (Never Resets)", items: ["Added monotonic savedAt timestamps + localStorage backup + persistent x-galaxy-visitor UUID fallback so fresh/default server rows NEVER overwrite saved user settings", "Added POST /api/state support for navigator.sendBeacon on page close/reload plus automatic local-to-server push sync", "Stored all uploaded images, GIFs & videos in IndexedDB (local-image:/local-video:) so localStorage never hits its 5 MB quota", "Fixed HTTP vs HTTPS SameSite cookie flags in session.ts and cross-iframe postMessage + BroadcastChannel sync"] },
    { area: "Pure Menu Desktop & Naming", items: ["Removed Browser, Pyrite, Terminal & Wallpapers icons from the desktop screen — 100% pure live wallpaper with everything launched from the single Menu button", "Added custom naming for the Menu button text, Menu badge/emoji, OS name, boot greeting & ANY built-in, installed, or custom app"] },
    { area: "GitHub Spices, Tweaks & Speed", items: ["Added 18 instant GitHub/community tweak & theme packs (Catppuccin, Tokyo Night, Gruvbox, Dracula, Nord, Rosé Pine, Everforest, WhiteSur macOS, Fluent Mica, Hyprland Neon, OLED Black, Chromebook Zero-Lag, GameMode, CRT Scanlines, Transparent Menu) + live /api/spices GitHub search + raw CSS/JSON importer + live Custom CSS editor", "Expanded to 16 Panel Applets, 8 Desklets, 12 Extensions & 15+ real FPS/speed tweaks (GPU acceleration, opaque surfaces, pause video on maximize/open window, playback rate, low-memory mode, hibernate minimized tabs, native system font)", "Switched window & desklet dragging to direct GPU translate3d() DOM updates (zero React re-renders per mouse move)"] },
    { area: "App Store & Last-Wallpaper Boot", items: ["Rebuilt /apps into a 55+ app Software Manager with 1-click Install/Uninstall directly into the Linux Mint Menu, custom app builder & inline renaming", "Turned the loading screen (/) and quick /os startup splash into a Linux-style boot screen over the exact last wallpaper used (with pre-hydration instant paint)"] },
  ],
};

const mintLite: ChangelogEntry = {
  key: "9.0-mint-lite",
  title: "GalaxyOS 9.0 · Mint Lite, Plugins & DesktopHut",
  date: "Latest",
  sections: [
    { area: "White-Screen Fixes", items: ["Fixed Pyrite RSC navigation bug in Apps & Terminal (full document load instead of broken Next.js RSC fetch)", "Upgraded /pyrite/ bridge with /pyrite → /pyrite/ redirect, HEAD handler, explicit ./_app/ rewriting, dark head CSS & 3-minute memory cache", "Added SSRF-safe /api/embed-check so blocked sites (Discord, Amazon, Gemini, YouTube, GeForce NOW, etc.) show instant dark/light launch cards instead of blank white frames", "Removed redundant sandbox attribute on trusted same-origin internal iframes for max speed", "Eliminated white iframe backgrounds during loading across AppViewer, Slate & Game Library"] },
    { area: "Minimal Single-Button Taskbar", items: ["Removed every extra button from the default taskbar — only the Linux Mint Menu button remains", "Removed default top bar and welcome overlay bloat so your live wallpaper stays unobstructed", "Added live Running Windows strip inside the Mint Menu so minimized apps are always easy to restore"] },
    { area: "Linux Mint Plugins & Speed Tweaks (/plugins)", items: ["12 toggleable & reorderable Panel Applets (Window List, Quick Launchers, 4 Workspaces, Ambient Audio, FPS Meter, Clock, Theme Switch, Control Center, Show Desktop, etc.)", "6 draggable Desktop Desklets (Clock, Sticky Notes, Focus Timer, System Monitor, Quick Search, Focus Quote)", "8 Desktop Extensions (Edge Snapping, Desktop Icons, Hot Corner, Auto-Hide Panel, Dim Inactive, Transparent Drag, Optional Top Bar, Double-Click Icons)", "Performance Tweaks: 1-click Turbo Fast Mode, Disable Compositor Blur, Flat Shadows, Hibernate Minimized Windows & 4 instant layout profiles"] },
    { area: "DesktopHut Live Wallpapers (/wallpapers)", items: ["Integrated live desktophut.com browser with 16 categories, SafeSearch search, pagination & server cache", "Zero-lag hover-to-play preview videos on cards", "Automatic HD MP4 player & full download resolver with one-click Set Live Background"] },
  ],
};

const cinnamonGlass: ChangelogEntry = {
  key: "8.0-cinnamon-glass",
  title: "GalaxyOS 8.0 · Cinnamon Glass Overhaul",
  date: "Latest",
  sections: [
    { area: "Desktop & Linux Mint Menu", items: ["Authentic 3-column Linux Mint Cinnamon application menu with favorites rail, hover categories, keyboard navigation (Alt+M) & description footer", "Freely draggable desktop icons with 16px grid snapping, persisted in PostgreSQL & localStorage", "Edit Mode lets you remove desktop icons, dock buttons & topbar buttons, reorder the dock, align icons, or restore defaults anytime", "4 draggable, removable desktop widgets: Clock, Sticky Note, Mini Focus Timer & System Info", "Quick Settings Control Center popover and local glass Lock Screen"] },
    { area: "Sandboxed Linux Terminal (/terminal)", items: ["Powered by xterm.js + FitAddon with 5 terminal color themes and font size controls", "Persistent browser-only virtual filesystem in localStorage (zero host OS access, clearly badged)", "40+ commands including ls, cd, pwd, cat, echo (with > and >>), mkdir, touch, rm, cp, mv, tree, find, grep, head, tail, wc, stat, chmod, neofetch, calc, ping, theme, wallpaper, open", "Built-in nano modal text editor with Ctrl+S save & Ctrl+X exit, Tab autocomplete, history & pipes"] },
    { area: "New Built-in Apps (/files & /tools)", items: ["Virtual File Explorer (/files) synced live with the Terminal via BroadcastChannel", "Utilities Hub (/tools) with Calculator, Pomodoro Focus Timer with chime, VFS Quick Notes, live FPS/DB/Cache System Monitor & Color/Unit converter"] },
    { area: "Wallpaper Engine & Dark/Light Mode", items: ["SafeSearch /api/wallpapers/search supporting Wikimedia Commons (free, no key), Unsplash, Pexels & Pixabay via .env variables with curated 4K fallback", "IndexedDB LRU wallpaper blob cache (120 MB cap) + Intersection Observer infinite scroll + skeleton loaders", "GPU-friendly Canvas2D live particle engine (petals, rain, stars, fireflies, aurora) + tunable HDR vibrancy boost", "Full high-contrast Dark & Light glass modes across every route"] },
  ],
};

const fluidGlass: ChangelogEntry = {
  key: "7.1-fluid-glass",
  title: "Fluid Glass redesign",
  date: "December 2026",
  sections: [
    { area: "Design system", items: ["New translucent surface, spacing, radius, and motion tokens across every route", "Responsive navigation capsule with a mobile drawer and keyboard controls", "Page transitions, lift/press micro-interactions, and consistent focus rings"] },
    { area: "Wallpapers", items: ["Ten 3840×2160 scenes across Anime, Nature, Abstract, and Live", "Per-file 4K WebP and 10-bit HDR-ready AVIF downloads", "Verified 31 MB ZIP pack with live samples, credits, and ChromeOS instructions"] },
    { area: "Performance", items: ["720px thumbnails in the gallery; 1920px preview and 4K master loaded only when needed", "Live video attaches after apply, selects H.264 or WebM, and pauses when hidden or on low power", "Immutable caching for wallpaper, audio, font, and icon assets"] },
    { area: "Fixes & accessibility", items: ["Restored /books/gmes/ game paths", "Skip link, main-content target, ARIA labels, and non-nested catalog cards", "Reduced motion, high contrast, and reduced transparency support"] },
  ],
};

const rebuild: ChangelogEntry = {
  key: "v7-rebuild",
  title: "GalaxyV7 Rebuilt",
  date: "This release",
  sections: [
    { area: "Foundation", items: ["Rebuilt every route with Next.js App Router and React", "Added PostgreSQL persistence through Drizzle ORM", "Restored all local fonts, icons, backgrounds, app artwork, and 555 catalog thumbnails"] },
    { area: "Desktop", items: ["Draggable, resizable, minimizable, maximizable windows", "Taskbar indicators, snap previews, context menus, notifications", "Custom apps, themes, backgrounds, and saved preferences"] },
    { area: "Apps & Library", items: ["Restored the complete app catalog with search, filters, and pins", "Restored all 555 library entries with favorites, recents, random launch, and embeds", "Rebuilt Slate with tabs, history, bookmarks, search engines, and browser controls"] },
    { area: "Everything else", items: ["Rebuilt Links, Settings, Launch, Lethe, Contrast, and diagnostics", "Added database-backed state, launch events, link clicks, and page visits", "Responsive layouts and reduced-motion support"] },
  ],
};

const entries = [omenV12, fusionV11, mintUltra, mintLite, cinnamonGlass, fluidGlass, rebuild, ...(changelogData as ChangelogEntry[])];

export default function ChangelogPage() {
  return <><SiteHeader/><main className="page page-narrow"><div className="changelog"><p className="eyebrow"><Icon name="sparkles" size={13}/> Release notes</p><h1 className="page-heading">What&apos;s new?</h1><p className="page-subtitle" style={{marginBottom:30}}>Every improvement, fix, and new feature in the Galaxy universe.</p>{entries.map((entry) => <article key={entry.key} className="update-card"><div className="update-head"><div><h2>{entry.title}</h2><span className="update-date">{entry.date}</span></div><span className="update-key">{entry.key}</span></div>{entry.sections.map((section) => <section key={section.area} className="update-section"><h3 className="update-area">{section.area}</h3><ul className="update-items">{section.items.map((item) => <li key={item}>{item}</li>)}</ul></section>)}</article>)}</div></main></>;
}
