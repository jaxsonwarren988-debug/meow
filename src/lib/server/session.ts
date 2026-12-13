import { cookies, headers } from "next/headers";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

/**
 * Resolves a durable visitor ID from:
 *  1. HttpOnly `galaxy_visitor` cookie
 *  2. `x-galaxy-visitor` header (fallback when browsers block 3rd-party cookies in embedded iframes)
 *  3. Query parameter `?vid=` (used for `navigator.sendBeacon` on page unload)
 *  4. Newly generated UUID
 * Automatically adjusts `SameSite` / `Secure` / `Partitioned` for HTTPS vs local HTTP so sessions NEVER reset.
 */
export async function getVisitorId(request?: Request): Promise<string> {
  const store = await cookies();
  const hdrs = await headers();

  const cookieId = store.get("galaxy_visitor")?.value;
  if (isValidUuid(cookieId)) return cookieId;

  const headerId = request?.headers.get("x-galaxy-visitor") || hdrs.get("x-galaxy-visitor");
  let queryId: string | null = null;
  if (request) {
    try {
      queryId = new URL(request.url).searchParams.get("vid");
    } catch {}
  }

  const id = isValidUuid(headerId)
    ? headerId.trim()
    : isValidUuid(queryId)
      ? queryId.trim()
      : crypto.randomUUID();

  const proto = hdrs.get("x-forwarded-proto") || (request?.url.startsWith("https:") ? "https" : "http");
  const isHttps = proto.includes("https");

  try {
    store.set("galaxy_visitor", id, {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      partitioned: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  } catch {
    // Ignore if headers were already committed
  }

  return id;
}
