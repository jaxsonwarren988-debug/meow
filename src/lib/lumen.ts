/**
 * Lumen × Galaxy Fusion Data
 * ------------------------------------------------------------------
 * Curated assets, gradient wallpapers, AI Hub providers, and the
 * Lux Cosmetic Shop imported & modernized from moderncentral.b-cdn.net.
 */

export interface LumenGradientWallpaper {
  id: string;
  name: string;
  css: string;
  accent: string;
  tagline: string;
}

export const LUMEN_GRADIENTS: LumenGradientWallpaper[] = [
  { id: "lumen-deep-space", name: "Deep Space", css: "radial-gradient(circle at 50% 25%, #14182b 0%, #06070d 62%, #020205 100%)", accent: "#e2e8f0", tagline: "Classic Lumen starfield void." },
  { id: "lumen-midnight", name: "Midnight", css: "radial-gradient(circle at 50% 35%, #151c38 0%, #080b18 65%, #04050b 100%)", accent: "#818cf8", tagline: "Deep indigo observatory sky." },
  { id: "lumen-abyss", name: "Abyssal Ocean", css: "radial-gradient(circle at 50% 35%, #0d2738 0%, #06121b 65%, #03080d 100%)", accent: "#38bdf8", tagline: "Quiet bioluminescent depths." },
  { id: "lumen-crimson", name: "Crimson Dusk", css: "radial-gradient(circle at 50% 35%, #2e1019 0%, #14060b 65%, #070305 100%)", accent: "#fb7185", tagline: "Velvet ruby horizon." },
  { id: "lumen-emerald", name: "Emerald Pine", css: "radial-gradient(circle at 50% 35%, #0d2b22 0%, #051410 65%, #030907 100%)", accent: "#34d399", tagline: "Calm alpine forest glow." },
  { id: "lumen-nebula", name: "Violet Nebula", css: "radial-gradient(circle at 50% 35%, #23133b 0%, #0f071c 65%, #06030c 100%)", accent: "#c084fc", tagline: "Cosmic amethyst haze." },
  { id: "lumen-amber", name: "Solar Amber", css: "radial-gradient(circle at 50% 35%, #301d0b 0%, #160c04 65%, #080402 100%)", accent: "#fbbf24", tagline: "Warm golden hour flare." },
  { id: "lumen-sakura", name: "Sakura Night", css: "radial-gradient(circle at 50% 35%, #301326 0%, #160711 65%, #080306 100%)", accent: "#f472b6", tagline: "Soft rose blossom dusk." },
  { id: "lumen-arctic", name: "Arctic Slate", css: "radial-gradient(circle at 50% 35%, #1b2631 0%, #0d131a 65%, #06090c 100%)", accent: "#cbd5e1", tagline: "Crisp northern steel." },
  { id: "lumen-cyber", name: "Cyber Indigo", css: "radial-gradient(circle at 50% 35%, #16183d 0%, #090a1f 65%, #04040f 100%)", accent: "#818cf8", tagline: "Electric midnight synth." },
  { id: "lumen-obsidian", name: "Obsidian Gold", css: "radial-gradient(circle at 50% 35%, #242014 0%, #100e08 65%, #060503 100%)", accent: "#facc15", tagline: "Luxury dark & 24k gold." },
  { id: "lumen-aurora", name: "Aurora Teal", css: "radial-gradient(circle at 50% 35%, #0d2b2b 0%, #051415 65%, #020809 100%)", accent: "#2dd4bf", tagline: "Subtle polar teal shimmer." },
  { id: "lumen-christmas", name: "Festive Winter", css: "radial-gradient(circle at 18% 22%, rgba(239,68,68,0.44) 0%, transparent 46%), radial-gradient(circle at 82% 24%, rgba(16,185,129,0.40) 0%, transparent 48%), linear-gradient(145deg, #240a14 0%, #0d261b 50%, #260b16 100%)", accent: "#facc15", tagline: "Holiday crimson & pine." },
  { id: "macos-sequoia", name: "Sequoia Mesh", css: "radial-gradient(at 18% 20%, #3b82f6 0%, transparent 48%), radial-gradient(at 84% 18%, #a855f7 0%, transparent 45%), radial-gradient(at 65% 82%, #ec4899 0%, transparent 50%), radial-gradient(at 15% 85%, #06b6d4 0%, transparent 48%), linear-gradient(135deg, #0b1026 0%, #1a1033 100%)", accent: "#60a5fa", tagline: "Vibrant macOS-style mesh." },
  { id: "macos-sonoma", name: "Sonoma Horizon", css: "radial-gradient(at 25% 30%, #0ea5e9 0%, transparent 50%), radial-gradient(at 78% 28%, #10b981 0%, transparent 46%), radial-gradient(at 50% 88%, #6366f1 0%, transparent 54%), linear-gradient(160deg, #061423 0%, #0b2230 100%)", accent: "#38bdf8", tagline: "Smooth coastal teal & sky." },
];

