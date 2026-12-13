/**
 * GalaxyOS App Store (Software Manager) Catalog
 * Curated browser apps and website shortcuts. Store actions pin launchers into the Omen menu; they do not install native packages.
 */

import type { IconName } from "@/components/icons";

export type StoreCategory =
  | "All"
  | "Installed"
  | "Saved"
  | "AI"
  | "Coding"
  | "Creativity"
  | "Productivity"
  | "Media"
  | "Games"
  | "Social"
  | "Education"
  | "Shopping"
  | "News"
  | "Tools"
  | "Design";

export interface StoreApp {
  id: string;
  name: string;
  url: string;
  category: Exclude<StoreCategory, "All" | "Installed" | "Saved">;
  menuCategory: "Internet" | "Media" | "Games" | "System" | "Accessories" | "Preferences";
  description: string;
  image?: string;
  glyph: IconName;
  color: string;
  featured?: boolean;
  builtin?: boolean;
  tag?: string;
}

export const STORE_CATEGORIES: StoreCategory[] = [
  "All",
  "Installed",
  "Saved",
  "AI",
  "Coding",
  "Design",
  "Creativity",
  "Productivity",
  "Tools",
  "News",
  "Media",
  "Games",
  "Social",
  "Education",
  "Shopping",
];

export const STORE_APPS: StoreApp[] = [
  // Built-in native Galaxy × Lumen apps
  { id: "builtin-play", name: "Lumen-Play Console", url: "/play", category: "Games", menuCategory: "Games", description: "PS5-inspired console launcher for 555 games & cloud gaming.", image: "/wallpapers/lofi-rooftop-thumb.webp", glyph: "game", color: "#3b82f6", builtin: true, featured: true, tag: "Lumen" },
  { id: "builtin-singularity-arcade", name: "Singularity Arcade", url: "/books", category: "Games", menuCategory: "Games", description: "12 original canvas games bundled from the inspected Singularity repository; lazy-loaded into the Game Library.", glyph: "gamepad", color: "#8de0c6", builtin: true, tag: "Integrated games" },
  { id: "builtin-ai", name: "Ciri & AI Hub", url: "/ai", category: "AI", menuCategory: "Internet", description: "Lumen's Ciri OS assistant + 12 top AI platforms in one hub.", image: "/wallpapers/liquid-glass-thumb.webp", glyph: "sparkles", color: "#c084fc", builtin: true, featured: true, tag: "Lumen" },
  { id: "builtin-chat", name: "Lumen Chat", url: "/chat", category: "Social", menuCategory: "Internet", description: "Live multi-channel community chat with Lux badges & reactions.", image: "/wallpapers/neon-rain-thumb.webp", glyph: "globe", color: "#818cf8", builtin: true, featured: true, tag: "Lumen" },
  { id: "builtin-shop", name: "Lux Cosmetic Shop", url: "/shop", category: "Creativity", menuCategory: "Preferences", description: "Claim daily Lux, redeem codes & equip avatar crowns, rings & tags.", image: "/wallpapers/sakura-observatory-thumb.webp", glyph: "star", color: "#facc15", builtin: true, tag: "Lumen" },
  { id: "builtin-weather", name: "Lumen Weather", url: "/weather", category: "Productivity", menuCategory: "Accessories", description: "Live city weather, hourly curve & 7-day forecast.", image: "/wallpapers/cloud-sanctuary-thumb.webp", glyph: "sun", color: "#38bdf8", builtin: true, tag: "Lumen" },
  { id: "builtin-network", name: "Network & Security", url: "/network", category: "Productivity", menuCategory: "Accessories", description: "DNS, RDAP, URL inspection & local .pcap file analyzer with honest browser limits.", glyph: "shield", color: "#4ade80", builtin: true, tag: "System" },
  { id: "builtin-planner", name: "Calendar & Tasks", url: "/planner", category: "Productivity", menuCategory: "Accessories", description: "Task planning, calendar month view & quick notes in the virtual filesystem.", glyph: "clock", color: "#7dd3fc", builtin: true, tag: "Productivity" },
  { id: "builtin-devtools", name: "Developer Tools", url: "/dev", category: "Coding", menuCategory: "Accessories", description: "JSON formatter, line diff viewer & browser storage information.", glyph: "code", color: "#facc15", builtin: true, tag: "Developer" },
  { id: "builtin-github-discovery", name: "Open Source Projects", url: "/apps#open-source-projects", category: "Coding", menuCategory: "Internet", description: "Explore and search Rust, Linux, WASM, and creative coding projects directly in the App Store website.", glyph: "code", color: "#b59aff", builtin: true, tag: "Website feature" },
  { id: "builtin-browser-toolkit", name: "Browser Dev Toolkit", url: "/devtools", category: "Coding", menuCategory: "Accessories", description: "Local IPv4 CIDR calculator, Web Crypto digest, UTF-8 Base64, and pasted header parser.", glyph: "wrench", color: "#60d9ba", builtin: true, tag: "Local tools" },
  { id: "builtin-plugincatalog", name: "Plugin Catalog", url: "/plugins/catalog", category: "Productivity", menuCategory: "Preferences", description: "Review permissions and enable, disable, or remove local plugins safely.", glyph: "puzzle", color: "#c084fc", builtin: true, tag: "System" },
  { id: "builtin-paint", name: "Paint", url: "/paint", category: "Creativity", menuCategory: "Accessories", description: "Native Omen canvas painting app — export PNGs.", glyph: "palette", color: "#f472b6", builtin: true, tag: "Linux App" },
  { id: "builtin-editor", name: "Text Editor", url: "/editor", category: "Productivity", menuCategory: "Accessories", description: "Edit sandboxed virtual files (syncs with Terminal & Files).", glyph: "edit", color: "#7dd3fc", builtin: true, tag: "Linux App" },
  { id: "builtin-media", name: "Media Player", url: "/media", category: "Media", menuCategory: "Media", description: "Play local & URL video/audio stored in IndexedDB.", glyph: "film", color: "#fb923c", builtin: true, tag: "Linux App" },
  { id: "builtin-gallery", name: "Gallery", url: "/gallery", category: "Design", menuCategory: "Accessories", description: "Upload & browse on-device images.", glyph: "image", color: "#a78bfa", builtin: true, tag: "Linux App" },
  { id: "builtin-pyrite", name: "Pyrite Movies", url: "/pyrite/", category: "Media", menuCategory: "Media", description: "Browse & stream movies and TV shows via fast local bridge.", image: "/wallpapers/neon-rain-thumb.webp", glyph: "film", color: "#fb923c", builtin: true, featured: true, tag: "Built-in" },
  { id: "builtin-ripple", name: "Ripple Audio", url: "/ripple", category: "Media", menuCategory: "Media", description: "Ambient tracks, live SomaFM radio & local music player.", image: "/wallpapers/sakura-observatory-thumb.webp", glyph: "music", color: "#a78bfa", builtin: true, featured: true, tag: "Built-in" },
  { id: "builtin-terminal", name: "Linux Terminal", url: "/terminal", category: "Coding", menuCategory: "System", description: "Sandboxed xterm.js shell with persistent virtual filesystem.", image: "/wallpapers/midnight-thumb.webp", glyph: "terminal", color: "#4ade80", builtin: true, featured: true, tag: "Built-in" },
  { id: "builtin-wallpapers", name: "Wallpaper Studio", url: "/wallpapers", category: "Creativity", menuCategory: "Preferences", description: "DesktopHut live wallpapers, 4K gallery & your live uploads.", image: "/wallpapers/cloud-sanctuary-thumb.webp", glyph: "image", color: "#f472b6", builtin: true, tag: "Built-in" },
  { id: "builtin-plugins", name: "Plugins & Tweaks", url: "/plugins", category: "Productivity", menuCategory: "Preferences", description: "Linux Mint applets, desklets, GitHub spices & FPS tweaks.", image: "/wallpapers/liquid-glass-thumb.webp", glyph: "puzzle", color: "#86efac", builtin: true, tag: "Built-in" },
  { id: "builtin-files", name: "File Explorer", url: "/files", category: "Productivity", menuCategory: "Accessories", description: "Browse and edit virtual files synced with Terminal.", image: "/wallpapers/alpine-mirror-thumb.webp", glyph: "folder", color: "#fbbf24", builtin: true, tag: "Built-in" },
  { id: "builtin-tools", name: "Utilities Hub", url: "/tools", category: "Productivity", menuCategory: "Accessories", description: "Calculator, Pomodoro timer, notes, FPS monitor & converter.", image: "/wallpapers/desert-dunes-thumb.webp", glyph: "wrench", color: "#38bdf8", builtin: true, tag: "Built-in" },
  { id: "builtin-obsidian-vault", name: "Obsidian Vault", url: "/obsidian", category: "Productivity", menuCategory: "Accessories", description: "Edit Markdown in a user-selected local vault folder; no Obsidian sync or upload.", glyph: "note", color: "#b79cff", builtin: true, tag: "Local files" },
  { id: "builtin-notes", name: "Notes", url: "/notes", category: "Productivity", menuCategory: "Accessories", description: "Create, search, tag, and automatically save local notes.", glyph: "note", color: "#9dd7c8", builtin: true, tag: "Built-in" },
  { id: "builtin-tasks", name: "Tasks", url: "/tasks", category: "Productivity", menuCategory: "Accessories", description: "Priorities, due dates, filters, and local autosave.", glyph: "check", color: "#a8c9ae", builtin: true, tag: "Built-in" },
  { id: "builtin-clock-focus", name: "Clock & Focus", url: "/clock", category: "Productivity", menuCategory: "Accessories", description: "Local clock, focus timer, and stopwatch.", glyph: "clock", color: "#8bbeca", builtin: true, tag: "Built-in" },
  { id: "builtin-calculator", name: "Calculator", url: "/calculator", category: "Tools", menuCategory: "Accessories", description: "Safe arithmetic and local unit conversion.", glyph: "calculator", color: "#91b7de", builtin: true, tag: "Built-in" },
  { id: "builtin-json-studio", name: "JSON Studio", url: "/json", category: "Coding", menuCategory: "Accessories", description: "Format, minify, validate, and save JSON locally.", glyph: "code", color: "#deb782", builtin: true, tag: "Built-in" },
  { id: "builtin-markdown", name: "Markdown Editor", url: "/markdown", category: "Productivity", menuCategory: "Accessories", description: "Edit Markdown with a safe preview and local autosave.", glyph: "edit", color: "#b6a9dc", builtin: true, tag: "Built-in" },
  { id: "builtin-text-diff", name: "Text Diff Lab", url: "/diff", category: "Coding", menuCategory: "Accessories", description: "Compare local text using a worker and optional Rust/WASM build.", glyph: "code", color: "#8dd2c0", builtin: true, tag: "Built-in" },

  // External web apps (pinning stores a website launcher in the Omen menu).
  // AI
  { id: "store-gemini", name: "Google Gemini", url: "https://gemini.google.com/app", category: "AI", menuCategory: "Internet", description: "Google's AI assistant for writing, coding & brainstorming.", image: "/img/11.png", glyph: "sparkles", color: "#60a5fa", featured: true, tag: "Popular" },
  { id: "store-chatgpt", name: "ChatGPT", url: "https://chatgpt.com/", category: "AI", menuCategory: "Internet", description: "Conversational AI assistant for study, code & research.", glyph: "sparkles", color: "#34d399", featured: true, tag: "Popular" },
  { id: "store-claude", name: "Claude AI", url: "https://claude.ai/", category: "AI", menuCategory: "Internet", description: "Helpful AI assistant for deep reasoning, writing & coding.", glyph: "sparkles", color: "#f59e0b" },
  { id: "store-perplexity", name: "Perplexity", url: "https://www.perplexity.ai/", category: "AI", menuCategory: "Internet", description: "AI-powered answer & research engine with live citations.", glyph: "search", color: "#2dd4bf" },
  { id: "store-grok", name: "Grok", url: "https://grok.com", category: "AI", menuCategory: "Internet", description: "Fast AI chat and real-time search assistant.", image: "/img/13.jpeg", glyph: "zap", color: "#e2e8f0" },
  { id: "store-copilot", name: "Microsoft Copilot", url: "https://copilot.microsoft.com", category: "AI", menuCategory: "Internet", description: "Microsoft's AI assistant (from Lumen AI Hub).", glyph: "sparkles", color: "#38bdf8", tag: "Lumen" },
  { id: "store-deepseek", name: "DeepSeek", url: "https://chat.deepseek.com", category: "AI", menuCategory: "Internet", description: "Reasoning & coding AI model (from Lumen AI Hub).", glyph: "code", color: "#818cf8", tag: "Lumen" },
  { id: "store-pi", name: "Pi AI", url: "https://pi.ai", category: "AI", menuCategory: "Internet", description: "Personal conversational AI (from Lumen AI Hub).", glyph: "sparkles", color: "#86efac" },
  { id: "store-you", name: "You.com", url: "https://www.you.com", category: "AI", menuCategory: "Internet", description: "AI search & agent workspace (from Lumen AI Hub).", glyph: "search", color: "#a78bfa" },
  { id: "store-poe", name: "Poe", url: "https://poe.com", category: "AI", menuCategory: "Internet", description: "Multi-model AI bot hub (from Lumen AI Hub).", glyph: "sparkles", color: "#c084fc" },
  { id: "store-meta-ai", name: "Meta AI", url: "https://www.meta.ai", category: "AI", menuCategory: "Internet", description: "Llama-powered AI assistant (from Lumen AI Hub).", glyph: "sparkles", color: "#3b82f6" },
  { id: "store-character", name: "Character.AI", url: "https://character.ai", category: "AI", menuCategory: "Internet", description: "Interactive AI characters & stories (from Lumen AI Hub).", glyph: "sparkles", color: "#f472b6" },
  { id: "store-squibler", name: "Squibler AI", url: "https://www.squibler.io/ai-text-generator/", category: "AI", menuCategory: "Accessories", description: "Story and text generator workspace.", image: "/img/20.png", glyph: "edit", color: "#818cf8" },

  // Coding
  { id: "store-vscode", name: "VS Code Web", url: "https://vscode.dev/", category: "Coding", menuCategory: "System", description: "Lightweight Visual Studio Code running right in your browser.", image: "/img/22.png", glyph: "code", color: "#38bdf8", featured: true, tag: "Dev" },
  { id: "store-github", name: "GitHub", url: "https://github.com", category: "Coding", menuCategory: "System", description: "Explore open-source repos, themes, tweaks & code.", image: "/img/12.png", glyph: "code", color: "#e2e8f0", featured: true },
  { id: "store-codepen", name: "CodePen", url: "https://codepen.io/pen/", category: "Coding", menuCategory: "System", description: "Instant live HTML, CSS & JavaScript sandbox.", glyph: "code", color: "#a78bfa" },
  { id: "store-stackblitz", name: "StackBlitz", url: "https://stackblitz.com/", category: "Coding", menuCategory: "System", description: "Full-stack web IDE powered by WebContainers.", glyph: "zap", color: "#60a5fa" },
  { id: "store-cyberchef", name: "CyberChef", url: "https://gchq.github.io/CyberChef/", category: "Coding", menuCategory: "Accessories", description: "The Cyber Swiss Army Knife for encoding, hashing & JSON.", glyph: "wrench", color: "#4ade80" },
  { id: "store-scratch", name: "Scratch Studio", url: "https://scratch.mit.edu/projects/editor/", category: "Coding", menuCategory: "Accessories", description: "Create interactive stories, games & animations.", glyph: "puzzle", color: "#fbbf24" },

  // Creativity
  { id: "store-photopea", name: "Photopea", url: "https://www.photopea.com/", category: "Creativity", menuCategory: "Accessories", description: "Full Photoshop-compatible photo & PSD editor in browser.", glyph: "image", color: "#34d399", featured: true, tag: "Editor" },
  { id: "store-excalidraw", name: "Excalidraw", url: "https://excalidraw.com/", category: "Creativity", menuCategory: "Accessories", description: "Fast virtual whiteboard for hand-drawn diagrams & sketches.", glyph: "edit", color: "#818cf8", featured: true },
  { id: "store-pixlr", name: "Pixlr", url: "https://pixlr.com/", category: "Creativity", menuCategory: "Accessories", description: "Quick cloud photo editor, filters & templates.", image: "/img/18.png", glyph: "palette", color: "#22d3ee" },
  { id: "store-canva", name: "Canva", url: "https://www.canva.com/", category: "Creativity", menuCategory: "Accessories", description: "Design posters, slides, wallpapers & graphics.", glyph: "palette", color: "#06b6d4" },
  { id: "store-figma", name: "Figma", url: "https://www.figma.com/", category: "Creativity", menuCategory: "Accessories", description: "Collaborative interface & UI design workspace.", glyph: "layout", color: "#f472b6" },
  { id: "store-squoosh", name: "Squoosh", url: "https://squoosh.app/", category: "Creativity", menuCategory: "Accessories", description: "Compress & convert images to WebP/AVIF locally.", glyph: "image", color: "#fb7185" },
  { id: "store-musiclab", name: "Chrome Music Lab", url: "https://musiclab.chromeexperiments.com/", category: "Creativity", menuCategory: "Media", description: "Make beats, melodies & synth loops right in the browser.", glyph: "music", color: "#fb923c" },
  { id: "store-desktophut", name: "DesktopHut Web", url: "https://www.desktophut.com/", category: "Creativity", menuCategory: "Preferences", description: "25,000+ free 4K live wallpapers website.", glyph: "image", color: "#86efac" },

  // Productivity
  { id: "store-monkeytype", name: "Monkeytype", url: "https://monkeytype.com/", category: "Productivity", menuCategory: "Accessories", description: "Minimalist, customizable typing speed test.", glyph: "terminal", color: "#facc15", featured: true },
  { id: "store-notion", name: "Notion", url: "https://www.notion.so/", category: "Productivity", menuCategory: "Accessories", description: "Connected workspace for notes, docs & tasks.", glyph: "note", color: "#e2e8f0" },
  { id: "store-tldr", name: "PDF24 Tools", url: "https://tools.pdf24.org/", category: "Productivity", menuCategory: "Accessories", description: "Free PDF merge, compress, split & converter suite.", glyph: "file", color: "#60a5fa" },

  // Media
  { id: "store-youtube", name: "YouTube", url: "https://www.youtube.com/", category: "Media", menuCategory: "Media", description: "Watch videos, live streams, music & tutorials.", glyph: "play", color: "#ef4444", featured: true },
  { id: "store-spotify", name: "Spotify Web", url: "https://open.spotify.com/", category: "Media", menuCategory: "Media", description: "Stream music, playlists & podcasts.", glyph: "music", color: "#22c55e" },
  { id: "store-twitch", name: "Twitch", url: "https://www.twitch.tv/", category: "Media", menuCategory: "Media", description: "Live gaming, music & creative broadcasts.", glyph: "film", color: "#a855f7" },
  { id: "store-aniwatch", name: "AniWatch", url: "https://ww2.aniwatch.fit/", category: "Media", menuCategory: "Media", description: "Anime streaming portal.", image: "/img/3.png", glyph: "film", color: "#facc15" },
  { id: "store-vidlink", name: "VidLink", url: "https://vidlink.pro/", category: "Media", menuCategory: "Media", description: "Media streaming player.", image: "/img/28.png", glyph: "film", color: "#818cf8" },
  { id: "store-paramount", name: "Paramount+", url: "https://www.paramountplus.com", category: "Media", menuCategory: "Media", description: "Movies, shows & live sports streaming.", image: "/img/15.png", glyph: "film", color: "#3b82f6" },

  // Games
  { id: "store-xbox", name: "Xbox Cloud Gaming", url: "https://www.xbox.com/en-US/play", category: "Games", menuCategory: "Games", description: "Stream Xbox titles in browser (from Lumen-OS).", glyph: "game", color: "#22c55e", featured: true, tag: "Lumen" },
  { id: "store-roblox", name: "Roblox", url: "https://www.roblox.com/home", category: "Games", menuCategory: "Games", description: "Millions of 3D community games (from Lumen-OS).", glyph: "game", color: "#e2e8f0", tag: "Lumen" },
  { id: "store-fortnite", name: "Fortnite (Cloud)", url: "https://www.xbox.com/en-US/play/games/fortnite/BT5P2X999VH2", category: "Games", menuCategory: "Games", description: "Play Fortnite via Xbox Cloud (from Lumen-OS).", glyph: "zap", color: "#38bdf8", tag: "Lumen" },
  { id: "store-rocket", name: "Rocket League", url: "https://www.rocketleague.com/", category: "Games", menuCategory: "Games", description: "Arcade rocket-powered soccer (from Lumen-OS).", glyph: "game", color: "#f97316", tag: "Lumen" },
  { id: "store-crunchyroll", name: "Crunchyroll", url: "https://www.crunchyroll.com/", category: "Media", menuCategory: "Media", description: "Official anime streaming (from Lumen-OS).", glyph: "film", color: "#fb923c", tag: "Lumen" },
  { id: "store-browserling", name: "Browserling VM", url: "https://www.browserling.com/", category: "Coding", menuCategory: "System", description: "Sandboxed browser VM (from Lumen VM).", glyph: "monitor", color: "#60a5fa", tag: "Lumen" },
  { id: "store-apponfly", name: "AppOnFly Windows VM", url: "https://app.apponfly.com/trial", category: "Coding", menuCategory: "System", description: "Cloud Windows desktop trial (from Lumen-OS).", glyph: "monitor", color: "#818cf8", tag: "Lumen" },
  { id: "store-geforce", name: "GeForce NOW", url: "https://play.geforcenow.com/mall/", category: "Games", menuCategory: "Games", description: "Cloud PC gaming portal.", glyph: "zap", color: "#84cc16", featured: true },
  { id: "store-chess", name: "Chess.com", url: "https://www.chess.com/", category: "Games", menuCategory: "Games", description: "Play chess online, puzzles & lessons.", image: "/img/6.png", glyph: "game", color: "#84cc16" },
  { id: "store-lichess", name: "Lichess", url: "https://lichess.org/", category: "Games", menuCategory: "Games", description: "Free, ad-free open-source chess server.", glyph: "game", color: "#cbd5e1" },
  { id: "store-coolmath", name: "Cool Math Games", url: "https://coolmathgames.com", category: "Games", menuCategory: "Games", description: "Classic browser logic, strategy & skill games.", image: "/img/8.png", glyph: "game", color: "#38bdf8" },
  { id: "store-crazygames", name: "CrazyGames", url: "https://crazygames.com", category: "Games", menuCategory: "Games", description: "Instant 3D and arcade web games.", image: "/img/9.png", glyph: "game", color: "#a78bfa" },
  { id: "store-poki", name: "Poki", url: "https://poki.com/", category: "Games", menuCategory: "Games", description: "Curated online browser game playground.", image: "/img/19.png", glyph: "game", color: "#22d3ee" },
  { id: "store-y8", name: "Y8 Games", url: "https://www.y8.com/", category: "Games", menuCategory: "Games", description: "Retro and multiplayer web games.", image: "/img/25.png", glyph: "game", color: "#f87171" },
  { id: "store-galaxyclick", name: "Galaxy.Click", url: "https://galaxy.click/", category: "Games", menuCategory: "Games", description: "Open-source incremental & idle game hub.", image: "/img/10.png", glyph: "sparkles", color: "#c084fc" },
  { id: "store-demonin", name: "Demonin's Shop", url: "https://demonin.com/games/", category: "Games", menuCategory: "Games", description: "Indie incremental & web games.", image: "/img/26.jpg", glyph: "game", color: "#fbbf24" },

  // Education
  { id: "store-desmos", name: "Desmos Graphing", url: "https://www.desmos.com/calculator", category: "Education", menuCategory: "Accessories", description: "Interactive graphing, scientific & geometry calculator.", glyph: "calculator", color: "#22c55e" },
  { id: "store-geogebra", name: "GeoGebra", url: "https://www.geogebra.org/classic", category: "Education", menuCategory: "Accessories", description: "Dynamic math, 3D graphing & algebra tools.", glyph: "calculator", color: "#60a5fa" },
  { id: "store-wikipedia", name: "Wikipedia", url: "https://www.wikipedia.org/", category: "Education", menuCategory: "Internet", description: "The free, open encyclopedia.", glyph: "book", color: "#e2e8f0" },
  { id: "store-wolfram", name: "WolframAlpha", url: "https://www.wolframalpha.com/", category: "Education", menuCategory: "Accessories", description: "Computational knowledge & math solver.", glyph: "zap", color: "#fb923c" },
  { id: "store-earth", name: "Google Earth", url: "https://earth.google.com/web/", category: "Education", menuCategory: "Internet", description: "Explore the planet in 3D satellite imagery.", glyph: "globe", color: "#38bdf8" },
  { id: "store-archive", name: "Internet Archive", url: "https://archive.org/", category: "Education", menuCategory: "Internet", description: "Free digital library of books, retro games & media.", glyph: "book", color: "#94a3b8" },

  // Social & Shopping
  { id: "store-discord", name: "Discord", url: "https://discord.com/app", category: "Social", menuCategory: "Internet", description: "Voice, video & community chat servers.", image: "/img/30.png", glyph: "globe", color: "#818cf8" },
  { id: "store-reddit", name: "Reddit", url: "https://www.reddit.com/", category: "Social", menuCategory: "Internet", description: "Communities, discussions & news.", glyph: "globe", color: "#fb923c" },
  { id: "store-pinterest", name: "Pinterest", url: "https://www.pinterest.com/", category: "Social", menuCategory: "Internet", description: "Visual discovery & wallpaper inspiration.", image: "/img/17.png", glyph: "image", color: "#f43f5e" },
  { id: "store-tiktok", name: "TikTok", url: "https://www.tiktok.com", category: "Social", menuCategory: "Internet", description: "Short-form video feed.", image: "/img/21.png", glyph: "play", color: "#f472b6" },
  { id: "store-x", name: "X (Twitter)", url: "https://x.com", category: "Social", menuCategory: "Internet", description: "Real-time posts and news.", image: "/img/24.png", glyph: "globe", color: "#e2e8f0" },
  { id: "store-amazon", name: "Amazon", url: "https://amazon.com/", category: "Shopping", menuCategory: "Internet", description: "Online shopping marketplace.", image: "/img/1.png", glyph: "globe", color: "#fbbf24" },

  // ---- Omen 12 mega-expansion: News ----
  { id: "store-bbc", name: "BBC News", url: "https://www.bbc.com/news", category: "News", menuCategory: "Internet", description: "Global breaking news.", glyph: "globe", color: "#e2e8f0" },
  { id: "store-cnn", name: "CNN", url: "https://www.cnn.com/", category: "News", menuCategory: "Internet", description: "US & world news.", glyph: "globe", color: "#ef4444" },
  { id: "store-hackernews", name: "Hacker News", url: "https://news.ycombinator.com/", category: "News", menuCategory: "Internet", description: "Tech & startup community links.", glyph: "code", color: "#fb923c", featured: true },
  { id: "store-verge", name: "The Verge", url: "https://www.theverge.com/", category: "News", menuCategory: "Internet", description: "Tech, science & culture.", glyph: "globe", color: "#c084fc" },
  { id: "store-ars", name: "Ars Technica", url: "https://arstechnica.com/", category: "News", menuCategory: "Internet", description: "In-depth tech reporting.", glyph: "globe", color: "#f97316" },
  // ---- Tools ----
  { id: "store-regex101", name: "Regex101", url: "https://regex101.com/", category: "Tools", menuCategory: "Accessories", description: "Test & debug regular expressions live.", glyph: "code", color: "#4ade80", featured: true },
  { id: "store-jsonfmt", name: "JSON Formatter", url: "https://jsonformatter.org/", category: "Tools", menuCategory: "Accessories", description: "Format, validate & minify JSON.", glyph: "code", color: "#60a5fa" },
  { id: "store-base64", name: "Base64 Guru", url: "https://www.base64encode.org/", category: "Tools", menuCategory: "Accessories", description: "Encode & decode base64 instantly.", glyph: "copy", color: "#a78bfa" },
  { id: "store-qr", name: "QR Code Generator", url: "https://www.qr-code-generator.com/", category: "Tools", menuCategory: "Accessories", description: "Create QR codes for any link.", glyph: "grid", color: "#e2e8f0" },
  { id: "store-speedtest", name: "Speedtest", url: "https://www.speedtest.net/", category: "Tools", menuCategory: "Accessories", description: "Measure your internet speed.", glyph: "zap", color: "#38bdf8", featured: true },
  { id: "store-metric", name: "Metric Conversions", url: "https://www.metric-conversions.org/", category: "Tools", menuCategory: "Accessories", description: "Convert units, currency & more.", glyph: "sliders", color: "#facc15" },
  { id: "store-lorem", name: "Lorem Ipsum", url: "https://loremipsum.io/", category: "Tools", menuCategory: "Accessories", description: "Generate placeholder text.", glyph: "note", color: "#94a3b8" },
  { id: "store-calc", name: "Calculator.net", url: "https://www.calculator.net/", category: "Tools", menuCategory: "Accessories", description: "Scientific & everyday calculators.", glyph: "calculator", color: "#7dd3fc" },
  { id: "store-dictionary", name: "Merriam-Webster", url: "https://www.merriam-webster.com/", category: "Tools", menuCategory: "Accessories", description: "Dictionary & thesaurus.", glyph: "book", color: "#f472b6" },
  // ---- Design ----
  { id: "store-coolors", name: "Coolors", url: "https://coolors.co/", category: "Design", menuCategory: "Accessories", description: "Generate color palettes.", glyph: "palette", color: "#a78bfa", featured: true },
  { id: "store-removebg", name: "Remove.bg", url: "https://www.remove.bg/", category: "Design", menuCategory: "Accessories", description: "Remove image backgrounds automatically.", glyph: "image", color: "#34d399" },
  { id: "store-colorpicker", name: "HTML Color Codes", url: "https://htmlcolorcodes.com/", category: "Design", menuCategory: "Accessories", description: "Pick & copy any color.", glyph: "palette", color: "#38bdf8" },
  // ---- Coding ----
  { id: "store-codesandbox", name: "CodeSandbox", url: "https://codesandbox.io/", category: "Coding", menuCategory: "System", description: "Online IDE & project sandbox.", glyph: "code", color: "#facc15", featured: true },
  { id: "store-replit", name: "Replit", url: "https://replit.com/", category: "Coding", menuCategory: "System", description: "Code, run & host projects in browser.", glyph: "terminal", color: "#fb923c" },
  { id: "store-gitlab", name: "GitLab", url: "https://gitlab.com/", category: "Coding", menuCategory: "System", description: "Repo hosting & CI/CD.", glyph: "code", color: "#f97316" },
  { id: "store-stackoverflow", name: "Stack Overflow", url: "https://stackoverflow.com/", category: "Coding", menuCategory: "System", description: "Q&A for programmers.", glyph: "info", color: "#fb923c", featured: true },
  // ---- Media / Video streaming ----
  { id: "store-netflix", name: "Netflix", url: "https://www.netflix.com/", category: "Media", menuCategory: "Media", description: "Movies & series.", glyph: "film", color: "#ef4444" },
  { id: "store-prime", name: "Prime Video", url: "https://www.primevideo.com/", category: "Media", menuCategory: "Media", description: "Amazon streaming video.", glyph: "film", color: "#38bdf8" },
  { id: "store-disney", name: "Disney+", url: "https://www.disneyplus.com/", category: "Media", menuCategory: "Media", description: "Disney, Marvel, Star Wars & more.", glyph: "star", color: "#818cf8" },
  { id: "store-hulu", name: "Hulu", url: "https://www.hulu.com/", category: "Media", menuCategory: "Media", description: "TV shows & originals.", glyph: "film", color: "#4ade80" },
  { id: "store-soundcloud", name: "SoundCloud", url: "https://soundcloud.com/", category: "Media", menuCategory: "Media", description: "Stream music & podcasts.", glyph: "music", color: "#fb923c" },
  // ---- Social ----
  { id: "store-instagram", name: "Instagram", url: "https://www.instagram.com/", category: "Social", menuCategory: "Internet", description: "Photos, reels & creators.", glyph: "image", color: "#e879f9" },
  { id: "store-facebook", name: "Facebook", url: "https://www.facebook.com/", category: "Social", menuCategory: "Internet", description: "Friends, groups & marketplace.", glyph: "globe", color: "#3b82f6" },
  { id: "store-messenger", name: "Messenger", url: "https://www.messenger.com/", category: "Social", menuCategory: "Internet", description: "Meta messaging.", glyph: "message", color: "#a78bfa" },
  { id: "store-whatsapp", name: "WhatsApp Web", url: "https://web.whatsapp.com/", category: "Social", menuCategory: "Internet", description: "Chat over the web.", glyph: "message", color: "#4ade80" },
  { id: "store-telegram", name: "Telegram Web", url: "https://web.telegram.org/", category: "Social", menuCategory: "Internet", description: "Fast secure messaging.", glyph: "send", color: "#38bdf8" },
  // ---- Education ----
  { id: "store-khan", name: "Khan Academy", url: "https://www.khanacademy.org/", category: "Education", menuCategory: "Accessories", description: "Free lessons & practice.", glyph: "book", color: "#4ade80", featured: true },
  { id: "store-duolingo", name: "Duolingo", url: "https://www.duolingo.com/", category: "Education", menuCategory: "Accessories", description: "Gamified language learning.", glyph: "sparkles", color: "#84cc16", featured: true },
  { id: "store-coursera", name: "Coursera", url: "https://www.coursera.org/", category: "Education", menuCategory: "Accessories", description: "Online courses & certificates.", glyph: "book", color: "#60a5fa" },
  // ---- Shopping ----
  { id: "store-ebay", name: "eBay", url: "https://www.ebay.com/", category: "Shopping", menuCategory: "Internet", description: "Auctions & buy-it-now deals.", glyph: "globe", color: "#f87171" },
  { id: "store-aliexpress", name: "AliExpress", url: "https://www.aliexpress.com/", category: "Shopping", menuCategory: "Internet", description: "Global marketplace deals.", glyph: "globe", color: "#f97316" },
  { id: "store-etsy", name: "Etsy", url: "https://www.etsy.com/", category: "Shopping", menuCategory: "Internet", description: "Handmade & vintage goods.", glyph: "heart", color: "#fb923c" },
  { id: "store-bestbuy", name: "Best Buy", url: "https://www.bestbuy.com/", category: "Shopping", menuCategory: "Internet", description: "Electronics store.", glyph: "zap", color: "#facc15" },
  // ---- Maps & travel ----
  { id: "store-gmaps", name: "Google Maps", url: "https://maps.google.com/", category: "Tools", menuCategory: "Internet", description: "Maps, directions & places.", glyph: "globe", color: "#4ade80", featured: true },
  { id: "store-osm", name: "OpenStreetMap", url: "https://www.openstreetmap.org/", category: "Tools", menuCategory: "Internet", description: "Free collaborative world map.", glyph: "globe", color: "#86efac" },
  { id: "store-booking", name: "Booking.com", url: "https://www.booking.com/", category: "Shopping", menuCategory: "Internet", description: "Hotels & travel stays.", glyph: "star", color: "#3b82f6" },
];

export const getStoreApp = (id: string) => STORE_APPS.find((a) => a.id === id);
