/**
 * DesktopHut Live Wallpapers Live Feed & Resolver API
 * ------------------------------------------------------------------
 * Fetches public SFW live wallpaper listings from desktophut.com,
 * caches responses in memory for 10 minutes for instant browsing,
 * and resolves high-resolution MP4 player & download URLs by slug.
 */

import { NextRequest, NextResponse } from "next/server";
import fallbackData from "@/lib/desktophut-fallback.json";

export const dynamic = "force-dynamic";

export interface DesktopHutItem {
  slug: string;
  name: string;
  category: string;
  thumb: string;
  previewVideo: string;
  pageUrl: string;
  playerVideo?: string;
  downloadVideo?: string;
}

export const DESKTOPHUT_CATEGORIES: Array<{ id: string; label: string; path: string }> = [
  { id: "trending", label: "Trending", path: "/" },
  { id: "anime", label: "Anime", path: "/category/anime-live-wallpapers" },
  { id: "lofi", label: "Lo-Fi", path: "/category/Lofi" },
  { id: "4k", label: "4K Remastered", path: "/category/remastered-4k-wallpapers" },
  { id: "games", label: "Gaming", path: "/category/games-live-wallpapers" },
  { id: "scifi", label: "Sci-Fi & Fantasy", path: "/category/sci-fi-fantasy-live-wallpapers" },
  { id: "cars", label: "Cars & Bikes", path: "/category/cars-motorcycles-live-wallpapers" },
  { id: "nature", label: "Nature", path: "/category/nature-live-wallpapers" },
  { id: "landscape", label: "Landscape", path: "/category/landscape-live-wallpapers" },
  { id: "abstract", label: "Abstract", path: "/category/abstract-live-wallpapers" },
  { id: "pixel", label: "Pixel Art", path: "/category/pixel-art-live-wallpapers" },
  { id: "rgb", label: "RGB / Neon", path: "/category/rgb-live-wallpapers" },
  { id: "manga", label: "Manga", path: "/category/manga-live-wallpapers" },
  { id: "3d", label: "3D Animation", path: "/category/3d-animation-live-wallpapers" },
  { id: "black", label: "Dark / Minimal", path: "/category/black-live-wallpapers" },
  { id: "movies", label: "Movies & TV", path: "/category/movies-and-tv-live-wallpapers" },
  { id: "animals", label: "Animals", path: "/category/animals-live-wallpapers" },
];

const BLOCKED_TERMS = /\b(nsfw|nude|naked|porn|xxx|hentai|ecchi|erotic|gore|sex|bikini|lingerie|lewd|fetish|boobs|waifu\s*sexy|sexy|bunny\s*girl)\b/i;

const listCache = new Map<string, { items: DesktopHutItem[]; expiresAt: number }>();
const detailCache = new Map<string, { playerVideo: string; downloadVideo: string; poster: string; expiresAt: number }>();

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&ndash;|&mdash;/g, "–");
}

function isAllowedDesktopHutUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "www.desktophut.com" || u.hostname === "desktophut.com" || u.hostname === "media.desktophut.com");
  } catch {
    return false;
  }
}

