export interface LocalMedia {
  id: string;
  name: string;
  mime: string;
  kind: "audio" | "video" | "image";
  isAnimated?: boolean;
  size?: number;
  createdAt: number;
  blob: Blob;
}

export interface CachedWallpaper {
  url: string;
  name: string;
  mime: string;
  size: number;
  cachedAt: number;
  blob: Blob;
}

const DB_NAME = "galaxy-personal-media";
const DB_VERSION = 2;
const MAX_WALLPAPER_CACHE_BYTES = 140 * 1024 * 1024; // 140 MB cap

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("wallpaperCache")) {
        const store = db.createObjectStore("wallpaperCache", { keyPath: "url" });
        store.createIndex("cachedAt", "cachedAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Media storage is unavailable in this browser."));
  });
}

export async function saveLocalMedia(file: File, kind: "audio" | "video" | "image", customName?: string) {
  const db = await openDB();
  const lower = file.name.toLowerCase();
  const isAnimated =
    kind === "video" ||
    file.type === "image/gif" ||
    file.type === "image/apng" ||
    lower.endsWith(".gif") ||
    lower.endsWith(".apng") ||
    (file.type === "image/webp" && file.size > 250_000);
  const record: LocalMedia = {
    id: crypto.randomUUID(),
    name: (customName?.trim() || file.name.replace(/\.[^.]+$/, "") || "Untitled").slice(0, 120),
    mime: file.type || (kind === "video" ? "video/mp4" : kind === "image" ? "image/webp" : "audio/mpeg"),
    kind,
    isAnimated,
    size: file.size,
    createdAt: Date.now(),
    blob: file,
  };
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("Not enough device storage. Try a smaller file."));
    });
  } finally {
    db.close();
  }
  return record;
}

export async function getLocalMedia(id: string): Promise<LocalMedia | undefined> {
  if (typeof indexedDB === "undefined" || !id) return undefined;
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("files").objectStore("files").get(id);
      request.onsuccess = () => resolve(request.result as LocalMedia | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function listLocalMedia(kind: "audio" | "video" | "image"): Promise<LocalMedia[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("files").objectStore("files").getAll();
      request.onsuccess = () =>
        resolve(
          (request.result as LocalMedia[])
            .filter((f) => f.kind === kind)
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function listWallpaperUploads(): Promise<LocalMedia[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("files").objectStore("files").getAll();
      request.onsuccess = () =>
        resolve(
          (request.result as LocalMedia[])
            .filter((f) => f.kind === "video" || f.kind === "image")
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function renameLocalMedia(id: string, name: string): Promise<void> {
  const clean = name.trim().slice(0, 120);
  if (!clean || typeof indexedDB === "undefined") return;
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      const store = tx.objectStore("files");
      const req = store.get(id);
      req.onsuccess = () => {
        const record = req.result as LocalMedia | undefined;
        if (record) store.put({ ...record, name: clean });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function removeLocalMedia(id: string) {
  if (typeof indexedDB === "undefined") return;
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/* ---------- Wallpaper IndexedDB Cache ---------- */

export async function getCachedWallpaper(url: string): Promise<CachedWallpaper | undefined> {
  if (typeof indexedDB === "undefined" || !url) return undefined;
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("wallpaperCache").objectStore("wallpaperCache").get(url);
      req.onsuccess = () => resolve(req.result as CachedWallpaper | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  } finally {
    db.close();
  }
}

export async function cacheWallpaperFromUrl(url: string, name: string): Promise<boolean> {
  if (typeof indexedDB === "undefined" || !url) return false;
  try {
    const existing = await getCachedWallpaper(url);
    if (existing) return true;
    const response = await fetch(url, { mode: "cors", credentials: "omit" });
    if (!response.ok) return false;
    const blob = await response.blob();
    if (!blob.size || blob.size > 40 * 1024 * 1024) return false;
    const db = await openDB();
    try {
      const all = await new Promise<CachedWallpaper[]>((resolve, reject) => {
        const req = db.transaction("wallpaperCache").objectStore("wallpaperCache").getAll();
        req.onsuccess = () => resolve((req.result as CachedWallpaper[]) || []);
        req.onerror = () => reject(req.error);
      });
      const sorted = [...all].sort((a, b) => a.cachedAt - b.cachedAt);
      let total = sorted.reduce((sum, item) => sum + item.size, 0) + blob.size;
      const toDelete: string[] = [];
      for (const item of sorted) {
        if (total <= MAX_WALLPAPER_CACHE_BYTES) break;
        toDelete.push(item.url);
        total -= item.size;
      }
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("wallpaperCache", "readwrite");
        const store = tx.objectStore("wallpaperCache");
        for (const key of toDelete) store.delete(key);
        store.put({
          url,
          name: name.slice(0, 120),
          mime: blob.type || "image/webp",
          size: blob.size,
          cachedAt: Date.now(),
          blob,
        } satisfies CachedWallpaper);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

export async function getWallpaperCacheStats(): Promise<{ count: number; bytes: number; urls: string[] }> {
  if (typeof indexedDB === "undefined") return { count: 0, bytes: 0, urls: [] };
  const db = await openDB();
  try {
    const all = await new Promise<CachedWallpaper[]>((resolve, reject) => {
      const req = db.transaction("wallpaperCache").objectStore("wallpaperCache").getAll();
      req.onsuccess = () => resolve((req.result as CachedWallpaper[]) || []);
      req.onerror = () => reject(req.error);
    });
    return {
      count: all.length,
      bytes: all.reduce((sum, item) => sum + item.size, 0),
      urls: all.map((item) => item.url),
    };
  } catch {
    return { count: 0, bytes: 0, urls: [] };
  } finally {
    db.close();
  }
}

export async function clearWallpaperCache(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("wallpaperCache", "readwrite");
      tx.objectStore("wallpaperCache").clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/* ---------- Instant Boot-Screen Wallpaper Hint ---------- */

export interface BootWallpaperHint {
  id: string;
  poster: string;
  video: string;
  label: string;
}

const BOOT_WP_KEY = "galaxy_last_wp";

export function saveBootWallpaperHint(hint: BootWallpaperHint): void {
  if (typeof window === "undefined") return;
  try {
    // Keep hint tiny (<2KB) so it never fills localStorage
    const safePoster = hint.poster.startsWith("data:") && hint.poster.length > 60_000 ? "" : hint.poster;
    localStorage.setItem(BOOT_WP_KEY, JSON.stringify({ ...hint, poster: safePoster }));
  } catch {}
}

export function loadBootWallpaperHint(): BootWallpaperHint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(BOOT_WP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BootWallpaperHint;
    if (parsed && typeof parsed === "object" && typeof parsed.id === "string") return parsed;
  } catch {}
  return null;
}
