import { NextRequest } from "next/server";

/**
 * /g/* — Omen game launcher proxy.
 * Streams games from the original education host but rewrites every absolute
 * origin reference, so the browser address bar / inspectors only ever see /g/...
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPSTREAM = "https://education.herbsbynorthdaysimage.ca/books/gmes";
const ORIGIN_RE = /https?:\/\/education\.herbsbynorthdaysimage\.ca\/books\/gmes/gi;
const PROTO_REL_RE = /(src|href)=(["'])\/\/education\.herbsbynorthdaysimage\.ca\/books\/gmes/gi;

const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  mp4: "video/mp4",
  webm: "video/webm",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  wasm: "application/wasm",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml",
  vtt: "text/vtt",
  manifest: "application/manifest+json",
};

function extOf(p: string) {
  const clean = p.split("?")[0].split("#")[0];
  const i = clean.lastIndexOf(".");
  return i === -1 ? "" : clean.slice(i + 1).toLowerCase();
}

function rewriteHtml(html: string, basePath: string): string {
  let out = html
    .replace(ORIGIN_RE, "/g")
    .replace(PROTO_REL_RE, (_m, attr, quote) => `${attr}=${quote}/g`);
  const baseTag = `<base href="/g${basePath}">`;
  if (out.includes("<head>")) out = out.replace("<head>", `<head>${baseTag}`);
  else if (out.includes("<html>")) out = out.replace("<html>", `<html>${baseTag}`);
  else out = baseTag + out;
  return out;
}

async function handle(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await context.params;
  if (path.some((p) => !p || p === "." || p === ".." || p.includes("\\") || p.includes("\0"))) {
    return new Response("Invalid path", { status: 400 });
  }
  const pathname = "/" + path.join("/");
  const upstreamUrl = `${UPSTREAM}${pathname}${request.nextUrl.search}`;
  const directGameUrl = `${UPSTREAM}/${path.map((part) => encodeURIComponent(part)).join("/")}`;
  const ext = extOf(pathname);
  const isHtml = ext === "html" || ext === "" || ext === "htm";
  const isAsset = !isHtml;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method === "HEAD" ? "HEAD" : "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
        Accept: request.headers.get("accept") || "*/*",
        Referer: `${UPSTREAM}/`,
      },
      redirect: "follow",
      cache: isAsset ? "force-cache" : "no-store",
      signal: AbortSignal.timeout(25000),
    });

    if (!upstream.ok) {
      if (isHtml) {
        return new Response(
          `<!doctype html><html><head><meta charset="utf-8"><title>Omen — game unavailable</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f19;color:#e2e8f0;font:14px system-ui}.c{max-width:420px;padding:28px;border:1px solid #ffffff22;border-radius:16px;background:#ffffff08;text-align:center}h1{font-size:20px;margin:0 0 8px}p{color:#94a3b8;line-height:1.6;margin:0 0 18px}a,button{padding:10px 16px;border-radius:10px;border:1px solid #ffffff2a;background:#1e293b;color:#fff;text-decoration:none;cursor:pointer;font:inherit;margin:0 4px}</style></head><body><div class="c"><h1>This game couldn't be loaded</h1><p>The game file may have moved or blocked embedding. You can still open it in a full tab.</p><a href="${encodeURIComponent(upstreamUrl)}" target="_blank" rel="noopener noreferrer">Open in tab</a><button onclick="location.reload()">Retry</button></div></body></html>`,
          { status: upstream.status >= 400 ? upstream.status : 502, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
        );
      }
      return new Response("Not found", { status: upstream.status >= 400 ? upstream.status : 404 });
    }

    const contentType = upstream.headers.get("content-type") || MIME[ext] || "application/octet-stream";
    const headers = new Headers({
      "Content-Type": isHtml ? "text/html; charset=utf-8" : contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-store",
    });
    for (const key of ["content-range", "accept-ranges"]) {
      const v = upstream.headers.get(key);
      if (v) headers.set(key, v);
    }
    // Games are served only inside this origin's own desktop/library frames.
    // Never opt the proxied content into arbitrary third-party framing.
    headers.set("Content-Security-Policy", "frame-ancestors 'self'");

    if (request.method === "HEAD") return new Response(null, { status: upstream.status, headers });

    if (isHtml) {
      const html = rewriteHtml(await upstream.text(), pathname.replace(/\/[^/]*$/, "/") || "/");
      return new Response(html, { status: 200, headers });
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Game temporarily unavailable</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f19;color:#e2e8f0;font:14px/1.6 system-ui}.card{max-width:430px;margin:20px;padding:26px;border:1px solid #ffffff22;border-radius:16px;background:#ffffff08;text-align:center}h1{font-size:20px;margin:0 0 8px}p{color:#aab6c8;margin:0 0 18px}a,button{display:inline-block;margin:4px;padding:9px 14px;border:1px solid #ffffff28;border-radius:9px;background:#ffffff10;color:#fff;font:inherit;text-decoration:none;cursor:pointer}</style></head><body><main class="card"><h1>Game temporarily unavailable</h1><p>The game catalog is here, but its game-content server did not respond. Try again later or return to the game library.</p><button onclick="location.reload()">Retry</button><a href="${directGameUrl}" target="_blank" rel="noopener noreferrer">Try game provider directly</a><a href="/play" target="_top">Back to Lumen-Play</a><a href="/books" target="_top">Back to game library</a></main></body></html>`, { status: 504, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  }
}

export const GET = handle;
export const HEAD = handle;
