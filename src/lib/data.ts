import type { CatalogApp, GalaxyState, LinkCategory, ThemeName } from "./types";
import { DEFAULT_APPEARANCE, DEFAULT_DESKTOP_LAYOUT, DEFAULT_WALLPAPER } from "./preferences";
import { DEFAULT_LUX_PROFILE } from "./lumen";

export const DEFAULT_STATE: GalaxyState = {
  savedAt: 0,
  appearance: DEFAULT_APPEARANCE,
  wallpaper: DEFAULT_WALLPAPER,
  desktopLayout: DEFAULT_DESKTOP_LAYOUT,
  savedStations: [],
  luxProfile: DEFAULT_LUX_PROFILE,
  weatherCities: ["New York", "Tokyo", "London"],
  weatherUnit: "F",
  theme: "glass",
  background: "/wallpapers/aurora-4k.webp",
  mode: "os",
  tabName: "Quill.org | Interactive Writing and Grammar",
  tabIcon: "/assets/icons/earth.png",
  antiClose: false,
  autoAB: false,
  autoBlob: false,
  quickExitKey: "",
  quickExitUrl: "https://www.google.com/",
  proxy: "sj2",
  transport: "libcurl",
  wisp: "",
  searchEngine: "default",
  pinnedApps: [],
  favoriteGames: [],
  recentGames: [],
  bookmarks: [],
  recentBackgrounds: [],
  customApps: [],
  installedStoreApps: [],
  savedStoreApps: [],
  savedGitHubRepos: [],
  customAppNames: {},
  savedLiveUrls: [],
  popupInterceptor: true,
};

export const APPS: CatalogApp[] = [
  { name: "Plugins & Tweaks", url: "/plugins", image: "/wallpapers/liquid-glass-thumb.webp", genre: "Other" },
  { name: "Linux Terminal", url: "/terminal", image: "/wallpapers/midnight-thumb.webp", genre: "Development" },
  { name: "File Explorer", url: "/files", image: "/wallpapers/alpine-mirror-thumb.webp", genre: "Development" },
  { name: "Utilities Hub", url: "/tools", image: "/wallpapers/desert-dunes-thumb.webp", genre: "Other" },
  { name: "Pyrite", url: "/pyrite/", image: "/wallpapers/neon-rain-thumb.webp", genre: "Streaming" },
  { name: "Ripple", url: "/ripple", image: "/wallpapers/sakura-observatory-thumb.webp", genre: "Streaming" },
  { name: "Wallpaper Studio", url: "/wallpapers", image: "/wallpapers/cloud-sanctuary-thumb.webp", genre: "Design" },
  { name: "What's new", url: "/changes", image: "/wallpapers/liquid-glass-thumb.webp", genre: "Other" },
  { name: "Amazon", url: "https://amazon.com/", image: "/img/1.png", genre: "Shopping" },
  { name: "AniWatch", url: "https://ww2.aniwatch.fit/", image: "/img/3.png", genre: "Streaming" },
  { name: "Chess", url: "https://www.chess.com/", image: "/img/6.png", genre: "Other" },
  { name: "Cool Math Games", url: "https://coolmathgames.com", image: "/img/8.png", genre: "Other" },
  { name: "Crazy Games", url: "https://crazygames.com", image: "/img/9.png", genre: "Other" },
  { name: "Demonin's Item Shop", url: "https://demonin.com/games/", image: "/img/26.jpg", genre: "Other" },
  { name: "Discord", url: "https://discord.com/app", image: "/img/30.png", genre: "Social Media" },
  { name: "Galaxy.Click", url: "https://galaxy.click/", image: "/img/10.png", genre: "Other" },
  { name: "Google Gemini", url: "https://gemini.google.com/app", image: "/img/11.png", genre: "AI" },
  { name: "GitHub", url: "https://github.com", image: "/img/12.png", genre: "Development" },
  { name: "Grok", url: "https://grok.com", image: "/img/13.jpeg", genre: "AI" },
  { name: "Paramount Plus", url: "https://www.paramountplus.com", image: "/img/15.png", genre: "Streaming" },
  { name: "Pinterest", url: "https://www.pinterest.com/", image: "/img/17.png", genre: "Social Media" },
  { name: "Pixlr", url: "https://pixlr.com/", image: "/img/18.png", genre: "Design" },
  { name: "Poki", url: "https://poki.com/", image: "/img/19.png", genre: "Other" },
  { name: "Squibler AI", url: "https://www.squibler.io/ai-text-generator/", image: "/img/20.png", genre: "AI" },
  { name: "TikTok", url: "https://TikTok.com", image: "/img/21.png", genre: "Social Media" },
  { name: "VidLink", url: "https://vidlink.pro/", image: "/img/28.png", genre: "Streaming" },
  { name: "VS Code", url: "https://vscode.dev/", image: "/img/22.png", genre: "Development" },
  { name: "Writify AI", url: "https://writify.ai/tool/ai-chat/", image: "/img/23.png", genre: "AI" },
  { name: "X (Twitter)", url: "https://x.com", image: "/img/24.png", genre: "Social Media" },
  { name: "Y8 Games", url: "https://www.y8.com/", image: "/img/25.png", genre: "Other" },
];

