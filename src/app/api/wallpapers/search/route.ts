/**
 * Safe-Search Wallpaper Discovery API
 * ------------------------------------------------------------------
 * Proxies free, reputable SFW wallpaper sources server-side so API keys
 * never leak to the browser. Always enforces safe-search parameters and
 * HTTPS CDN allowlists.
 *
 * Optional Environment Variables (add to `.env` to enable live keys):
 *   UNSPLASH_ACCESS_KEY=...   (https://unsplash.com/developers — free tier)
 *   PEXELS_API_KEY=...        (https://www.pexels.com/api/ — free tier)
 *   PIXABAY_API_KEY=...       (https://pixabay.com/api/docs/ — free tier)
 *
 * When no API keys are configured, Galaxy automatically runs:
 *   1. Curated local 4K masters (3840x2160 WebP + 10-bit AVIF + MP4/WebM)
 *   2. Wikimedia Commons free public API (no key required, upload.wikimedia.org)
 */

import { NextRequest, NextResponse } from "next/server";
import { WALLPAPERS } from "@/lib/wallpapers";

export const dynamic = "force-dynamic";

export interface RemoteWallpaper {
  id: string;
  name: string;
  collection: "Anime" | "Nature" | "Abstract" | "Live";
  source: "curated" | "wikimedia" | "unsplash" | "pexels" | "pixabay";
  tagline: string;
  thumb: string;
  preview: string;
  full: string;
  video?: string;
  width: number;
  height: number;
  credit: string;
  creditUrl?: string;
  live: boolean;
  isHdrReady?: boolean;
  localId?: string;
}

// Strict SFW query guard so explicit queries are never sent upstream.
const BLOCKED_TERMS = /\b(nsfw|nude|naked|porn|xxx|hentai|ecchi|erotic|gore|blood|violence|sex|bikini|lingerie|lewd|fetish)\b/i;

const ALLOWED_CDN_HOSTS = new Set([
  "images.unsplash.com",
  "images.pexels.com",
  "videos.pexels.com",
  "pixabay.com",
  "cdn.pixabay.com",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
]);

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const u = new URL(value);
    return u.protocol === "https:" && ALLOWED_CDN_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

const DEFAULT_QUERY_BY_CATEGORY: Record<string, string> = {
  All: "landscape mountains 4k",
  Anime: "japanese lantern cherry blossom night illustration",
  Nature: "alpine mountains aurora lake landscape",
  Abstract: "abstract neon glass gradient nebula",
  Live: "aurora ocean clouds night sky",
};

async function fetchWikimedia(query: string, category: string, page: number, perPage: number): Promise<RemoteWallpaper[]> {
  const offset = (page - 1) * perPage;
  const search = query.trim();
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: search,
    gsrlimit: String(Math.min(perPage * 3, 30)),
    gsroffset: String(offset),
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "1280",
    origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": "GalaxyOS-WallpaperStudio/8.0 (https://github.com/galaxy)" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 600 },
  });
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values((data?.query?.pages || {}) as Record<string, {
    pageid: number;
    title: string;
    imageinfo?: Array<{
      url?: string;
      thumburl?: string;
      width?: number;
      height?: number;
      mime?: string;
      descriptionurl?: string;
      extmetadata?: {
        Artist?: { value?: string };
        ImageDescription?: { value?: string };
        LicenseShortName?: { value?: string };
      };
    }>;
  }>);

  const items: RemoteWallpaper[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info || !info.width || !info.height) continue;
    if (!info.mime || !/^image\/(jpeg|png|webp)$/.test(info.mime)) continue;
    // Only crisp landscape photos/art >= 1200px wide
    if (info.width < 1200 || info.width / info.height < 1.2 || info.width / info.height > 2.6) continue;
    if (!isSafeHttpsUrl(info.url) || !isSafeHttpsUrl(info.thumburl || info.url)) continue;
    const rawTitle = (p.title || "Untitled").replace(/^File:/i, "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    if (BLOCKED_TERMS.test(rawTitle)) continue;
    const artist = (info.extmetadata?.Artist?.value || "Wikimedia Contributor").replace(/<[^>]+>/g, "").trim().slice(0, 60);
    const license = (info.extmetadata?.LicenseShortName?.value || "CC").replace(/<[^>]+>/g, "").trim().slice(0, 32);
    const preview = info.thumburl || info.url;
    items.push({
      id: `wiki-${p.pageid}`,
      name: rawTitle.slice(0, 56),
      collection: (category === "Anime" || category === "Abstract" || category === "Nature" ? category : "Nature"),
      source: "wikimedia",
      tagline: `${info.width} × ${info.height} · ${license}`,
      thumb: preview,
      preview,
      full: info.url,
      width: info.width,
      height: info.height,
      credit: `${artist} · Wikimedia Commons (${license})`,
      creditUrl: info.descriptionurl,
      live: false,
    });
    if (items.length >= perPage) break;
  }
  return items;
}

