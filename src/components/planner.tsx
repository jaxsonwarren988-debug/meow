"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadVfs, saveVfs, writeFileNode } from "@/lib/virtual-fs";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface Task { id: string; title: string; done: boolean; due: string }
const KEY = "omen_tasks_v1";

const loadTasks = (): Task[] => {
  for (const storageKey of [KEY, `${KEY}_backup`]) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Task[];
      if (Array.isArray(parsed) && parsed.every((task) => task && typeof task.id === "string" && typeof task.title === "string" && typeof task.done === "boolean" && typeof task.due === "string")) return parsed;
    } catch { /* recover from the backup copy if the primary is damaged */ }
  }
  return [];
};

export function Planner() {
  const { notify } = useGalaxy();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState("");
  const [due, setDue] = useState("");
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [noteText, setNoteText] = useState("");
  const [noteDirty, setNoteDirty] = useState(false);
  const [noteSaveError, setNoteSaveError] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setTasks(loadTasks());
      const node = loadVfs();
      const notes = node.children?.root?.children?.["notes.txt"];
      setNoteText(notes?.content || "");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const persistTasks = useCallback((next: Task[]) => {
    setTasks(next);
    try {
      const serialized = JSON.stringify(next);
      localStorage.setItem(KEY, serialized);
      localStorage.setItem(`${KEY}_backup`, serialized);
    } catch { notify("Couldn’t save tasks: browser storage may be full."); }
  }, [notify]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    persistTasks([{ id: crypto.randomUUID(), title, done: false, due }, ...tasks]);
    setDraft(""); setDue("");
    notify("Task saved on this device.");
  };

  const saveNote = useCallback((announce = true) => {
    const res = writeFileNode(loadVfs(), "/root/notes.txt", noteText, false);
    if (res.ok) {
      saveVfs(res.root);
      setNoteDirty(false);
      setNoteSaveError(false);
      if (announce) notify("Note saved to /root/notes.txt");
    } else {
      setNoteSaveError(true);
      if (announce) notify(res.error);
    }
  }, [noteText, notify]);

  useEffect(() => {
    if (!noteDirty) return;
    const timer = window.setTimeout(() => saveNote(false), 350);
    return () => window.clearTimeout(timer);
  }, [noteDirty, noteText, saveNote]);

  const days = useMemo(() => {
    const first = new Date(month.y, month.m, 1);
    const start = first.getDay();
    const count = new Date(month.y, month.m + 1, 0).getDate();
    return Array.from({ length: start + count }, (_, i) => i < start ? null : i - start + 1);
  }, [month]);

  return (
    <>
      <SiteHeader />
      <main className="page page-wide">
        <header className="compact-page-head">
          <div>
            <h1>Calendar &amp; Tasks</h1>
            <p className="page-subtitle">Plan your day and jot quick notes. Tasks save on this device; notes auto-save to the sandboxed virtual filesystem as you type.</p>
          </div>
          <button type="button" className="btn primary" onClick={() => saveNote()} disabled={!noteDirty}>
            <Icon name="save" size={14} /> Save note
          </button>
        </header>

        <div className="tools-two-col">
          <section className="surface studio-panel">
            <div className="studio-panel-head" style={{ justifyContent: "space-between" }}>
              <h2>Tasks</h2>
              <span className="chip">{tasks.filter((t) => !t.done).length} open</span>
            </div>
            <form onSubmit={add} style={{ display: "flex", gap: 8, margin: "12px 0" }}>
              <input className="text-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task…" aria-label="Task title" />
              <input type="date" className="text-input" style={{ maxWidth: 145 }} value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
              <button type="submit" className="btn primary">Add</button>
            </form>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
              {tasks.map((task) => (
                <li key={task.id} className="rename-row" style={{ alignItems: "center" }}>
                  <input type="checkbox" checked={task.done} aria-label={`Complete ${task.title}`} onChange={() => persistTasks(tasks.map((t) => t.id === task.id ? { ...t, done: !t.done } : t))} />
                  <span style={{ flex: 1, textDecoration: task.done ? "line-through" : "none", opacity: task.done ? 0.55 : 1, fontSize: 12.5 }}>{task.title}</span>
                  {task.due && <span className="chip">{task.due}</span>}
                  <button type="button" className="icon-btn" style={{ width: 27, height: 27 }} aria-label={`Delete ${task.title}`} onClick={() => persistTasks(tasks.filter((t) => t.id !== task.id))}>
                    <Icon name="trash" size={12} />
                  </button>
                </li>
              ))}
              {!tasks.length && <li className="page-subtitle" style={{ fontSize: 12 }}>No tasks yet — add one above.</li>}
            </ul>
          </section>

          <section className="surface studio-panel">
            <div className="studio-panel-head" style={{ justifyContent: "space-between" }}>
              <h2>{new Date(month.y, month.m, 1).toLocaleString([], { month: "long", year: "numeric" })}</h2>
              <div style={{ display: "flex", gap: 5 }}>
                <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setMonth({ y: month.m === 0 ? month.y - 1 : month.y, m: month.m === 0 ? 11 : month.m - 1 })} aria-label="Previous month"><Icon name="left" size={13} /></button>
                <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setMonth({ y: month.m === 11 ? month.y + 1 : month.y, m: month.m === 11 ? 0 : month.m + 1 })} aria-label="Next month"><Icon name="right" size={13} /></button>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginTop: 12 }}>
              {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <span key={d} style={{ textAlign: "center", fontSize: 10, color: "var(--subtle)" }}>{d}</span>)}
              {days.map((day, i) => {
                const today = new Date();
                const isToday = day === today.getDate() && month.m === today.getMonth() && month.y === today.getFullYear();
                return (
                  <div key={i} style={{ height: 32, borderRadius: 8, display: "grid", placeItems: "center", fontSize: 11.5, background: isToday ? "var(--accent)" : "rgba(255,255,255,0.03)", color: isToday ? "#062411" : "var(--text)", opacity: day ? 1 : 0.3 }}>
                    {day ?? ""}
                  </div>
                );
              })}
            </div>
            <label className="modal-field" style={{ marginTop: 18 }}>
              <span>Quick notes (/root/notes.txt) · {noteSaveError ? "Save failed — check browser storage" : noteDirty ? "Saving…" : "Saved on this device"}</span>
              <textarea className="code-output" style={{ minHeight: 120, fontSize: 12.5, width: "100%" }} value={noteText} onChange={(e) => { setNoteText(e.target.value); setNoteDirty(true); }} onBlur={() => { if (noteDirty) saveNote(false); }} aria-label="Quick note" />
            </label>
          </section>
        </div>
      </main>
    </>
  );
}
