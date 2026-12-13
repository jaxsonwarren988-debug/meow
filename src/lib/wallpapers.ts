export type WallpaperCollection = "Anime" | "Nature" | "Abstract";
export type WallpaperEffect = "petals" | "rain" | "clouds" | "none";

export interface Wallpaper {
  id: string;
  name: string;
  collection: WallpaperCollection;
  tagline: string;
  poster: string;
  preview: string;
  thumb: string;
  video?: string;
  video1080?: string;
  videoWebm?: string;
  videoWebm1080?: string;
  effect: WallpaperEffect;
  color: string;
  width: number;
  height: number;
  native4k: boolean;
  hdr10: boolean;
  live: boolean;
  credit: string;
  source?: string;
}

const stills = (id: string) => ({
  poster: `/wallpapers/${id}-4k.webp`,
  preview: `/wallpapers/${id}-preview.webp`,
  thumb: `/wallpapers/${id}-thumb.webp`,
});

export const WALLPAPERS: Wallpaper[] = [
  { id: "sakura-observatory", name: "Sakura Observatory", collection: "Anime", tagline: "A little closer to the stars.", ...stills("sakura-observatory"), effect: "petals", color: "#e0b3e6", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
  { id: "neon-rain", name: "After Hours, Tokyo", collection: "Anime", tagline: "Let the city slow down.", ...stills("neon-rain"), effect: "rain", color: "#9ca9ff", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
  { id: "cloud-sanctuary", name: "Above the Clouds", collection: "Anime", tagline: "Somewhere the world is quiet.", ...stills("cloud-sanctuary"), effect: "clouds", color: "#97e1d3", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
  { id: "lofi-rooftop", name: "Afterglow Rooftop", collection: "Anime", tagline: "Rain, tea, and a city that never sleeps.", ...stills("lofi-rooftop"), effect: "rain", color: "#c6a8ff", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
  { id: "alpine-mirror", name: "Alpine Mirror", collection: "Nature", tagline: "Still water. Clear thoughts.", ...stills("alpine-mirror"), effect: "none", color: "#9ec8e8", width: 1920, height: 1080, native4k: false, hdr10: false, live: false, credit: "Procedural placeholder artwork · 1080p" },
  { id: "desert-dunes", name: "Golden Dunes", collection: "Nature", tagline: "Warm light. Wide horizons.", ...stills("desert-dunes"), effect: "none", color: "#e8b47a", width: 1920, height: 1080, native4k: false, hdr10: false, live: false, credit: "Procedural placeholder artwork · 1080p" },
  { id: "aurora", name: "Northern Lights", collection: "Nature", tagline: "The sky puts on a show.", ...stills("aurora"), video: "/wallpapers/aurora-4k.mp4", video1080: "/wallpapers/aurora-1080.mp4", videoWebm: "/wallpapers/aurora-4k.webm", videoWebm1080: "/wallpapers/aurora-1080.webm", effect: "none", color: "#86efbd", width: 3840, height: 2160, native4k: true, hdr10: false, live: true, credit: "Procedural gradient animation · 4K video" },
  { id: "ocean", name: "Pacific Drift", collection: "Nature", tagline: "Find your own rhythm.", ...stills("ocean"), video: "/wallpapers/ocean-4k.mp4", video1080: "/wallpapers/ocean-1080.mp4", videoWebm: "/wallpapers/ocean-4k.webm", videoWebm1080: "/wallpapers/ocean-1080.webm", effect: "none", color: "#8bdbef", width: 3840, height: 2160, native4k: true, hdr10: false, live: true, credit: "Procedural gradient animation · 4K video" },
  { id: "midnight", name: "Midnight Bloom", collection: "Abstract", tagline: "Less noise. More space.", ...stills("midnight"), effect: "clouds", color: "#b8a1fa", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
  { id: "liquid-glass", name: "Liquid Glass", collection: "Abstract", tagline: "Light, in motion.", ...stills("liquid-glass"), effect: "clouds", color: "#a5c8ff", width: 1920, height: 1080, native4k: false, hdr10: false, live: true, credit: "Procedural placeholder artwork · 1080p" },
];

export const WALLPAPER_PACK = {
  href: "/downloads/Galaxy-Wallpaper-Pack.zip",
  name: "Galaxy-Wallpaper-Pack.zip",
  size: "0.2 MB",
  count: WALLPAPERS.length,
  description: "Procedural placeholders: 1080p stills and short gradient-loop samples (1080p/4K). Replace them with your own artwork for a finished wallpaper collection.",
};

export const getWallpaper = (id: string) => WALLPAPERS.find((item) => item.id === id);
export const hdrDownload = (wallpaper: Wallpaper) => `/wallpapers/hdr/${wallpaper.id}-4k-hdr.avif`;
export const COLLECTIONS: ("All" | WallpaperCollection | "Live")[] = ["All", "Anime", "Nature", "Abstract", "Live"];
export const collectionCount = (collection: string) =>
  collection === "All" ? WALLPAPERS.length : collection === "Live" ? WALLPAPERS.filter((w) => w.live).length : WALLPAPERS.filter((w) => w.collection === collection).length;
