import { NextResponse } from "next/server";
import { db } from "@/db";
import { linkEvents } from "@/db/schema";
import { getVisitorId } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body.category !== "string" || typeof body.destination !== "string") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const visitorId = await getVisitorId();
    await db.insert(linkEvents).values({
      visitorId,
      category: body.category.slice(0, 120),
      destination: body.destination.slice(0, 4000),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
