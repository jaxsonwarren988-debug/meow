import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Conservative embed policy.
 *
 * A server-side HEAD request here used to fetch arbitrary user-supplied URLs.
 * Besides being unreliable (redirects, CDN variation, virtual hosting), that
 * created an SSRF surface: a hostname can resolve to private infrastructure
 * even when its textual form looks public. Browser code also cannot verify
 * cross-origin iframe failures. We therefore only approve same-origin app
 * routes here. External sites get the safe, explicit external-open UI; the
 * user may still choose “Try embed anyway” in the browser themselves.
 *
 * Never strip or proxy around a destination's X-Frame-Options or CSP.
 */
export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("url") || "").trim();
  if (!raw) {
    return NextResponse.json({ embeddable: false, reason: "Missing URL" }, { status: 400 });
  }

  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return NextResponse.json({ embeddable: true, reason: "Same-origin app" });
  }

  let url: URL;
  try {
    url = new URL(raw);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("Unsupported URL");
    }
  } catch {
    return NextResponse.json({ embeddable: false, reason: "Invalid or unsafe URL" }, { status: 400 });
  }

  return NextResponse.json({
    embeddable: false,
    reason: `Embedding ${url.hostname} cannot be verified safely. Open the site in a new tab instead; its own frame policy is controlled by that site.`,
    domain: url.hostname,
    external: true,
  });
}