export const getLumenGradient = (id: string) => LUMEN_GRADIENTS.find((g) => g.id === id);

export interface AiProvider {
  id: string;
  name: string;
  host: string;
  url: string;
  color: string;
  desc: string;
  badge?: string;
}

export const LUMEN_AI_PROVIDERS: AiProvider[] = [
  { id: "gemini", name: "Gemini", host: "gemini.google.com", url: "https://gemini.google.com", color: "#60a5fa", desc: "Google's multimodal assistant for writing, math & code.", badge: "Popular" },
  { id: "claude", name: "Claude", host: "claude.ai", url: "https://claude.ai", color: "#f59e0b", desc: "Thoughtful reasoning, long documents & clean coding.", badge: "Popular" },
  { id: "chatgpt", name: "ChatGPT", host: "chatgpt.com", url: "https://chatgpt.com", color: "#34d399", desc: "Everyday AI chat, study help & brainstorming.", badge: "Popular" },
  { id: "grok", name: "Grok", host: "grok.com", url: "https://grok.com", color: "#e2e8f0", desc: "Fast conversational AI & real-time answers." },
  { id: "perplexity", name: "Perplexity", host: "perplexity.ai", url: "https://www.perplexity.ai", color: "#2dd4bf", desc: "Research engine with live cited web sources." },
  { id: "copilot", name: "Copilot", host: "copilot.microsoft.com", url: "https://copilot.microsoft.com", color: "#38bdf8", desc: "Microsoft's AI companion for productivity & search." },
  { id: "deepseek", name: "DeepSeek", host: "chat.deepseek.com", url: "https://chat.deepseek.com", color: "#818cf8", desc: "Strong open-weights reasoning & coding model." },
  { id: "pi", name: "Pi", host: "pi.ai", url: "https://pi.ai", color: "#86efac", desc: "Warm, personal conversational AI." },
  { id: "you", name: "You.com", host: "you.com", url: "https://www.you.com", color: "#a78bfa", desc: "Customizable AI search & agent workspace." },
  { id: "poe", name: "Poe", host: "poe.com", url: "https://poe.com", color: "#c084fc", desc: "Switch across dozens of AI bots in one place." },
  { id: "meta", name: "Meta AI", host: "meta.ai", url: "https://www.meta.ai", color: "#3b82f6", desc: "Fast Llama-powered assistant & creative helper." },
  { id: "character", name: "Character.AI", host: "character.ai", url: "https://character.ai", color: "#f472b6", desc: "Interactive storytelling & custom AI personas." },
];

export type LuxCategory = "accessory" | "effect" | "tag" | "color" | "font";

export interface LuxShopItem {
  id: string;
  category: LuxCategory;
  name: string;
  desc: string;
  price: number;
  codeOnly?: boolean;
  preview: string; // CSS color/gradient, emoji/symbol, or font family
  badgeText?: string;
}

export const LUX_DAILY_AMOUNT = 120;
export const LUX_DAY_MS = 24 * 60 * 60 * 1000;

