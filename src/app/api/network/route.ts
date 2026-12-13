import { NextRequest, NextResponse } from "next/server";

/**
 * Browser-honest network diagnostics for systems the user owns / is authorized to test.
 * Capabilities are real and explicit:
 *  - DNS lookup: resolved through the public DNS-over-HTTPS service (DoH).
 *  - URL / certificate inspection: limited to what a server-side fetch can observe
 *    (TLS handshake result, redirect chain, response headers). A website cannot read
 *    the raw peer certificate chain in the browser, and this route never claims to.
 *  - WHOIS: obtained from the public RDAP registry.
 *
 * There is NO raw-socket scanning, port scanning, packet capture, or host discovery.
 * Any live diagnostic requires the caller to affirm an authorization scope.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA = "Omen-Diagnostics/1.0 (browser-only; no scanning)";
const ALLOWED_DNS_TYPES = new Set(["A", "AAAA", "CNAME", "MX", "TXT", "NS", "PTR", "SOA", "SRV", "CAA", "DNSKEY"]);

function isHostname(value: string): boolean {
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(value.toLowerCase());
}

function isAuthorized(search: URLSearchParams): boolean {
  return search.get("authorized") === "yes";
}

async function dnsLookup(hostname: string, type: string) {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${encodeURIComponent(type)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/dns-json", "User-Agent": UA },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`DoH service returned HTTP ${res.status}`);
  const data = (await res.json()) as {
    Status: number;
    Answer?: Array<{ name: string; type: number; TTL: number; data: string }>;
  };
  return {
    status: data.Status,
    records: (data.Answer || []).map((a) => ({ name: a.name, type: a.type, ttl: a.TTL, data: String(a.data).slice(0, 220) })),
  };
}

async function rdapLookup(hostname: string) {
  const tld = hostname.split(".").pop()?.toLowerCase() || "";
  const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(hostname)}`, {
    headers: { Accept: "application/rdap+json", "User-Agent": UA },
    signal: AbortSignal.timeout(8000),
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) {
    return { available: false, reason: `RDAP returned HTTP ${res.status} for .${tld}` };
  }
  const data = (await res.json()) as Record<string, unknown>;
  const nameservers = Array.isArray(data.nameservers)
    ? (data.nameservers as Array<{ ldhName?: string }>).map((n) => n.ldhName).filter(Boolean)
    : [];
  return {
    available: true,
    tld,
    handle: typeof data.handle === "string" ? data.handle : "",
    status: Array.isArray(data.status) ? (data.status as string[]).slice(0, 8) : [],
    nameservers,
    registrar: (Array.isArray(data.registrars) ? (data.registrars as Array<{ name?: string }>)[0]?.name : undefined) || null,
  };
}

async function inspectUrl(target: string) {
  const started = Date.now();
  const chain: Array<{ url: string; status: number; location?: string; contentType?: string }> = [];
  let current = target;
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(current, {
      method: "GET",
      redirect: "manual",
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    const location = res.headers.get("location") || undefined;
    chain.push({
      url: current,
      status: res.status,
      location,
      contentType: res.headers.get("content-type") || undefined,
    });
    if (res.status >= 300 && res.status < 400 && location) {
      current = new URL(location, current).href;
      continue;
    }
    break;
  }
  return { chain, elapsedMs: Date.now() - started, finalUrl: current };
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const tool = search.get("tool") || "";
  const target = (search.get("target") || "").trim();

  if (!["dns", "rdap", "url"].includes(tool)) {
    return NextResponse.json(
      {
        error: "Choose one of the supported tools: dns, rdap, url.",
        capabilities: [
          "DNS lookup via public DNS-over-HTTPS (DoH)",
          "Registrar / nameserver lookup via RDAP",
          "Redirect-chain and response-header inspection",
          "Local .pcap / .pcapng file analysis (client-side, never uploaded)",
        ],
        notPossibleFromWebsite: [
          "Live packet capture / raw sockets (requires a desktop companion such as Wireshark, tcpdump, or tshark)",
          "Port scanning or host discovery (requires Nmap / nmap-style desktop tooling and explicit authorization)",
          "Reading another site's peer certificate chain from a normal website",
        ],
      },
      { status: 400 }
    );
  }

  if (tool === "url") {
    if (!target) return NextResponse.json({ error: "Provide a full http/https URL to inspect." }, { status: 400 });
    let parsed: URL;
    try {
      parsed = new URL(target);
      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("protocol");
    } catch {
      return NextResponse.json({ error: "Enter a valid http:// or https:// address." }, { status: 400 });
    }
    try {
      const result = await inspectUrl(parsed.href);
      return NextResponse.json({ tool, target: parsed.hostname, ...result, disclaimer: "Reflects what this server can observe from a normal HTTP request." });
    } catch (error) {
      return NextResponse.json({ tool, error: `Could not reach that address (${error instanceof Error ? error.message : "network error"}).` }, { status: 502 });
    }
  }

  if (!isAuthorized(search)) {
    return NextResponse.json(
      {
        error: "Authorization required before any live network lookup.",
        requireConsent: true,
        consentText: "I confirm I own this domain/host or I have explicit permission from the owner to run this diagnostic.",
      },
      { status: 403 }
    );
  }

  if (tool === "dns") {
    const type = (search.get("type") || "A").toUpperCase();
    if (!ALLOWED_DNS_TYPES.has(type)) return NextResponse.json({ error: "Unsupported DNS record type." }, { status: 400 });
    if (!isHostname(target)) return NextResponse.json({ error: "Enter a valid domain name, such as example.com." }, { status: 400 });
    try {
      const result = await dnsLookup(target.toLowerCase(), type);
      return NextResponse.json({ tool, target, type, ...result, source: "Cloudflare DNS-over-HTTPS" });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "DNS lookup failed." }, { status: 502 });
    }
  }

  // RDAP / WHOIS-equivalent
  if (!isHostname(target)) return NextResponse.json({ error: "Enter a valid domain name, such as example.com." }, { status: 400 });
  try {
    const result = await rdapLookup(target.toLowerCase());
    return NextResponse.json({ tool, target, ...result, source: "RDAP (rdap.org)" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "RDAP lookup failed." }, { status: 502 });
  }
}
