/**
 * DesktopHut Media Stream Proxy (Strict Allowlist)
 * ------------------------------------------------------------------
 * Fixes live wallpaper playback issues where desktophut.com sends
 * `Content-Disposition: attachment` or cross-origin/referrer restrictions.
 * Supports full HTTP Range (206 Partial Content) streaming and immutable caching.
 */

import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = new Set(["www.desktophut.com", "desktophut.com", "media.desktophut.com"]);
const ALLOWED_EXT = /\.(mp4|webm|webp|jpg|jpeg|png|gif)$/i;
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function parseSafeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    if (!ALLOWED_HOSTS.has(u.hostname)) return null;
    if (!ALLOWED_EXT.test(u.pathname)) return null;
    return u;
  } catch {
    return null;
  }
}

async function handle(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("url") || "").trim();
  const target = parseSafeUrl(raw);
  if (!target) {
    return new Response("Forbidden or invalid DesktopHut media URL", { status: 400 });
  }

  const headers = new Headers({
    "User-Agent": UA,
    Accept: request.headers.get("accept") || "*/*",
    Referer: "https://www.desktophut.com/",
  });
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  try {
    const upstream = await fetch(target.href, {
      method: request.method === "HEAD" ? "HEAD" : "GET",
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new Response("Upstream media unavailable", { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 });
    }

    const fallbackMime = target.pathname.endsWith(".mp4")
      ? "video/mp4"
      : target.pathname.endsWith(".webm")
        ? "video/webm"
        : target.pathname.endsWith(".gif")
          ? "image/gif"
          : target.pathname.endsWith(".webp")
            ? "image/webp"
            : "application/octet-stream";

    const outHeaders = new Headers({
      "Content-Type": upstream.headers.get("content-type") || fallbackMime,
      // Force inline playback so DesktopHut /files/*.mp4 never gets rejected as an attachment!
      "Content-Disposition": "inline",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      // Every wallpaper shares this path and differs only by ?url=, so the CDN cache key
      // must include the query string. Without this, the first cached image is served for all.
      "Netlify-Vary": "query=url",
      "X-Content-Type-Options": "nosniff",
    });

    for (const key of ["content-length", "content-range", "etag", "last-modified"]) {
      const val = upstream.headers.get(key);
      if (val) outHeaders.set(key, val);
    }

    if (request.method === "HEAD") {
      return new Response(null, { status: upstream.status, headers: outHeaders });
    }
    return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
  } catch {
    return new Response("Media stream timed out", { status: 504 });
  }
}

export const GET = handle;
export const HEAD = handle;