export const LUX_SHOP_ITEMS: LuxShopItem[] = [
  // Accessories (rendered above avatar)
  { id: "acc_crown", category: "accessory", name: "Solar Crown", desc: "24k sculpted gold crown perched atop your avatar.", price: 150, preview: "👑" },
  { id: "acc_halo", category: "accessory", name: "Astral Halo", desc: "Luminous golden-cyan celestial ring.", price: 120, preview: "😇" },
  { id: "acc_cat", category: "accessory", name: "Cyber Ears", desc: "Neon-trimmed sleek cat ears.", price: 100, preview: "🐱" },
  { id: "acc_horns", category: "accessory", name: "Crimson Horns", desc: "Curved ruby-obsidian horns.", price: 180, preview: "😈" },
  { id: "acc_santa", category: "accessory", name: "Festive Cap", desc: "Velvet holiday cap with plush trim.", price: 140, preview: "🎅" },
  { id: "acc_star", category: "accessory", name: "Nova Spark", desc: "Orbiting prismatic shooting star.", price: 160, preview: "✨" },
  { id: "acc_valkyrie", category: "accessory", name: "Valkyrie Crest", desc: "Winged prismatic crest for creators.", price: 320, preview: "🪽" },
  { id: "acc_antlers", category: "accessory", name: "Frost Antlers", desc: "CODE-ONLY: Glowing ice-gold antlers.", price: 0, codeOnly: true, preview: "🦌" },

  // Avatar Ring Effects
  { id: "fx_aurora", category: "effect", name: "Aurora Ring", desc: "Shifting cyan-to-violet cosmic aura.", price: 140, preview: "conic-gradient(from 0deg, #22d3ee, #a855f7, #34d399, #22d3ee)" },
  { id: "fx_solar", category: "effect", name: "Solar Flare", desc: "Pulsing golden-orange starlight glow.", price: 160, preview: "conic-gradient(from 0deg, #facc15, #f97316, #ef4444, #facc15)" },
  { id: "fx_neon", category: "effect", name: "Emerald Pulse", desc: "Vibrant Linux Mint green cybernetic ring.", price: 130, preview: "conic-gradient(from 0deg, #86efac, #10b981, #06b6d4, #86efac)" },
  { id: "fx_sakura", category: "effect", name: "Sakura Bloom", desc: "Soft rose-pink luminous border.", price: 130, preview: "conic-gradient(from 0deg, #f9a8d4, #ec4899, #c084fc, #f9a8d4)" },
  { id: "fx_prism", category: "effect", name: "Prism Halo", desc: "Crisp iridescent rainbow starlight ring.", price: 200, preview: "conic-gradient(from 0deg, #ff6b6b, #feca57, #48dbfb, #ff9ff3, #ff6b6b)" },
  { id: "fx_fusion", category: "effect", name: "Galaxy × Lumen", desc: "CODE-ONLY: Exclusive dual-OS fusion ring.", price: 0, codeOnly: true, preview: "conic-gradient(from 0deg, #86efac, #38bdf8, #818cf8, #f472b6, #86efac)" },

  // Tags
  { id: "tag_vip", category: "tag", name: "VIP", desc: "Gold VIP badge next to your username.", price: 200, preview: "#facc15", badgeText: "VIP" },
  { id: "tag_nova", category: "tag", name: "NOVA", desc: "Violet Nebula rank tag.", price: 150, preview: "#c084fc", badgeText: "NOVA" },
  { id: "tag_og", category: "tag", name: "OG", desc: "Ice-blue early supporter badge.", price: 180, preview: "#38bdf8", badgeText: "OG" },
  { id: "tag_cyber", category: "tag", name: "CYBER", desc: "Matrix-green netrunner badge.", price: 140, preview: "#4ade80", badgeText: "CYBER" },
  { id: "tag_eclipse", category: "tag", name: "ECLIPSE", desc: "Crimson eclipse collector tag.", price: 170, preview: "#fb7185", badgeText: "ECLIPSE" },
  { id: "tag_mythic", category: "tag", name: "✦ MYTHIC", desc: "CODE-ONLY: Exclusive prismatic founder tag.", price: 0, codeOnly: true, preview: "linear-gradient(90deg,#86efac,#38bdf8,#c084fc,#f472b6)", badgeText: "✦ MYTHIC" },

  // Username Colors
  { id: "col_gold", category: "color", name: "Solar Gold", desc: "Radiant gold username text.", price: 120, preview: "#facc15" },
  { id: "col_cyan", category: "color", name: "Electric Cyan", desc: "Bright sky-cyan username text.", price: 100, preview: "#38bdf8" },
  { id: "col_violet", category: "color", name: "Nebula Violet", desc: "Cosmic purple username text.", price: 110, preview: "#c084fc" },
  { id: "col_emerald", category: "color", name: "Mint Emerald", desc: "Vibrant neon-green username text.", price: 100, preview: "#4ade80" },
  { id: "col_rose", category: "color", name: "Sakura Rose", desc: "Warm luminous pink username.", price: 110, preview: "#f472b6" },
  { id: "col_prism", category: "color", name: "Prism Gradient", desc: "CODE-ONLY: Iridescent gradient username.", price: 0, codeOnly: true, preview: "linear-gradient(90deg,#86efac,#60a5fa,#e879f9)" },

  // Profile Fonts
  { id: "font_display", category: "font", name: "Orbitron Display", desc: "Futuristic Lumen-OS display typography.", price: 120, preview: "var(--font-display)" },
  { id: "font_mono", category: "font", name: "Terminal Mono", desc: "Crisp hacker monospace name styling.", price: 90, preview: "ui-monospace, Menlo, monospace" },
];

