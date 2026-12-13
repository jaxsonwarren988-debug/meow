import { NextResponse } from "next/server";
import { db } from "@/db";
import { launchEvents } from "@/db/schema";
import { getVisitorId } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body.appName !== "string" || typeof body.resource !== "string") {
      return NextResponse.json({ ok: false, error: "Invalid launch" }, { status: 400 });
    }
    const visitorId = await getVisitorId();
    await db.insert(launchEvents).values({
      visitorId,
      appName: body.appName.slice(0, 160),
      resource: body.resource.slice(0, 4000),
      engine: typeof body.engine === "string" ? body.engine.slice(0, 24) : null,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("launch logging failed", error);
    return NextResponse.json({ ok: true });
  }
}
