import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { pageViewSummary, visits } from "@/db/schema";
import { getVisitorId } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { path } = await request.json();
    if (typeof path !== "string") return NextResponse.json({ ok: false }, { status: 400 });
    const visitorId = await getVisitorId();
    const cleanPath = path.slice(0, 240);
    await db.insert(visits).values({ visitorId, path: cleanPath });
    await db.insert(pageViewSummary).values({ path: cleanPath, count: 1, updatedAt: new Date() })
      .onConflictDoUpdate({ target: pageViewSummary.path, set: { count: sql`${pageViewSummary.count} + 1`, updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