export const LUX_PROMO_CODES: Record<string, { lux?: number; items?: string[]; message: string }> = {
  FUSION: { lux: 250, items: ["fx_fusion", "col_prism"], message: "Unlocked 250 Lux + Galaxy × Lumen Ring & Prism Gradient!" },
  LUMEN: { lux: 200, items: ["tag_mythic"], message: "Unlocked 200 Lux + ✦ MYTHIC Tag!" },
  GALAXY11: { lux: 300, message: "Welcome to v11! +300 Lux added." },
  WINTER: { lux: 100, items: ["acc_antlers"], message: "Unlocked 100 Lux + Frost Antlers!" },
  MACOS: { lux: 150, message: "Clean desk bonus! +150 Lux added." },
};

export interface LuxProfile {
  username: string;
  avatar: string;
  status: string;
  balance: number;
  lastDaily: number;
  owned: string[];
  redeemed: string[];
  equipped: {
    accessory?: string;
    effect?: string;
    tag?: string;
    color?: string;
    font?: string;
  };
}

export const DEFAULT_LUX_PROFILE: LuxProfile = {
  username: "Explorer",
  avatar: "✦",
  status: "Online",
  balance: 200,
  lastDaily: 0,
  owned: ["fx_neon"],
  redeemed: [],
  equipped: { effect: "fx_neon" },
};

export const AVATAR_PRESETS = ["✦", "🚀", "🌙", "⚡", "🦊", "🐉", "🎮", "🎧", "🌸", "🪐", "👾", "🐧"];

export const getLuxItem = (id?: string) => (id ? LUX_SHOP_ITEMS.find((i) => i.id === id) : undefined);

export const CHAT_CHANNELS = [
  { id: "general", label: "general", topic: "Hang out, share setups & say hi" },
  { id: "gaming", label: "gaming", topic: "Lumen-Play, 555 library & cloud gaming" },
  { id: "wallpapers", label: "wallpapers", topic: "Share your favorite 4K & live wallpapers" },
  { id: "dev-terminal", label: "dev-terminal", topic: "Linux terminal, plugins, CSS tweaks & code" },
  { id: "music", label: "music", topic: "Ripple Audio, Lumify & lo-fi vibes" },
];

export const CLOUD_GAMING_CARDS = [
  { id: "cg-xbox", name: "Xbox Cloud Gaming", sub: "Play Xbox titles via browser", url: "https://www.xbox.com/en-US/play", color: "#22c55e", tag: "Cloud" },
  { id: "cg-geforce", name: "GeForce NOW", sub: "RTX cloud PC gaming", url: "https://play.geforcenow.com/mall/", color: "#84cc16", tag: "Cloud" },
  { id: "cg-fortnite", name: "Fortnite", sub: "Battle Royale on Xbox Cloud", url: "https://www.xbox.com/en-US/play/games/fortnite/BT5P2X999VH2", color: "#38bdf8", tag: "Featured" },
  { id: "cg-rocket", name: "Rocket League", sub: "High-octane arcade soccer", url: "https://www.rocketleague.com/", color: "#f97316", tag: "Sports" },
  { id: "cg-roblox", name: "Roblox", sub: "Millions of community worlds", url: "https://www.roblox.com/home", color: "#e2e8f0", tag: "Popular" },
  { id: "cg-crunchy", name: "Crunchyroll", sub: "Anime streaming portal", url: "https://www.crunchyroll.com/", color: "#fb923c", tag: "Anime" },
  { id: "cg-browserling", name: "Browserling VM", sub: "Sandboxed browser VM from Lumen", url: "https://www.browserling.com/", color: "#60a5fa", tag: "VM" },
  { id: "cg-apponfly", name: "AppOnFly Cloud VM", sub: "Windows desktop trial in browser", url: "https://app.apponfly.com/trial", color: "#818cf8", tag: "VM" },
];

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
