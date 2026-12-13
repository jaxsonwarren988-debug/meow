import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const STATIONS = new Set(["groovesalad", "dronezone", "deepspaceone"]);

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!STATIONS.has(id)) return NextResponse.json({ error: "Unknown station" }, { status: 400 });
  try {
    const upstream = await fetch(`https://somafm.com/${id}.pls`, { signal: AbortSignal.timeout(10000), next: { revalidate: 900 } });
    if (!upstream.ok) throw new Error("Station unavailable");
    const playlist = await upstream.text();
    const streams = [...playlist.matchAll(/^File\d+=(https?:\/\/[^\r\n]+)/gm)].map((m) => m[1].replace(/^http:/, "https:")).filter((value) => { try { const url = new URL(value); return /^ice\d*\.somafm\.com$/.test(url.hostname); } catch { return false; } });
    if (!streams.length) throw new Error("No streams");
    return NextResponse.json({ streams, provider: "SomaFM", source: `https://somafm.com/${id}/` });
  } catch { return NextResponse.json({ error: "This station is temporarily unavailable. Try an ambient track or your own music." }, { status: 502 }); }
}
