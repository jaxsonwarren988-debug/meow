import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chatMessages } from "@/db/schema";
import { getVisitorId } from "@/lib/server/session";
import { CHAT_CHANNELS } from "@/lib/lumen";

export const dynamic = "force-dynamic";

const VALID_CHANNELS = new Set(CHAT_CHANNELS.map((c) => c.id));
const ALLOWED_REACTIONS = new Set(["👍", "🔥", "✨", "❤️", "😂", "🎮"]);
const lastPostByVisitor = new Map<string, number>();

export async function GET(request: NextRequest) {
  const channel = (request.nextUrl.searchParams.get("channel") || "general").toLowerCase();
  const safeChannel = VALID_CHANNELS.has(channel) ? channel : "general";
  try {
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.channel, safeChannel))
      .orderBy(desc(chatMessages.createdAt))
      .limit(60);
    return NextResponse.json({ channel: safeChannel, messages: rows.reverse() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("chat GET failed", error);
    return NextResponse.json({ channel: safeChannel, messages: [], error: "Chat database unavailable" }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const visitorId = await getVisitorId(request);
    const now = Date.now();
    const prev = lastPostByVisitor.get(visitorId) || 0;
    if (now - prev < 1200) {
      return NextResponse.json({ error: "Slow down a second before sending another message." }, { status: 429 });
    }
    const payload = (await request.json()) as {
      channel?: string;
      author?: string;
      avatar?: string;
      tag?: string;
      nameColor?: string;
      ringEffect?: string;
      accessory?: string;
      replyTo?: string;
      body?: string;
    };
    const channel = typeof payload.channel === "string" && VALID_CHANNELS.has(payload.channel) ? payload.channel : "general";
    const text = typeof payload.body === "string" ? payload.body.trim().slice(0, 600) : "";
    if (!text) return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });

    const author = (typeof payload.author === "string" ? payload.author.trim() : "Explorer").slice(0, 32) || "Explorer";
    const avatar = (typeof payload.avatar === "string" ? payload.avatar.trim() : "✦").slice(0, 8) || "✦";
    const tag = typeof payload.tag === "string" ? payload.tag.slice(0, 32) : null;
    const nameColor = typeof payload.nameColor === "string" ? payload.nameColor.slice(0, 80) : null;
    const ringEffect = typeof payload.ringEffect === "string" ? payload.ringEffect.slice(0, 32) : null;
    const accessory = typeof payload.accessory === "string" ? payload.accessory.slice(0, 32) : null;
    const replyTo = typeof payload.replyTo === "string" ? payload.replyTo.slice(0, 140) : null;

    lastPostByVisitor.set(visitorId, now);
    if (lastPostByVisitor.size > 500) lastPostByVisitor.clear();

    const [created] = await db
      .insert(chatMessages)
      .values({ channel, visitorId, author, avatar, tag, nameColor, ringEffect, accessory, replyTo, body: text, reactions: {} })
      .returning();
    return NextResponse.json({ ok: true, message: created });
  } catch (error) {
    console.error("chat POST failed", error);
    return NextResponse.json({ error: "Could not send message." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { id, emoji } = (await request.json()) as { id?: string; emoji?: string };
    if (!id || typeof id !== "string" || !emoji || !ALLOWED_REACTIONS.has(emoji)) {
      return NextResponse.json({ error: "Invalid reaction." }, { status: 400 });
    }
    const [row] = await db.select().from(chatMessages).where(eq(chatMessages.id, id)).limit(1);
    if (!row) return NextResponse.json({ error: "Message not found." }, { status: 404 });
    const reactions = { ...(row.reactions || {}) };
    reactions[emoji] = Math.min(999, (reactions[emoji] || 0) + 1);
    const [updated] = await db.update(chatMessages).set({ reactions }).where(eq(chatMessages.id, id)).returning();
    return NextResponse.json({ ok: true, message: updated });
  } catch {
    return NextResponse.json({ error: "Could not react." }, { status: 500 });
  }
}
