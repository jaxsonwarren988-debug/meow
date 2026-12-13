import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { galaxyStates } from "@/db/schema";
import { DEFAULT_STATE, THEMES, SEARCH_ENGINES } from "@/lib/data";
import type { AppOverride, GalaxyState, SavedLiveUrl } from "@/lib/types";
import { getVisitorId } from "@/lib/server/session";
import {
  isSafeMediaRef,
  normalizeAppearance,
  normalizeDesktopLayout,
  normalizeLuxProfile,
  normalizeWallpaper,
  upgradePreferences,
} from "@/lib/preferences";

export const dynamic = "force-dynamic";

function sanitizeAppNames(input: unknown, fallback: Record<string, AppOverride>): Record<string, AppOverride> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fallback;
  const clean: Record<string, AppOverride> = {};
  for (const [id, raw] of Object.entries(input).slice(0, 160)) {
    if (!id || id.length > 80 || !raw || typeof raw !== "object") continue;
    const o = raw as Partial<AppOverride>;
    const entry: AppOverride = {};
    if (typeof o.name === "string" && o.name.trim()) entry.name = o.name.trim().slice(0, 48);
    if (typeof o.description === "string") entry.description = o.description.trim().slice(0, 160);
    if (typeof o.category === "string" && o.category.trim()) entry.category = o.category.trim().slice(0, 40);
    if (typeof o.icon === "string" && isSafeMediaRef(o.icon)) entry.icon = o.icon.slice(0, 1200);
    if (typeof o.color === "string" && /^#[a-f0-9]{6}$/i.test(o.color)) entry.color = o.color;
    if (Object.keys(entry).length > 0) clean[id] = entry;
  }
  return clean;
}

