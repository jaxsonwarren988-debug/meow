const LEGACY_WORKERS = /\/(?:servy|sw|uv\.sw|scramjet\.sw|prism\.sw|service-worker)\.js$/;

export function internalAppUrl(raw: string, origin?: string): string | null {
  try {
    const url = new URL(raw, origin || "https://galaxy.local");
    const local = origin ? url.origin === origin : raw.startsWith("/");
    if (!local && url.hostname !== "education.herbsbynorthdaysimage.ca") return null;
    if (url.pathname === "/pyrite" || url.pathname.startsWith("/pyrite/")) return "/pyrite/";
    if (url.pathname === "/ripple" || url.pathname.startsWith("/ripple/")) return "/ripple";
    return null;
  } catch { return null; }
}

export function safeResource(raw: string): string | null {
  try {
    raw = raw.trim();
    if (!raw || /\s/.test(raw) || (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw))) return null;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const url = new URL(normalized);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export async function repairLegacyWorkers() {
  if (!("serviceWorker" in navigator)) return 0;
  const registrations = await navigator.serviceWorker.getRegistrations();
  let repaired = 0;
  for (const registration of registrations) {
    const script = registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL;
    if (!script) continue;
    const url = new URL(script);
    if (url.origin === location.origin && LEGACY_WORKERS.test(url.pathname)) {
      if (await registration.unregister()) repaired++;
    }
  }
  return repaired;
}