async function fetchUnsplash(query: string, category: string, page: number, perPage: number): Promise<RemoteWallpaper[]> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return [];
  const params = new URLSearchParams({
    query,
    page: String(page),
    per_page: String(perPage),
    orientation: "landscape",
    content_filter: "high", // Strict safe-search
  });
  const res = await fetch(`https://api.unsplash.com/search/photos?${params}`, {
    headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return ((data?.results || []) as Array<{
    id: string;
    alt_description?: string;
    description?: string;
    width: number;
    height: number;
    urls: { small: string; regular: string; raw: string; full: string };
    user: { name: string; links?: { html?: string } };
  }>)
    .filter((item) => isSafeHttpsUrl(item.urls?.regular))
    .map((item) => ({
      id: `unsplash-${item.id}`,
      name: (item.alt_description || item.description || "Unsplash 4K Scene").slice(0, 56),
      collection: (category === "Anime" || category === "Abstract" ? category : "Nature"),
      source: "unsplash" as const,
      tagline: `${item.width} × ${item.height} · Unsplash SafeSearch`,
      thumb: item.urls.small,
      preview: item.urls.regular,
      full: `${item.urls.raw}&w=3840&q=90&fm=webp`,
      width: Math.max(item.width, 3840),
      height: Math.max(item.height, 2160),
      credit: `${item.user?.name || "Photographer"} · Unsplash`,
      creditUrl: item.user?.links?.html,
      live: false,
    }));
}

async function fetchPexels(query: string, category: string, page: number, perPage: number): Promise<RemoteWallpaper[]> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  if (category === "Live") {
    const params = new URLSearchParams({ query, page: String(page), per_page: String(perPage), orientation: "landscape" });
    const res = await fetch(`https://api.pexels.com/videos/search?${params}`, {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data?.videos || []) as Array<{
      id: number;
      url: string;
      image: string;
      width: number;
      height: number;
      user?: { name?: string };
      video_files?: Array<{ link: string; width: number; height: number; file_type: string }>;
    }>)
      .map((v) => {
        const best = (v.video_files || [])
          .filter((f) => f.file_type === "video/mp4" && isSafeHttpsUrl(f.link))
          .sort((a, b) => b.width - a.width)[0];
        if (!best || !isSafeHttpsUrl(v.image)) return null;
        return {
          id: `pexels-vid-${v.id}`,
          name: `Live Scene #${v.id}`,
          collection: "Live" as const,
          source: "pexels" as const,
          tagline: `${best.width} × ${best.height} · Live MP4`,
          thumb: v.image,
          preview: v.image,
          full: v.image,
          video: best.link,
          width: best.width,
          height: best.height,
          credit: `${v.user?.name || "Creator"} · Pexels Video`,
          creditUrl: v.url,
          live: true,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }
  const params = new URLSearchParams({ query, page: String(page), per_page: String(perPage), orientation: "landscape" });
  const res = await fetch(`https://api.pexels.com/v1/search?${params}`, {
    headers: { Authorization: key },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return ((data?.photos || []) as Array<{
    id: number;
    alt?: string;
    width: number;
    height: number;
    url: string;
    photographer: string;
    src: { medium: string; large2x: string; original: string };
  }>)
    .filter((p) => isSafeHttpsUrl(p.src?.large2x))
    .map((p) => ({
      id: `pexels-${p.id}`,
      name: (p.alt || `Pexels Scene #${p.id}`).slice(0, 56),
      collection: (category === "Anime" || category === "Abstract" ? category : "Nature"),
      source: "pexels" as const,
      tagline: `${p.width} × ${p.height} · Pexels`,
      thumb: p.src.medium,
      preview: p.src.large2x,
      full: p.src.original,
      width: p.width,
      height: p.height,
      credit: `${p.photographer} · Pexels`,
      creditUrl: p.url,
      live: false,
    }));
}

async function fetchPixabay(query: string, category: string, page: number, perPage: number): Promise<RemoteWallpaper[]> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  if (category === "Live") {
    const params = new URLSearchParams({ key, q: query, safesearch: "true", page: String(page), per_page: String(perPage) });
    const res = await fetch(`https://pixabay.com/api/videos/?${params}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data?.hits || []) as Array<{
      id: number;
      tags: string;
      user: string;
      pageURL: string;
      videos: { large?: { url: string; width: number; height: number; thumbnail: string }; medium?: { url: string; width: number; height: number; thumbnail: string } };
    }>)
      .map((h) => {
        const v = h.videos?.large?.url ? h.videos.large : h.videos?.medium;
        if (!v || !isSafeHttpsUrl(v.url)) return null;
        return {
          id: `pixabay-vid-${h.id}`,
          name: (h.tags || "Pixabay Live").split(",").slice(0, 2).join(" · ").slice(0, 56),
          collection: "Live" as const,
          source: "pixabay" as const,
          tagline: `${v.width} × ${v.height} · Pixabay Live MP4`,
          thumb: isSafeHttpsUrl(v.thumbnail) ? v.thumbnail : "/wallpapers/aurora-thumb.webp",
          preview: isSafeHttpsUrl(v.thumbnail) ? v.thumbnail : "/wallpapers/aurora-preview.webp",
          full: isSafeHttpsUrl(v.thumbnail) ? v.thumbnail : "/wallpapers/aurora-4k.webp",
          video: v.url,
          width: v.width,
          height: v.height,
          credit: `${h.user} · Pixabay`,
          creditUrl: h.pageURL,
          live: true,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }
  const params = new URLSearchParams({
    key,
    q: query,
    safesearch: "true",
    orientation: "horizontal",
    min_width: "1920",
    page: String(page),
    per_page: String(perPage),
  });
  const res = await fetch(`https://pixabay.com/api/?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const data = await res.json();
  return ((data?.hits || []) as Array<{
    id: number;
    tags: string;
    user: string;
    pageURL: string;
    imageWidth: number;
    imageHeight: number;
    webformatURL: string;
    largeImageURL: string;
  }>)
    .filter((h) => isSafeHttpsUrl(h.largeImageURL))
    .map((h) => ({
      id: `pixabay-${h.id}`,
      name: (h.tags || "Pixabay 4K").split(",").slice(0, 2).join(" · ").slice(0, 56),
      collection: (category === "Anime" || category === "Abstract" ? category : "Nature"),
      source: "pixabay" as const,
      tagline: `${h.imageWidth} × ${h.imageHeight} · Pixabay SafeSearch`,
      thumb: h.webformatURL,
      preview: h.largeImageURL,
      full: h.largeImageURL,
      width: h.imageWidth,
      height: h.imageHeight,
      credit: `${h.user} · Pixabay`,
      creditUrl: h.pageURL,
      live: false,
    }));
}

function curatedMatches(query: string, category: string): RemoteWallpaper[] {
  const q = query.trim().toLowerCase();
  return WALLPAPERS.filter((w) => {
    const catOk =
      category === "All"
        ? true
        : category === "Live"
          ? w.live
          : w.collection === category;
    if (!catOk) return false;
    if (!q) return true;
    return `${w.name} ${w.collection} ${w.tagline} ${w.effect}`.toLowerCase().includes(q);
  }).map((w) => ({
    id: w.id,
    localId: w.id,
    name: w.name,
    collection: w.collection,
    source: "curated" as const,
    tagline: w.tagline,
    thumb: w.thumb,
    preview: w.preview,
    full: w.poster,
    video: w.video,
    width: w.width,
    height: w.height,
    credit: w.credit,
    creditUrl: w.source,
    live: w.live,
    isHdrReady: w.hdr10,
  }));
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawQuery = (sp.get("q") || "").trim().slice(0, 80);
  const category = sp.get("category") || "All";
  const provider = sp.get("provider") || "all";
  const page = Math.max(1, Math.min(20, parseInt(sp.get("page") || "1", 10) || 1));
  const perPage = Math.max(4, Math.min(18, parseInt(sp.get("perPage") || "9", 10) || 9));

  const configuredProviders = {
    curated: true,
    wikimedia: true,
    unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
    pexels: Boolean(process.env.PEXELS_API_KEY),
    pixabay: Boolean(process.env.PIXABAY_API_KEY),
  };

  if (rawQuery && BLOCKED_TERMS.test(rawQuery)) {
    return NextResponse.json({
      items: [],
      page,
      hasMore: false,
      safeSearch: "enforced",
      blocked: true,
      message: "Search filtered by SafeSearch. Only family-friendly SFW wallpapers are shown.",
      configuredProviders,
    });
  }

  const query = rawQuery || DEFAULT_QUERY_BY_CATEGORY[category] || DEFAULT_QUERY_BY_CATEGORY.All;
  const results: RemoteWallpaper[] = [];
  let fallbackUsed = false;

  if ((provider === "curated" || provider === "all") && page === 1) {
    results.push(...curatedMatches(rawQuery, category));
  }

  if (provider !== "curated") {
    const tasks: Promise<RemoteWallpaper[]>[] = [];
    if (provider === "unsplash") tasks.push(fetchUnsplash(query, category, page, perPage));
    else if (provider === "pexels") tasks.push(fetchPexels(query, category, page, perPage));
    else if (provider === "pixabay") tasks.push(fetchPixabay(query, category, page, perPage));
    else if (provider === "wikimedia") tasks.push(fetchWikimedia(query, category, page, perPage));
    else {
      if (configuredProviders.unsplash) tasks.push(fetchUnsplash(query, category, page, Math.ceil(perPage / 2)));
      if (configuredProviders.pexels) tasks.push(fetchPexels(query, category, page, Math.ceil(perPage / 2)));
      if (configuredProviders.pixabay) tasks.push(fetchPixabay(query, category, page, Math.ceil(perPage / 2)));
      if (tasks.length === 0) tasks.push(fetchWikimedia(query, category, page, perPage));
    }

    const settled = await Promise.allSettled(tasks);
    for (const s of settled) {
      if (s.status === "fulfilled") results.push(...s.value);
      else fallbackUsed = true;
    }

    if (results.length === 0 && page === 1) {
      fallbackUsed = true;
      results.push(...curatedMatches("", category));
    }
  }

  // Deduplicate by id
  const seen = new Set<string>();
  const unique = results.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return NextResponse.json(
    {
      items: unique,
      page,
      hasMore: provider !== "curated" && unique.length > 0 && page < 8,
      safeSearch: "enforced",
      fallbackUsed,
      configuredProviders,
    },
    { headers: { "Cache-Control": "public, max-age=120", "Netlify-Vary": "query" } }
  );
}
