"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_CHANNELS, DEFAULT_LUX_PROFILE } from "@/lib/lumen";
import { useGalaxy } from "./galaxy-provider";
import { LuxAvatar, LuxName } from "./lux-avatar";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface ChatMessage {
  id: string;
  channel: string;
  author: string;
  avatar: string;
  tag: string | null;
  nameColor: string | null;
  ringEffect: string | null;
  accessory: string | null;
  replyTo: string | null;
  body: string;
  reactions: Record<string, number>;
  createdAt: string;
}

const REACTIONS = ["👍", "🔥", "✨", "❤️", "😂", "🎮"];

export function LumenChat() {
  const { state, update, notify } = useGalaxy();
  const profile = state.luxProfile || DEFAULT_LUX_PROFILE;
  const [channel, setChannel] = useState("general");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (ch: string, scroll = false) => {
    try {
      const res = await fetch(`/api/chat?channel=${encodeURIComponent(ch)}`, { cache: "no-store" });
      const d = await res.json();
      if (res.ok && Array.isArray(d.messages)) {
        setMessages(d.messages);
        setError("");
        if (scroll) requestAnimationFrame(() => { if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight; });
      } else if (d.error) setError(d.error);
    } catch {
      setError("Could not reach chat server.");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void load(channel, true); }, 0);
    const id = setInterval(() => { void load(channel, false); }, 5000);
    return () => { clearTimeout(t); clearInterval(id); };
  }, [channel, load]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      const vid = localStorage.getItem("galaxy_visitor_id") || "";
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(vid ? { "x-galaxy-visitor": vid } : {}) },
        body: JSON.stringify({
          channel,
          author: profile.username,
          avatar: profile.avatar,
          tag: profile.equipped.tag || null,
          nameColor: profile.equipped.color || null,
          ringEffect: profile.equipped.effect || null,
          accessory: profile.equipped.accessory || null,
          replyTo,
          body,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to send");
      setText("");
      setReplyTo(null);
      setMessages((prev) => [...prev, d.message as ChatMessage]);
      // Reward +5 Lux for participating
      update((s) => ({ ...s, luxProfile: { ...(s.luxProfile || DEFAULT_LUX_PROFILE), balance: (s.luxProfile?.balance ?? 200) + 5 } }));
      requestAnimationFrame(() => { if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight; });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
      notify(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const react = async (id: string, emoji: string) => {
    try {
      const res = await fetch("/api/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, emoji }),
      });
      const d = await res.json();
      if (res.ok && d.message) {
        setMessages((prev) => prev.map((m) => (m.id === id ? (d.message as ChatMessage) : m)));
      }
    } catch {}
  };

  const activeCh = CHAT_CHANNELS.find((c) => c.id === channel) || CHAT_CHANNELS[0];

  return (
    <>
      <SiteHeader />
      <main className="page page-wide files-page">
        <div className="surface chat-shell">
          <aside className="chat-sidebar" aria-label="Chat channels">
            <div className="chat-sidebar-head">
              <Icon name="message" size={17} />
              <strong>Lumen Chat</strong>
            </div>
            <nav className="chat-channels">
              {CHAT_CHANNELS.map((c) => (
                <button key={c.id} type="button" className={channel === c.id ? "active" : ""} onClick={() => setChannel(c.id)}>
                  <span>#</span> {c.label}
                </button>
              ))}
            </nav>
            <div className="chat-user-card">
              <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={34} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <LuxName name={profile.username} colorId={profile.equipped.color} tagId={profile.equipped.tag} />
                <small style={{ display: "block", fontSize: 10, color: "var(--subtle)" }}>✦ {profile.balance} Lux</small>
              </div>
              <Link className="icon-btn" style={{ width: 28, height: 28 }} href="/shop" title="Customize in Lux Shop" aria-label="Lux Shop">
                <Icon name="edit" size={12} />
              </Link>
            </div>
          </aside>

          <section className="chat-main">
            <header className="chat-header">
              <div>
                <strong># {activeCh.label}</strong>
                <span>{activeCh.topic}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => void load(channel, true)} title="Refresh" aria-label="Refresh chat">
                <Icon name="reload" size={14} />
              </button>
            </header>

            <div ref={feedRef} className="chat-feed" aria-live="polite">
              {messages.length === 0 ? (
                <div className="empty-state" style={{ margin: "auto" }}>
                  <Icon name="message" size={28} />
                  <h3>Welcome to #{activeCh.label}</h3>
                  <p>Be the first to send a message — you earn <strong>+5 Lux</strong> per message!</p>
                </div>
              ) : (
                messages.map((m) => (
                  <article key={m.id} className="chat-row">
                    <LuxAvatar avatar={m.avatar} effectId={m.ringEffect} accessoryId={m.accessory} size={36} />
                    <div className="chat-row-body">
                      <div className="chat-row-head">
                        <LuxName name={m.author} colorId={m.nameColor} tagId={m.tag} />
                        <time>{new Date(m.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                        <button type="button" className="chat-reply-btn" onClick={() => setReplyTo(`${m.author}: ${m.body.slice(0, 60)}`)}>Reply</button>
                      </div>
                      {m.replyTo && <div className="chat-quote">↩ {m.replyTo}</div>}
                      <p className="chat-text">{m.body}</p>
                      <div className="chat-reactions">
                        {Object.entries(m.reactions || {}).map(([em, count]) => (
                          <button key={em} type="button" className="rx-pill has" onClick={() => void react(m.id, em)}>{em} {count}</button>
                        ))}
                        <span className="rx-picker">
                          {REACTIONS.map((em) => (
                            <button key={em} type="button" className="rx-pill" onClick={() => void react(m.id, em)} aria-label={`React ${em}`}>{em}</button>
                          ))}
                        </span>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>

            {error && <p className="modal-error" style={{ margin: "0 14px 8px" }}>{error}</p>}
            {replyTo && (
              <div className="chat-reply-bar">
                <span>Replying to <strong>{replyTo}</strong></span>
                <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">×</button>
              </div>
            )}
            <form className="chat-composer" onSubmit={send}>
              <input
                className="text-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Message #${activeCh.label} (+5 Lux)`}
                maxLength={600}
                aria-label="Chat message"
              />
              <button type="submit" className="btn primary" disabled={sending || !text.trim()}>
                <Icon name="send" size={14} /> Send
              </button>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