function sanitizeLiveUrls(input: unknown, fallback: SavedLiveUrl[]): SavedLiveUrl[] {
  if (!Array.isArray(input)) return fallback;
  return input
    .filter((u): u is SavedLiveUrl =>
      Boolean(
        u &&
          typeof u.id === "string" &&
          typeof u.name === "string" &&
          typeof u.url === "string" &&
          (/^https:\/\//i.test(u.url) || /^\/(?!\/)/.test(u.url)) &&
          (u.kind === "video" || u.kind === "image")
      )
    )
    .slice(0, 60)
    .map((u) => ({
      id: u.id.slice(0, 64),
      name: u.name.trim().slice(0, 80) || "Custom Wallpaper",
      url: u.url.slice(0, 1800),
      kind: u.kind,
      createdAt: typeof u.createdAt === "number" && Number.isFinite(u.createdAt) ? u.createdAt : Date.now(),
    }));
}

function sanitizeState(input: unknown, old: GalaxyState): GalaxyState {
  const current: GalaxyState = { ...DEFAULT_STATE, ...old, ...upgradePreferences(old) };
  if (!input || typeof input !== "object") return current;
  const value = input as Partial<GalaxyState>;
  const strings = (v: unknown, fallback: string[], max = 1000) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max) : fallback;
  const incomingSavedAt = typeof value.savedAt === "number" && Number.isFinite(value.savedAt) ? value.savedAt : current.savedAt || 0;

  return {
    ...current,
    savedAt: Math.max(incomingSavedAt, current.savedAt || 0),
    theme: THEMES.some((t) => t.id === value.theme) ? value.theme! : current.theme,
    background: isSafeMediaRef(value.background) && value.background ? value.background : current.background,
    mode: value.mode === "website" || value.mode === "os" ? value.mode : current.mode,
    tabName: typeof value.tabName === "string" ? value.tabName.slice(0, 240) : current.tabName,
    tabIcon: isSafeMediaRef(value.tabIcon) ? value.tabIcon!.slice(0, 2000) : current.tabIcon,
    antiClose: typeof value.antiClose === "boolean" ? value.antiClose : current.antiClose,
    autoAB: typeof value.autoAB === "boolean" ? value.autoAB : current.autoAB,
    autoBlob: typeof value.autoBlob === "boolean" ? value.autoBlob : current.autoBlob,
    proxy: ["sj2", "sj", "uv"].includes(value.proxy || "") ? value.proxy! : current.proxy,
    transport: ["libcurl", "epoxy"].includes(value.transport || "") ? value.transport! : current.transport,
    wisp: typeof value.wisp === "string" ? value.wisp.slice(0, 500) : current.wisp,
    searchEngine: value.searchEngine && value.searchEngine in SEARCH_ENGINES ? value.searchEngine : current.searchEngine,
    pinnedApps: strings(value.pinnedApps, current.pinnedApps, 200),
    favoriteGames: strings(value.favoriteGames, current.favoriteGames, 800),
    recentGames: strings(value.recentGames, current.recentGames, 30),
    bookmarks: Array.isArray(value.bookmarks)
      ? value.bookmarks
          .filter((b) => b && typeof b.id === "string" && typeof b.title === "string" && typeof b.url === "string" && /^https?:\/\//.test(b.url))
          .slice(0, 200)
      : current.bookmarks,
    recentBackgrounds: strings(value.recentBackgrounds, current.recentBackgrounds, 6).filter(isSafeMediaRef).slice(0, 3),
    customApps: Array.isArray(value.customApps)
      ? value.customApps
          .filter((a) => a && typeof a.id === "string" && typeof a.name === "string" && typeof a.url === "string" && (/^https?:\/\//.test(a.url) || /^\/(?!\/)/.test(a.url)))
          .slice(0, 150)
          .map((a) => ({
            ...a,
            id: a.id.slice(0, 64),
            name: a.name.trim().slice(0, 60),
            url: a.url.slice(0, 1500),
            description: typeof a.description === "string" ? a.description.slice(0, 180) : undefined,
            genre: typeof a.genre === "string" ? a.genre.slice(0, 40) : "Custom",
            color: typeof a.color === "string" && /^#[a-f0-9]{6}$/i.test(a.color) ? a.color : undefined,
            icon: a.icon && isSafeMediaRef(a.icon) ? a.icon.slice(0, 1000) : undefined,
          }))
      : current.customApps,
    installedStoreApps: Array.isArray(value.installedStoreApps)
      ? [...new Set(strings(value.installedStoreApps, [], 150))]
      : current.installedStoreApps,
    savedStoreApps: Array.isArray(value.savedStoreApps)
      ? [...new Set(strings(value.savedStoreApps, [], 300).filter((id) => /^[\w-]{1,100}$/.test(id)))]
      : current.savedStoreApps,
    savedGitHubRepos: Array.isArray(value.savedGitHubRepos)
      ? [...new Set(strings(value.savedGitHubRepos, [], 200).filter((repo) => /^[A-Za-z0-9_.-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(repo)))]
      : current.savedGitHubRepos,
    customAppNames: value.customAppNames !== undefined ? sanitizeAppNames(value.customAppNames, current.customAppNames) : current.customAppNames,
    savedLiveUrls: value.savedLiveUrls !== undefined ? sanitizeLiveUrls(value.savedLiveUrls, current.savedLiveUrls) : current.savedLiveUrls,
    popupInterceptor: typeof value.popupInterceptor === "boolean" ? value.popupInterceptor : current.popupInterceptor,
    appearance: normalizeAppearance(value.appearance, current.appearance),
    wallpaper: normalizeWallpaper(value.wallpaper, current.wallpaper),
    desktopLayout: normalizeDesktopLayout(value.desktopLayout, current.desktopLayout),
    savedStations: strings(value.savedStations, current.savedStations, 100),
    luxProfile: normalizeLuxProfile(value.luxProfile, current.luxProfile),
    weatherCities: Array.isArray(value.weatherCities)
      ? strings(value.weatherCities, current.weatherCities, 12).map((c) => c.trim().slice(0, 60)).filter(Boolean)
      : current.weatherCities,
    weatherUnit: value.weatherUnit === "C" || value.weatherUnit === "F" ? value.weatherUnit : current.weatherUnit,
    quickExitKey: typeof value.quickExitKey === "string" ? value.quickExitKey.slice(0, 1) : current.quickExitKey,
    quickExitUrl: typeof value.quickExitUrl === "string" && /^https:\/\//i.test(value.quickExitUrl) ? value.quickExitUrl.slice(0, 500) : current.quickExitUrl,
  };
}

export async function GET(request: Request) {
  try {
    const visitorId = await getVisitorId(request);
    const [existing] = await db.select().from(galaxyStates).where(eq(galaxyStates.visitorId, visitorId)).limit(1);
    if (!existing) {
      await db.insert(galaxyStates).values({ visitorId, data: DEFAULT_STATE }).onConflictDoNothing();
      return NextResponse.json(
        { state: DEFAULT_STATE, visitorId, savedAt: 0, isNew: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    const clean = sanitizeState({}, existing.data);
    return NextResponse.json(
      { state: clean, visitorId, savedAt: clean.savedAt || 0, isNew: false, updatedAt: existing.updatedAt },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("state GET failed", error);
    return NextResponse.json(
      { error: "Preferences are saved locally while the database is unavailable.", offline: true },
      { status: 503 }
    );
  }
}

async function writeState(request: Request) {
  try {
    const visitorId = await getVisitorId(request);
    const rawText = await request.text();
    if (!rawText || rawText.length > 900_000) {
      return NextResponse.json({ ok: false, error: "Invalid state payload size" }, { status: 400 });
    }
    const body = JSON.parse(rawText) as { patch?: Partial<GalaxyState>; state?: Partial<GalaxyState>; force?: boolean };
    const payload = (body?.patch ?? body?.state ?? body) as Partial<GalaxyState>;
    const force = Boolean(body?.force);

    const next = await db.transaction(async (tx) => {
      await tx.insert(galaxyStates).values({ visitorId, data: DEFAULT_STATE }).onConflictDoNothing();
      const [row] = await tx.select().from(galaxyStates).where(eq(galaxyStates.visitorId, visitorId)).for("update");
      const current = sanitizeState({}, row.data);
      const incomingTs = typeof payload?.savedAt === "number" && Number.isFinite(payload.savedAt) ? payload.savedAt : Date.now();
      // Ignore strictly older delayed saves unless explicitly forced
      if (!force && current.savedAt > 0 && incomingTs > 0 && incomingTs < current.savedAt - 500) {
        return current;
      }
      const merged = sanitizeState({ ...payload, savedAt: Math.max(incomingTs, Date.now()) }, current);
      await tx.update(galaxyStates).set({ data: merged, updatedAt: new Date() }).where(eq(galaxyStates.visitorId, visitorId));
      return merged;
    });
    return NextResponse.json({ ok: true, state: next, savedAt: next.savedAt, visitorId });
  } catch (error) {
    console.error("state write failed", error);
    return NextResponse.json({ ok: false, error: "Could not sync preferences. Your local copy is retained." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return writeState(request);
}

// POST supports navigator.sendBeacon() during tab close / reload so edits are never lost.
export async function POST(request: Request) {
  return writeState(request);
}
