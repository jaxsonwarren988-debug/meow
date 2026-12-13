import { NextRequest } from "next/server";

const SOURCE = "https://education.herbsbynorthdaysimage.ca";

interface CacheEntry {
  body: string;
  contentType: string;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();

function rewritePyriteHtml(html: string): string {
  // Rewrite SvelteKit base and ALL relative ./_app/ references so nested iframes / browsers never 404 or white-screen
  let out = html
    .replace(/base:\s*new URL\(["']\.["'],\s*location\)\.pathname\.slice\(0,\s*-1\)/g, 'base: "/pyrite"')
    .replace(/href="\.\/_app\//g, 'href="/pyrite/_app/')
    .replace(/src="\.\/_app\//g, 'src="/pyrite/_app/')
    .replace(/import\("\.\/_app\//g, 'import("/pyrite/_app/')
    .replace(/import\('\.\/_app\//g, "import('/pyrite/_app/")
    .replace(/href="\.\.\/_app\//g, 'href="/pyrite/_app/')
    .replace(/import\("\.\.\/_app\//g, 'import("/pyrite/_app/');

  const headInject = [
    '<base href="/pyrite/">',
    '<style>html,body{color-scheme:dark;margin:0;min-height:100%;background:#0c0e17!important;color:#edf0fc!important}button,input{font-family:inherit}::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-thumb{background:#ffffff28;border-radius:12px}</style>',
  ].join("");

  if (out.includes("<head>")) {
    out = out.replace("<head>", `<head>${headInject}`);
  } else {
    out = headInject + out;
  }
  return out;
}

const ERROR_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pyrite — Reconnecting</title>
  <style>
    *{box-sizing:border-box}
    html,body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0e17;color:#edf0fc;font:14px/1.6 system-ui,-apple-system,sans-serif}
    .card{max-width:440px;padding:30px;border:1px solid rgba(255,255,255,.12);border-radius:16px;background:rgba(255,255,255,.04);text-align:center}
    h1{margin:0 0 8px;font-size:22px;font-weight:600}
    p{margin:0 0 20px;color:#a5b0c7;font-size:13px}
    .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
    button,a{padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;text-decoration:none;cursor:pointer;font:inherit;font-size:12.5px}
    .primary{background:#86efac;color:#052e16;border-color:#86efac;font-weight:600}
  </style>
</head>
<body>
  <div class="card">
    <h1>Pyrite couldn&apos;t load right now</h1>
    <p>The upstream movie catalog server took too long to respond or is temporarily offline. No service-worker proxy is involved.</p>
    <div class="row">
      <button class="primary" onclick="location.reload()">Retry</button>
      <a href="https://education.herbsbynorthdaysimage.ca/pyrite/" target="_blank" rel="noopener noreferrer">Open upstream directly</a>
      <a href="/os" target="_top">Desktop</a>
    </div>
  </div>
</body>
</html>`;

/**
 * Fixed-host, fixed-namespace Pyrite bridge.
 * - Redirects bare /pyrite -> /pyrite/
 * - Caches HTML & __data.json in memory for blazing-fast repeat opens
 * - Rewrites relative ./_app/ references so nested iframes never white-screen
 * - Supports GET & HEAD, streaming HLS & byte-range requests
 */
export async function servePyrite(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  const { path = [] } = await context.params;

  // Bare /pyrite (no trailing slash) -> relative redirect to /pyrite/ (safe behind any HTTPS proxy)
  if (path.length === 0 && !request.nextUrl.pathname.endsWith("/")) {
    return new Response(null, {
      status: 307,
      headers: { Location: `/pyrite/${request.nextUrl.search}` },
    });
  }

  if (path.some((part) => !part || part === "." || part === ".." || part.includes("\\") || part.includes("\0"))) {
    return new Response("Invalid path", { status: 400 });
  }

  const pathname = path.join("/");
  const upstreamUrl = new URL(`/pyrite/${pathname}`, SOURCE);
  upstreamUrl.search = request.nextUrl.search;
  upstreamUrl.searchParams.delete("api");
  upstreamUrl.searchParams.delete("embedded");
  upstreamUrl.searchParams.delete("_rsc");

  const isHtmlRoute = !pathname || pathname === "watch" || pathname === "shows" || pathname === "movies";
  const isDataRoute = pathname.endsWith("__data.json");
  const isImmutable = pathname.startsWith("_app/immutable/");
  const isStreamOrProxy = pathname === "api/stream" || pathname === "api/proxy";
  const cacheKey = `${request.method}:${upstreamUrl.pathname}${upstreamUrl.search}`;

  // Serve cached HTML / catalog JSON immediately (<10ms!)
  if (request.method === "GET" && (isHtmlRoute || isDataRoute)) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return new Response(hit.body, {
        status: 200,
        headers: {
          "Content-Type": hit.contentType,
          "X-Galaxy-Transport": "direct-origin-cache",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, max-age=60",
        },
      });
    }
  }

  const headers = new Headers({
    Accept: request.headers.get("accept") || "*/*",
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
  });
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method === "HEAD" ? "HEAD" : "GET",
      headers,
      redirect: "manual",
      cache: isImmutable ? "force-cache" : "no-store",
      signal: AbortSignal.timeout(isStreamOrProxy ? 90000 : 18000),
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      const target = new URL(upstream.headers.get("location") || upstreamUrl, upstreamUrl);
      if (target.origin !== SOURCE || !target.pathname.startsWith("/pyrite")) {
        return new Response("Unsupported redirect", { status: 502 });
      }
      return new Response(null, {
        status: upstream.status,
        headers: { Location: target.pathname + target.search },
      });
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const responseHeaders = new Headers({
      "Content-Type": contentType,
      "X-Galaxy-Transport": "direct-origin",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isImmutable
        ? "public, max-age=31536000, immutable"
        : isHtmlRoute || isDataRoute
          ? "private, max-age=60"
          : "no-store",
    });

    for (const key of ["content-range", "accept-ranges", "content-language"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }

    if (request.method === "HEAD") {
      return new Response(null, { status: upstream.status, headers: responseHeaders });
    }

    if (contentType.includes("text/html")) {
      const rawHtml = await upstream.text();
      if (!upstream.ok || /Internal Service Worker Error|attempted to fetch from same origin/i.test(rawHtml)) {
        throw new Error("Upstream Pyrite returned an error document");
      }
      const rewritten = rewritePyriteHtml(rawHtml);
      if (isHtmlRoute && rewritten.length < 1_500_000) {
        if (responseCache.size > 24) responseCache.clear();
        responseCache.set(cacheKey, { body: rewritten, contentType, expiresAt: Date.now() + 180_000 });
      }
      return new Response(rewritten, { status: 200, headers: responseHeaders });
    }

    if (isDataRoute && upstream.ok) {
      const text = await upstream.text();
      if (text.length < 1_500_000) {
        responseCache.set(cacheKey, { body: text, contentType, expiresAt: Date.now() + 120_000 });
      }
      return new Response(text, { status: 200, headers: responseHeaders });
    }

    if (!upstream.ok && !pathname.startsWith("_app/") && pathname !== "api/proxy") {
      return Response.json(
        { error: "The media service is temporarily unavailable. Please retry.", results: [] },
        { status: 502 }
      );
    }

    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    // Serve stale cache if available rather than failing
    const stale = responseCache.get(cacheKey);
    if (stale && request.method === "GET") {
      return new Response(stale.body, {
        status: 200,
        headers: { "Content-Type": stale.contentType, "X-Galaxy-Transport": "direct-origin-stale" },
      });
    }
    if (pathname.startsWith("api/") || pathname.endsWith(".json")) {
      return Response.json(
        { error: "Pyrite's provider did not respond. Please retry shortly.", results: [] },
        { status: 502 }
      );
    }
    return new Response(ERROR_HTML, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}
