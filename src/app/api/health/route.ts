import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db, hasDatabase } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasDatabase) {
    // No Postgres configured — the app is healthy in local-only mode.
    return NextResponse.json({ status: "ok", database: "not-configured", mode: "local", app: "Omen", version: "12.0" });
  }
  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({ status: "ok", database: "connected", app: "Omen", version: "12.0" });
  } catch {
    return NextResponse.json({ status: "degraded", database: "disconnected", mode: "local" }, { status: 503 });
  }
}