export const APP_GENRES = ["AI", "Shopping", "Streaming", "Cloud Gaming", "Development", "Social Media", "Design", "Other"];

export const THEMES: { id: ThemeName; label: string; colors: [string, string, string] }[] = [
  { id: "glass", label: "Glass", colors: ["#191919", "#6d6b6b", "#ededed"] },
  { id: "crimson", label: "Crimson", colors: ["#190a0c", "#482328", "#ba3648"] },
  { id: "ember-dusk", label: "Ember Dusk", colors: ["#1a0f0e", "#412524", "#9a655c"] },
  { id: "terracotta", label: "Terracotta", colors: ["#1a1311", "#3f2f27", "#a47761"] },
  { id: "tangerine", label: "Tangerine", colors: ["#19110a", "#483423", "#bc712f"] },
  { id: "amber-haze", label: "Amber Haze", colors: ["#171008", "#3a2c1a", "#8a7250"] },
  { id: "marigold", label: "Marigold", colors: ["#19160a", "#483f23", "#b6952b"] },
  { id: "citron", label: "Citron", colors: ["#16190a", "#404823", "#93ab36"] },
  { id: "olive-grove", label: "Olive Grove", colors: ["#15160e", "#37382a", "#7a7d5c"] },
  { id: "clover", label: "Clover", colors: ["#0a190c", "#234828", "#389f45"] },
  { id: "fern-hollow", label: "Fern Hollow", colors: ["#111812", "#273528", "#556d57"] },
  { id: "emerald", label: "Emerald", colors: ["#07130f", "#1d4436", "#278268"] },
  { id: "eucalyptus", label: "Eucalyptus", colors: ["#101713", "#344a40", "#6d9482"] },
  { id: "aqua", label: "Aqua", colors: ["#061214", "#174248", "#25949e"] },
  { id: "glacier", label: "Glacier", colors: ["#091219", "#294351", "#77a6b8"] },
  { id: "azure", label: "Azure", colors: ["#070d1a", "#1c3157", "#356fc4"] },
  { id: "indigo-veil", label: "Indigo Veil", colors: ["#0c0918", "#2d2350", "#6752ae"] },
  { id: "violet", label: "Violet", colors: ["#14091a", "#412351", "#9146b5"] },
  { id: "amethyst-smoke", label: "Amethyst Smoke", colors: ["#17101b", "#3d2c47", "#8f73a3"] },
  { id: "plum-velvet", label: "Plum Velvet", colors: ["#180a13", "#4a2139", "#a04475"] },
  { id: "fuchsia", label: "Fuchsia", colors: ["#1b0716", "#512044", "#bf3c9a"] },
  { id: "orchid-smoke", label: "Orchid Smoke", colors: ["#1b111a", "#493147", "#a9789c"] },
  { id: "rosewood", label: "Rosewood", colors: ["#180b0b", "#472525", "#a55353"] },
  { id: "default", label: "Default", colors: ["#0c0c0c", "#2c2c2c", "#ededed"] },
];

export const BACKGROUNDS = [
  { name: "0027", src: "/backgrounds/0027.webp" },
  { name: "Acura NSX", src: "/backgrounds/acuraNsx.webp" },
  { name: "Calm Sea", src: "/backgrounds/calmSea.webp" },
  { name: "Cozy Cottage Night", src: "/backgrounds/cozyCottageNight.webp" },
  { name: "Dark Green Room", src: "/backgrounds/dark-green-room.webp" },
  { name: "Dark Mountains", src: "/backgrounds/dark-mountains.webp" },
  { name: "Default", src: "/backgrounds/default.webp" },
  { name: "F1 Blueprint", src: "/backgrounds/f1Blueprint.webp" },
  { name: "London Night", src: "/backgrounds/londonNight.webp" },
  { name: "Pink Sunset", src: "/backgrounds/pink-sunset.webp" },
  { name: "Powerlines Dusk", src: "/backgrounds/powerlinesDusk.webp" },
  { name: "Rain Puddles", src: "/backgrounds/rainPuddles.webp" },
  { name: "Snowy Gothic City", src: "/backgrounds/snowyGothicCity.webp" },
  { name: "Tower Sunset", src: "/backgrounds/towerSunset.webp" },
  { name: "Train", src: "/backgrounds/train.webp" },
  { name: "Winter Figure", src: "/backgrounds/winterFigure.webp" },
];

