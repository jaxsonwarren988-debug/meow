/**
 * GitHub Open-Source Spices & Tweaks Discovery / Safe CSS Importer
 * ------------------------------------------------------------------
 * 1. GET /api/spices?q=...          Searches GitHub for Linux Mint / Cinnamon / GTK / CSS themes & tweaks
 * 2. GET /api/spices?importCss=...  Safely fetches & sanitizes a CSS stylesheet from raw.githubusercontent.com
 */

import { NextRequest, NextResponse } from "next/server";
import { sanitizeUserCss } from "@/lib/plugins";

export const dynamic = "force-dynamic";

export interface GithubRepoSpice {
  id: number;
  name: string;
  fullName: string;
  description: string;
  stars: number;
  url: string;
  owner: string;
  language: string;
  topics: string[];
}

const searchCache = new Map<string, { items: GithubRepoSpice[]; expiresAt: number }>();

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const importUrl = (sp.get("importUrl") || "").trim();

  if (importUrl) {
    let parsed: URL;
    try {
      parsed = new URL(importUrl);
      const allowedHosts = new Set(["raw.githubusercontent.com", "gist.githubusercontent.com"]);
      if (parsed.protocol !== "https:" || !allowedHosts.has(parsed.hostname)) {
        return NextResponse.json({ error: "Only raw.githubusercontent.com and gist.githubusercontent.com HTTPS URLs are allowed." }, { status: 400 });
      }
      if (!/\.(css|json)$/i.test(parsed.pathname)) {
        return NextResponse.json({ error: "Only .css or .json tweak pack files can be imported." }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid GitHub raw URL." }, { status: 400 });
    }

    try {
      const res = await fetch(parsed.href, {
        headers: { "User-Agent": "GalaxyOS-Spices/10.0" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return NextResponse.json({ error: `GitHub returned HTTP ${res.status}` }, { status: 502 });
      const text = (await res.text()).slice(0, 24000);
      if (parsed.pathname.toLowerCase().endsWith(".json")) {
        const json = JSON.parse(text) as Record<string, unknown>;
        return NextResponse.json({ kind: "json", data: json });
      }
      return NextResponse.json({ kind: "css", css: sanitizeUserCss(text) });
    } catch {
      return NextResponse.json({ error: "Could not fetch or parse file from GitHub." }, { status: 502 });
    }
  }

  const q = (sp.get("q") || "cinnamon theme OR linux-mint spice").trim().slice(0, 80);
  const key = q.toLowerCase();
  const hit = searchCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return NextResponse.json({ items: hit.items, cached: true });
  }

  try {
    const params = new URLSearchParams({
      q: `${q} (cinnamon OR gtk-theme OR css-theme OR linux-mint OR desktop-theme)`,
      sort: "stars",
      order: "desc",
      per_page: "12",
    });
    const res = await fetch(`https://api.github.com/search/repositories?${params}`, {
      headers: {
        "User-Agent": "GalaxyOS-Spices/10.0",
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
    const data = await res.json();
    const items: GithubRepoSpice[] = ((data?.items || []) as Array<{
      id: number;
      name: string;
      full_name: string;
      description?: string;
      stargazers_count: number;
      html_url: string;
      owner?: { login?: string };
      language?: string;
      topics?: string[];
    }>).map((r) => ({
      id: r.id,
      name: r.name,
      fullName: r.full_name,
      description: (r.description || "Open-source theme / desktop tweak repository on GitHub.").slice(0, 140),
      stars: r.stargazers_count || 0,
      url: r.html_url,
      owner: r.owner?.login || "github",
      language: r.language || "CSS",
      topics: (r.topics || []).slice(0, 4),
    }));
    if (searchCache.size > 40) searchCache.clear();
    searchCache.set(key, { items, expiresAt: Date.now() + 600_000 });
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({
      items: [],
      rateLimited: true,
      message: "GitHub live search is rate-limited right now. All 18 built-in GitHub Spices above install instantly with 1 click!",
    });
  }
}
