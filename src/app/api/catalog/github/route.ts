import { NextRequest, NextResponse } from "next/server";
import { mapGitHubRepository } from "@/lib/github-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const CACHE_MS = 10 * 60_000;
const UPSTREAM_LIMIT = 8;
const RATE_WINDOW_MS = 60_000;
const PER_PAGE = 18;
const cache = new Map<string, { expiresAt: number; items: NonNullable<ReturnType<typeof mapGitHubRepository>>[]; totalCount: number }>;
let windowStartedAt = 0;
let upstreamRequests = 0;

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") || "").trim().replace(/\s+/g, " ");
  if (query.length < 2 || query.length > 80 || /[\u0000-\u001f]/.test(query)) {
    return NextResponse.json({ error: "Search terms must be 2–80 printable characters." }, { status: 400 });
  }
  const sort = request.nextUrl.searchParams.get("sort") || "stars";
  if (!["stars", "updated", "forks"].includes(sort)) return NextResponse.json({ error: "Sort must be stars, updated, or forks." }, { status: 400 });
  const page = Number(request.nextUrl.searchParams.get("page") || "1");
  if (!Number.isInteger(page) || page < 1 || page > 10) return NextResponse.json({ error: "Page must be an integer from 1 to 10." }, { status: 400 });
  const key = `${query.toLowerCase()}\n${sort}\n${page}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return NextResponse.json({ query, sort, page, perPage: PER_PAGE, totalCount: cached.totalCount, hasMore: page * PER_PAGE < cached.totalCount, items: cached.items, cached: true });

  const now = Date.now();
  if (now - windowStartedAt >= RATE_WINDOW_MS) { windowStartedAt = now; upstreamRequests = 0; }
  if (upstreamRequests >= UPSTREAM_LIMIT) {
    const retryAfter = Math.max(1, Math.ceil((windowStartedAt + RATE_WINDOW_MS - now) / 1000));
    return NextResponse.json({ error: "Public GitHub search is cooling down. Search results are rate-limited; try again shortly.", retryAfterSeconds: retryAfter }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
  }
  upstreamRequests++;

  try {
    const params = new URLSearchParams({ q: query, sort, order: "desc", per_page: String(PER_PAGE), page: String(page) });
    const response = await fetch(`https://api.github.com/search/repositories?${params}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "Omen-Community-Catalog/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (response.status === 403 || response.status === 429) {
      const retryAt = Number(response.headers.get("x-ratelimit-reset") || 0);
      const seconds = retryAt ? Math.max(1, retryAt - Math.floor(Date.now() / 1000)) : 60;
      return NextResponse.json({ error: "GitHub's unauthenticated search limit has been reached. No token is used by this app; please retry later.", retryAfterSeconds: seconds }, { status: 429, headers: { "Retry-After": String(seconds) } });
    }
    if (!response.ok) return NextResponse.json({ error: `GitHub search returned HTTP ${response.status}.` }, { status: 502 });
    const payload = await response.json() as { items?: unknown[]; total_count?: number };
    const items = (Array.isArray(payload.items) ? payload.items : []).map(mapGitHubRepository).filter((item): item is NonNullable<ReturnType<typeof mapGitHubRepository>> => item !== null);
    const totalCount = typeof payload.total_count === "number" && Number.isFinite(payload.total_count) ? Math.max(0, payload.total_count) : 0;
    if (cache.size >= 100) {
      for (const [cachedKey, item] of cache) if (item.expiresAt <= now) cache.delete(cachedKey);
      if (cache.size >= 100) cache.clear();
    }
    cache.set(key, { items, totalCount, expiresAt: now + CACHE_MS });
    return NextResponse.json({ query, sort, page, perPage: PER_PAGE, totalCount, hasMore: page * PER_PAGE < totalCount, items, cached: false }, { headers: { "Cache-Control": "private, max-age=0, must-revalidate" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "GitHub search timed out. Try again." : "Could not reach GitHub. Check your connection and retry." }, { status: 502 });
  }
}