function parseCards(html: string, categoryLabel: string): DesktopHutItem[] {
  const items: DesktopHutItem[] = [];
  const seen = new Set<string>();
  const re = /<a[^>]+href="(\/[^"#?]+)"[^>]+class="wallpaper-card"[^>]*>([\s\S]*?)<\/a>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const slug = match[1].replace(/^\/+|\/+$/g, "");
    if (!slug || slug.includes("/") || slug.startsWith("category") || seen.has(slug)) continue;
    const body = match[2];
    const imgMatch = body.match(/<img[^>]+src="([^"]+)"/);
    const vidMatch = body.match(/data-src="([^"]+\.mp4)"/);
    const titleMatch = body.match(/<h[2345][^>]*>([\s\S]*?)<\/h[2345]>/);
    const altMatch = body.match(/alt="([^"]+)"/);
    const rawName = titleMatch
      ? titleMatch[1].replace(/<[^>]+>/g, "")
      : altMatch
        ? altMatch[1].split("–")[0].split("- Free")[0]
        : slug.replace(/-/g, " ");
    const name = decodeEntities(rawName)
      .replace(/\s*Live Wallpaper\s*/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!name || BLOCKED_TERMS.test(name) || BLOCKED_TERMS.test(slug)) continue;

    const thumb = imgMatch?.[1] ? (imgMatch[1].startsWith("/") ? `https://www.desktophut.com${imgMatch[1]}` : imgMatch[1]) : "";
    const previewVideo = vidMatch?.[1] ? (vidMatch[1].startsWith("/") ? `https://www.desktophut.com${vidMatch[1]}` : vidMatch[1]) : "";
    if (!thumb || !isAllowedDesktopHutUrl(thumb)) continue;
    if (previewVideo && !isAllowedDesktopHutUrl(previewVideo)) continue;

    seen.add(slug);
    items.push({
      slug,
      name: name.slice(0, 64),
      category: categoryLabel,
      thumb,
      previewVideo,
      pageUrl: `https://www.desktophut.com/${slug}`,
    });
  }
  return items;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const slug = (sp.get("slug") || "").trim().replace(/[^a-zA-Z0-9-]/g, "");

  // Resolve full HD MP4 & player MP4 for a specific DesktopHut wallpaper slug
  if (slug) {
    if (BLOCKED_TERMS.test(slug)) {
      return NextResponse.json({ error: "Filtered by SafeSearch" }, { status: 400 });
    }
    const cached = detailCache.get(slug);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ slug, ...cached, pageUrl: `https://www.desktophut.com/${slug}`, cached: true });
    }
    try {
      const res = await fetch(`https://www.desktophut.com/${slug}`, {
        headers: { "User-Agent": UA, Accept: "text/html" },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const mp4s = [...new Set([...html.matchAll(/https:\/\/(?:www\.|media\.)?desktophut\.com\/[^\s"'<>]+\.mp4/g)].map((m) => m[0]))];
      const downloadVideo = mp4s.find((u) => u.includes("/files/")) || mp4s.find((u) => u.includes("-player.mp4")) || mp4s[0] || "";
      const playerVideo = mp4s.find((u) => u.includes("-player.mp4")) || downloadVideo || mp4s[0] || "";
      const posterMatch = html.match(/https:\/\/(?:www\.|media\.)?desktophut\.com\/images\/[^\s"'<>]+\.(?:webp|jpg|png)/);
      const poster = posterMatch?.[0] || "";
      const entry = { playerVideo, downloadVideo, poster, expiresAt: Date.now() + 1_800_000 };
      if (detailCache.size > 200) detailCache.clear();
      detailCache.set(slug, entry);
      return NextResponse.json({ slug, playerVideo, downloadVideo, poster, pageUrl: `https://www.desktophut.com/${slug}` });
    } catch {
      const fb = (fallbackData as DesktopHutItem[]).find((x) => x.slug === slug);
      return NextResponse.json({
        slug,
        playerVideo: fb?.previewVideo || "",
        downloadVideo: fb?.previewVideo || "",
        poster: fb?.thumb || "",
        pageUrl: `https://www.desktophut.com/${slug}`,
        fallback: true,
      });
    }
  }

  const catId = (sp.get("category") || "trending").toLowerCase();
  const query = (sp.get("q") || "").trim().slice(0, 72);
  const page = Math.max(1, Math.min(20, parseInt(sp.get("page") || "1", 10) || 1));

  if (query && BLOCKED_TERMS.test(query)) {
    return NextResponse.json({
      items: [],
      page,
      hasMore: false,
      blocked: true,
      message: "Search blocked by SafeSearch. Only SFW wallpapers are shown.",
      categories: DESKTOPHUT_CATEGORIES.map(({ id, label }) => ({ id, label })),
    });
  }

  const cat = DESKTOPHUT_CATEGORIES.find((c) => c.id === catId) || DESKTOPHUT_CATEGORIES[0];
  const targetUrl = query
    ? `https://www.desktophut.com/search/${encodeURIComponent(query)}${page > 1 ? `?page=${page}` : ""}`
    : `https://www.desktophut.com${cat.path}${page > 1 ? `?page=${page}` : ""}`;

  const cacheKey = `${cat.id}|${query.toLowerCase()}|${page}`;
  const hit = listCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return NextResponse.json(
      {
        items: hit.items,
        page,
        hasMore: hit.items.length >= 12 && page < 15,
        category: cat.id,
        cached: true,
        sourceUrl: targetUrl,
        categories: DESKTOPHUT_CATEGORIES.map(({ id, label }) => ({ id, label })),
      },
      { headers: { "Cache-Control": "public, max-age=180", "Netlify-Vary": "query" } }
    );
  }

  try {
    const res = await fetch(targetUrl, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const items = parseCards(html, query ? "Search" : cat.label);
    if (listCache.size > 100) listCache.clear();
    listCache.set(cacheKey, { items, expiresAt: Date.now() + 600_000 });

    return NextResponse.json(
      {
        items,
        page,
        hasMore: items.length >= 12 && page < 15,
        category: cat.id,
        sourceUrl: targetUrl,
        categories: DESKTOPHUT_CATEGORIES.map(({ id, label }) => ({ id, label })),
      },
      { headers: { "Cache-Control": "public, max-age=180", "Netlify-Vary": "query" } }
    );
  } catch {
    const fb = (fallbackData as DesktopHutItem[]).filter((item) => {
      if (query) return `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase());
      if (cat.id === "trending") return true;
      return item.category.toLowerCase().includes(cat.label.toLowerCase().split(" ")[0]);
    });
    return NextResponse.json({
      items: page === 1 ? (fb.length ? fb : fallbackData) : [],
      page,
      hasMore: false,
      fallback: true,
      category: cat.id,
      sourceUrl: targetUrl,
      categories: DESKTOPHUT_CATEGORIES.map(({ id, label }) => ({ id, label })),
    });
  }
}