export const LINKS: LinkCategory[] = [
  { name: "GoGuardian", links: [
    "http://vxukxnfbnr.indiaguru.com/", "http://rfzoeoefqd.mundra.com/", "http://fsgmtzxibg.9dejulio.gob.ar/",
    "http://vdpliutfea.electricalone.com/", "http://ryifaghswp.kinemasot.cl/", "http://matjizwxjz.networkindia.com/",
    "http://ilgsgcrmyr.blueprintdigital.ca/", "http://hgsyhjzsrw.vivocolor.cl/", "http://ewvoejtymz.tejidosdedignidad.org/",
    "http://tqfnlyerxf.mounthoodlodge.info/", "http://ocrkzmbzdj.moonstar.com.np/", "http://cbfxlxsymj.rymconstrucciones.cl/",
    "http://izomdtzdwb.alalalal.com/", "http://owelzukxrp.pulsaudio.ro/", "http://kmehbsozhu.gasppi.com.ar/",
    "http://uurcfgmobs.jyotsnapandey.com.np/",
  ].map((url) => ({ title: new URL(url).hostname, url })) },
  { name: "Palo Alto", links: [
    "https://aura.extremewheeler.com/", "https://aura.ez4u2nvme.com/", "https://aura.ez4u2nvme.org/",
    "https://aura.ezwebsites.com/", "https://aura.fabricatmanual.ro/",
  ].map((url) => ({ title: new URL(url).hostname, url })) },
  { name: "iBoss", links: [
    "https://aura.actsministries.org/", "https://aura.garethmusic.com/", "https://aura.kinesaludlaserena.cl/",
    "https://aura.mutsuura.com/", "https://aura.propertyshots.net/",
  ].map((url) => ({ title: new URL(url).hostname, url })) },
  { name: "Content Keeper", links: [
    "https://aura.11thcircle.com/", "https://aura.akm-s.ru/", "https://aura.dd.msk.su/",
    "https://aura.dineshbala.com.np/", "https://aura.sesaech.gob.mx/",
  ].map((url) => ({ title: new URL(url).hostname, url })) },
  { name: "Linewize", links: [
    "https://aura.elmirador360.com/", "https://aura.emtbiceland.is/", "https://aura.screenclip.net/",
    "https://aura.sdao.me/", "https://aura.sia-tec.org/",
  ].map((url) => ({ title: new URL(url).hostname, url })) },
  { name: "Other", links: [{ title: "Join Discord server", url: "https://tinyurl.com/galaxyiscool" }] },
];

export const SEARCH_ENGINES: Record<string, string> = {
  default: "https://www.google.com/search?q=",
  google: "https://www.google.com/search?q=",
  ddg: "https://duckduckgo.com/?q=",
  ecosia: "https://www.ecosia.org/search?q=",
  brave: "https://search.brave.com/search?q=",
  yahoo: "https://search.yahoo.com/search?p=",
  yep: "https://yep.com/web?q=",
  startpage: "https://www.startpage.com/sp/search?query=",
  bing: "https://www.bing.com/search?q=",
};

export const TAB_PRESETS = [
  { name: "Galaxy × Lumen", title: "Galaxy × Lumen OS", icon: "/assets/icons/earth.png" },
  { name: "Google", title: "Google", icon: "https://www.google.com/favicon.ico" },
  { name: "Google Drive", title: "My Drive - Google Drive", icon: "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_32dp.png" },
  { name: "Classroom", title: "Home", icon: "https://ssl.gstatic.com/classroom/favicon.png" },
  { name: "Canvas", title: "Dashboard", icon: "https://du11hjcvx0uqb.cloudfront.net/dist/images/favicon-e10d657a73.ico" },
  { name: "Schoology", title: "Home | Schoology", icon: "https://asset-cdn.schoology.com/sites/all/themes/schoology_theme/favicon.ico" },
  { name: "Clever", title: "Clever | Portal", icon: "https://assets.clever.com/oauth/384bff2602e41dd1dea226e11ea109ad814b614a/favicon.ico" },
  { name: "Canva", title: "Canva", icon: "https://static.canva.com/domain-assets/canva/static/images/favicon-1.ico" },
  { name: "Desmos", title: "Desmos | Graphing Calculator", icon: "https://www.desmos.com/assets/img/apps/graphing/favicon.ico" },
  { name: "Quill", title: "Quill.org | Interactive Writing and Grammar", icon: "https://assets.quill.org/images/shared/favicon.ico" },
  { name: "Quizlet", title: "Your Sets | Quizlet", icon: "https://quizlet.com/_next/static/media/q-twilight.498404fc.png" },
  { name: "CommonLit", title: "CommonLit | A Full ELA Program", icon: "https://cdn.prod.website-files.com/6751e31f9aaa082b0f7234ec/6751e31f9aaa082b0f7235f8_commonlit-favicon.png" },
];

export function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function searchUrl(query: string, engine = "default") {
  return `${SEARCH_ENGINES[engine] || SEARCH_ENGINES.default}${encodeURIComponent(query)}`;
}

export function titleFromUrl(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}
