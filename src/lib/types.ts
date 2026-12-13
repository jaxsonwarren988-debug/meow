import type { AppearancePreferences, DesktopLayoutPreferences, WallpaperPreferences } from "./preferences";
import type { LuxProfile } from "./lumen";

export type ThemeName =
  | "glass" | "crimson" | "ember-dusk" | "terracotta" | "tangerine"
  | "amber-haze" | "marigold" | "citron" | "olive-grove" | "clover"
  | "fern-hollow" | "emerald" | "eucalyptus" | "aqua" | "glacier"
  | "azure" | "indigo-veil" | "violet" | "amethyst-smoke" | "plum-velvet"
  | "fuchsia" | "orchid-smoke" | "rosewood" | "default";

export type ProxyEngine = "sj2" | "sj" | "uv";
export type Transport = "libcurl" | "epoxy";
export type SearchEngine = "default" | "google" | "ddg" | "ecosia" | "brave" | "yahoo" | "yep" | "startpage" | "bing";

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  lethe?: ProxyEngine;
}

export interface CustomApp {
  id: string;
  name: string;
  url: string;
  icon?: string;
  genre?: string;
  description?: string;
  color?: string;
  proxy?: ProxyEngine;
  transport?: Transport;
  wisp?: string;
  notif?: string;
  autoSW?: boolean;
}

export interface AppOverride {
  name?: string;
  description?: string;
  category?: string;
  icon?: string;
  color?: string;
}

export interface SavedLiveUrl {
  id: string;
  name: string;
  url: string;
  kind: "video" | "image";
  createdAt: number;
}

export interface GalaxyState {
  savedAt: number;
  theme: ThemeName;
  background: string;
  mode: "os" | "website";
  tabName: string;
  tabIcon: string;
  antiClose: boolean;
  autoAB: boolean;
  autoBlob: boolean;
  quickExitKey: string;
  quickExitUrl: string;
  proxy: ProxyEngine;
  transport: Transport;
  wisp: string;
  searchEngine: SearchEngine;
  pinnedApps: string[];
  favoriteGames: string[];
  recentGames: string[];
  bookmarks: Bookmark[];
  recentBackgrounds: string[];
  customApps: CustomApp[];
  installedStoreApps: string[];
  savedStoreApps: string[];
  savedGitHubRepos: string[];
  customAppNames: Record<string, AppOverride>;
  savedLiveUrls: SavedLiveUrl[];
  popupInterceptor: boolean;
  appearance: AppearancePreferences;
  wallpaper: WallpaperPreferences;
  desktopLayout: DesktopLayoutPreferences;
  savedStations: string[];
  luxProfile: LuxProfile;
  weatherCities: string[];
  weatherUnit: "F" | "C";
}

export interface CatalogApp {
  name: string;
  url: string;
  image: string;
  genre: string;
  type?: ProxyEngine;
}

export interface Game {
  file_name: string;
  title: string;
  thumb: string;
  origin: string;
  tags: string[];
  author?: string;
  authorLink?: string;
  remote_assets?: string;
  special?: string[];
}

export interface LinkItem {
  title: string;
  url: string;
}

export interface LinkCategory {
  name: string;
  links: LinkItem[];
}

export interface ChangelogSection {
  area: string;
  items: string[];
}

export interface ChangelogEntry {
  key: string;
  title: string;
  date: string;
  sections: ChangelogSection[];
}
