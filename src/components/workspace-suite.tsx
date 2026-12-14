"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type SetStateAction } from "react";
import Link from "next/link";
import { evaluateExpression } from "@/lib/safe-math";
import { convertUnit, UNIT_DEFINITIONS, type Unit } from "@/lib/unit-converter";
import { isValidWorkspaceData } from "@/lib/workspace-storage";
import { renderSafeMarkdown } from "@/lib/markdown-safe";
import { Icon, type IconName } from "./icons";
import { SiteHeader } from "./site-header";

type AppId = "notes" | "tasks" | "clock" | "calculator" | "json" | "markdown";
type SuiteAppId = AppId | "diff";
type SaveState = "loading" | "saved" | "saving" | "error";

interface Note { id: string; title: string; body: string; tags: string[]; updatedAt: number }
interface Task { id: string; title: string; priority: "low" | "normal" | "high"; due: string; done: boolean; createdAt: number }
interface SuiteState { version: 1; savedAt: number; data: unknown }

const STORAGE_PREFIX = "omen_workspace_v1_";
const NAV: Array<{ id: SuiteAppId; title: string; href: string; icon: string; summary: string }> = [
  { id: "notes", title: "Notes", href: "/notes", icon: "note", summary: "Capture and organize thoughts" },
  { id: "tasks", title: "Tasks", href: "/tasks", icon: "check", summary: "Priorities and due dates" },
  { id: "clock", title: "Clock & Focus", href: "/clock", icon: "clock", summary: "Timer, stopwatch, focus" },
  { id: "calculator", title: "Calculator", href: "/calculator", icon: "calculator", summary: "Arithmetic and conversions" },
  { id: "json", title: "JSON Studio", href: "/json", icon: "code", summary: "Format and validate JSON" },
  { id: "markdown", title: "Markdown", href: "/markdown", icon: "edit", summary: "Write with a safe preview" },
  { id: "diff", title: "Text Diff", href: "/diff", icon: "code", summary: "Compare local text in a worker" },
];

function useLocalDocument<T>(key: string, initial: T) {
  const [value, updateValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SaveState>("loading");
  const revision = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
        let found: SuiteState | null = null;
        try {
          const primary = localStorage.getItem(STORAGE_PREFIX + key);
          const backup = localStorage.getItem(STORAGE_PREFIX + key + "_backup");
          for (const candidate of [primary, backup]) {
            if (!candidate) continue;
            try {
              const parsed = JSON.parse(candidate) as SuiteState;
              if (parsed?.version === 1 && typeof parsed.savedAt === "number" && isValidWorkspaceData(key, parsed.data) && (!found || parsed.savedAt > found.savedAt)) found = parsed;
            } catch { /* try the recovery copy */ }
          }
        if (found) {
          revision.current = found.savedAt;
          if (!cancelled) updateValue(found.data as T);
        }
        if (!cancelled) {
          setReady(true);
          setStatus("saved");
        }
      } catch {
        if (!cancelled) {
          setReady(true);
          setStatus("error");
        }
      }
    }, 0);

    const receive = (raw: string | null) => {
      if (!raw) return;
      try {
        const next = JSON.parse(raw) as SuiteState;
        if (next.version === 1 && next.savedAt > revision.current && isValidWorkspaceData(key, next.data)) {
          revision.current = next.savedAt;
          updateValue(next.data as T);
          setStatus("saved");
        }
      } catch { /* ignore an invalid cross-tab payload */ }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_PREFIX + key) receive(event.newValue);
    };
    window.addEventListener("storage", onStorage);
    if ("BroadcastChannel" in window) {
      channel.current = new BroadcastChannel(`omen-workspace-${key}`);
      channel.current.onmessage = (event: MessageEvent<string>) => receive(event.data);
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
      channel.current?.close();
      channel.current = null;
    };
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const savedAt = Math.max(Date.now(), revision.current + 1);
      const envelope: SuiteState = { version: 1, savedAt, data: value };
      try {
        const serialized = JSON.stringify(envelope);
        localStorage.setItem(STORAGE_PREFIX + key, serialized);
        localStorage.setItem(STORAGE_PREFIX + key + "_backup", serialized);
        revision.current = savedAt;
        channel.current?.postMessage(serialized);
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [key, ready, value]);

  const setValue = useCallback((next: SetStateAction<T>) => {
    setStatus("saving");
    updateValue(next);
  }, []);

  const retry = useCallback(() => {
    if (!ready) return;
    setStatus("saving");
    const savedAt = Math.max(Date.now(), revision.current + 1);
    const serialized = JSON.stringify({ version: 1, savedAt, data: value } satisfies SuiteState);
    try {
      localStorage.setItem(STORAGE_PREFIX + key, serialized);
      localStorage.setItem(STORAGE_PREFIX + key + "_backup", serialized);
      revision.current = savedAt;
      channel.current?.postMessage(serialized);
      setStatus("saved");
    } catch { setStatus("error"); }
  }, [key, ready, value]);

  return { value, setValue, status, retry };
}

function SavePill({ status, onRetry }: { status: SaveState; onRetry: () => void }) {
  const label = status === "loading" ? "Loading local data" : status === "saving" ? "Saving…" : status === "saved" ? "Saved on this device" : "Couldn’t save";
  return <span className={`ws-save-state ${status}`} aria-live="polite"><span aria-hidden="true">{status === "saved" ? "●" : status === "error" ? "!" : "◌"}</span> {label}{status === "error" && <button className="ws-inline-retry" onClick={onRetry}>Retry</button>}</span>;
}

function Shell({ active, title, subtitle, children, status, retry }: { active: SuiteAppId; title: string; subtitle: string; children: ReactNode; status?: SaveState; retry?: () => void }) {
  return <>
    <SiteHeader />
    <main className="page page-wide ws-page">
      <header className="ws-heading">
        <div><p className="eyebrow"><span className="ws-mark">O</span> Omen Workspace</p><h1 className="page-heading">{title}</h1><p className="page-subtitle">{subtitle}</p></div>
        {status && retry && <SavePill status={status} onRetry={retry} />}
      </header>
      <nav className="ws-nav" aria-label="Workspace apps">{NAV.map((app) => <Link key={app.id} href={app.href} aria-current={active === app.id ? "page" : undefined} className={`ws-nav-link ${active === app.id ? "active" : ""}`}><span className="ws-nav-icon"><Icon name={app.icon as IconName} size={16} /></span><span>{app.title}</span></Link>)}</nav>
      <section className="ws-content" aria-busy={status === "loading"}>{status === "loading" && <div className="ws-loading-overlay" role="status">Loading saved workspace data…</div>}{children}</section>
      <footer className="ws-privacy-note">Your workspace data is stored in this browser. It is not uploaded; use your browser’s export tools or the Settings backup for important data.</footer>
    </main>
  </>;
}

const uid = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function NotesApp() {
  const initial: Note[] = [{ id: "welcome", title: "Welcome to Notes", body: "Your notes are saved locally on this device.\n\nAdd a tag after a comma, then press Enter.", tags: ["welcome"], updatedAt: 0 }];
  const store = useLocalDocument<Note[]>("notes", initial);
  const [selected, setSelected] = useState("welcome");
  const [query, setQuery] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const notes = store.value;
  const current = notes.find((note) => note.id === selected) ?? notes[0];
  const filtered = useMemo(() => notes.filter((note) => `${note.title} ${note.body} ${note.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updatedAt - a.updatedAt), [notes, query]);
  const patch = (updates: Partial<Note>) => current && store.setValue((prev) => prev.map((note) => note.id === current.id ? { ...note, ...updates, updatedAt: Date.now() } : note));
  const add = () => { const note: Note = { id: uid(), title: "Untitled note", body: "", tags: [], updatedAt: Date.now() }; store.setValue((prev) => [note, ...prev]); setSelected(note.id); };
  const remove = () => { if (!current || !window.confirm(`Delete “${current.title}”?`)) return; const next = notes.filter((note) => note.id !== current.id); store.setValue(next); setSelected(next[0]?.id ?? ""); };
  const addTag = () => { const tag = tagDraft.trim().replace(/^#/, "").slice(0, 30); if (!tag || !current || current.tags.includes(tag)) return; patch({ tags: [...current.tags, tag] }); setTagDraft(""); };
  return <Shell active="notes" title="Notes" subtitle="A quick, private space for ideas, lists, and drafts." status={store.status} retry={store.retry}>
    <div className="ws-notes-layout">
      <aside className="ws-card ws-note-list"><div className="ws-card-head"><strong>Your notes</strong><button className="ws-square-btn" onClick={add} aria-label="Create note" title="Create note"><Icon name="plus" size={16}/></button></div><input className="text-input ws-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes and tags" aria-label="Search notes"/><div className="ws-note-items">{filtered.map((note) => <button key={note.id} onClick={() => setSelected(note.id)} className={`ws-note-item ${current?.id === note.id ? "selected" : ""}`}><strong>{note.title || "Untitled note"}</strong><small>{note.body.replace(/\s+/g, " ").slice(0, 72) || "No content yet"}</small><span>{note.tags.map((tag) => `#${tag}`).join(" · ")}</span></button>)}{!filtered.length && <p className="ws-muted">No matching notes.</p>}</div></aside>
      <article className="ws-card ws-note-editor">{current ? <><div className="ws-editor-toolbar"><span>Edited {new Date(current.updatedAt).toLocaleString()}</span><button className="ws-text-danger" onClick={remove}>Delete note</button></div><input className="ws-title-input" value={current.title} onChange={(e) => patch({ title: e.target.value })} aria-label="Note title" placeholder="Note title"/><textarea className="ws-writing-area" value={current.body} onChange={(e) => patch({ body: e.target.value })} placeholder="Start writing…" aria-label="Note body"/><div className="ws-tags-row"><div className="ws-tags">{current.tags.map((tag) => <button className="ws-tag" key={tag} title={`Remove ${tag}`} onClick={() => patch({ tags: current.tags.filter((t) => t !== tag) })}>#{tag} ×</button>)}</div><form onSubmit={(e) => { e.preventDefault(); addTag(); }}><input className="text-input ws-input" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} placeholder="Add tag…" aria-label="Add tag"/></form></div></> : <div className="ws-empty"><Icon name="note" size={28}/><h2>No notes yet</h2><button className="btn primary" onClick={add}>Create a note</button></div>}</article>
    </div>
  </Shell>;
}

function TasksApp() {
  const store = useLocalDocument<Task[]>("tasks", []);
  const [draft, setDraft] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const tasks = store.value;
  const visible = tasks.filter((task) => filter === "all" || (filter === "done" ? task.done : !task.done)).sort((a, b) => Number(a.done) - Number(b.done) || ({ high: 0, normal: 1, low: 2 }[a.priority] - { high: 0, normal: 1, low: 2 }[b.priority]) || b.createdAt - a.createdAt);
  const add = (event: React.FormEvent) => { event.preventDefault(); const title = draft.trim(); if (!title) return; store.setValue((prev) => [{ id: uid(), title, priority, due: "", done: false, createdAt: Date.now() }, ...prev]); setDraft(""); };
  return <Shell active="tasks" title="Tasks" subtitle="Keep the next important thing visible. Changes save automatically on this device." status={store.status} retry={store.retry}>
    <section className="ws-card ws-task-board"><form className="ws-task-add" onSubmit={add}><input autoFocus className="text-input ws-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What needs doing?" aria-label="New task"/><select className="text-input ws-select" value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])} aria-label="New task priority"><option value="low">Low priority</option><option value="normal">Normal</option><option value="high">High priority</option></select><button className="btn primary" type="submit" disabled={!draft.trim()}><Icon name="plus" size={15}/> Add task</button></form><div className="ws-task-toolbar"><div className="filter-row">{(["all", "open", "done"] as const).map((v) => <button key={v} className={`pill ${filter === v ? "active" : ""}`} onClick={() => setFilter(v)}>{v === "all" ? "All" : v === "open" ? "To do" : "Completed"}</button>)}</div><span className="ws-muted">{tasks.filter((t) => !t.done).length} remaining</span></div><div className="ws-task-list">{visible.map((task) => <div key={task.id} className={`ws-task-row ${task.done ? "done" : ""}`}><button className={`ws-check ${task.done ? "checked" : ""}`} aria-label={task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`} onClick={() => store.setValue((prev) => prev.map((t) => t.id === task.id ? { ...t, done: !t.done } : t))}>{task.done ? "✓" : ""}</button><div className="ws-task-copy"><strong>{task.title}</strong><span className={`ws-priority ${task.priority}`}>{task.priority} priority</span></div><label className="ws-due-label">Due <input type="date" value={task.due} onChange={(e) => store.setValue((prev) => prev.map((t) => t.id === task.id ? { ...t, due: e.target.value } : t))} aria-label={`Due date for ${task.title}`}/></label><button className="ws-square-btn" aria-label={`Delete ${task.title}`} onClick={() => { if (window.confirm(`Delete task “${task.title}”?`)) store.setValue((prev) => prev.filter((t) => t.id !== task.id)); }}><Icon name="trash" size={15}/></button></div>)}{visible.length === 0 && <div className="ws-empty"><Icon name="check" size={28}/><h2>{filter === "done" ? "Nothing completed yet" : filter === "open" ? "You’re all caught up" : "Your task list is clear"}</h2><p>Add a task above to get started.</p></div>}</div></section>
  </Shell>;
}

function ClockApp() {
  const [now, setNow] = useState(0);
  const [mode, setMode] = useState<"focus" | "short" | "long">("focus");
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const interval = useRef<number | null>(null);
  const focusEndsAt = useRef<number | null>(null);
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);
  useEffect(() => {
    if (!running && !stopwatchRunning) return;
    interval.current = window.setInterval(() => {
      if (running && focusEndsAt.current) {
        const remaining = Math.max(0, Math.ceil((focusEndsAt.current - Date.now()) / 1000));
        setSeconds(remaining);
        if (remaining === 0) {
          focusEndsAt.current = null;
          setRunning(false);
          if (mode === "focus") setSessions((n) => n + 1);
        }
      }
      if (stopwatchRunning) setElapsed((v) => v + 1);
    }, 1000);
    return () => { if (interval.current !== null) window.clearInterval(interval.current); };
  }, [running, stopwatchRunning, mode]);
  const selectedDuration = mode === "focus" ? 25 * 60 : mode === "short" ? 5 * 60 : 15 * 60;
  const toggleFocus = () => {
    if (running) { focusEndsAt.current = null; setRunning(false); return; }
    const duration = seconds === 0 ? selectedDuration : seconds;
    setSeconds(duration);
    focusEndsAt.current = Date.now() + duration * 1000;
    setRunning(true);
  };
  const resetFocus = () => { focusEndsAt.current = null; setRunning(false); setSeconds(selectedDuration); };
  const selectMode = (value: typeof mode) => { focusEndsAt.current = null; setMode(value); setRunning(false); setSeconds(value === "focus" ? 25 * 60 : value === "short" ? 5 * 60 : 15 * 60); };
  const fmt = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const wallTime = now ? new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—";
  return <Shell active="clock" title="Clock & Focus" subtitle="A simple clock, focus timer, and stopwatch. Timers run only while this page is open.">
    <div className="ws-clock-grid"><section className="ws-card ws-clock-card"><div className="ws-card-head"><div><span className="ws-kicker">LOCAL TIME</span><h2>{wallTime}</h2></div><span className="ws-clock-orbit"><Icon name="clock" size={20}/></span></div><p>{now ? new Date(now).toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" }) : "Loading local time…"}</p><small>Uses this device’s current timezone.</small></section><section className="ws-card ws-focus-card"><span className="ws-kicker">FOCUS TIMER · {sessions} FOCUS SESSIONS</span><div className="ws-mode-tabs">{(["focus", "short", "long"] as const).map((v) => <button key={v} className={mode === v ? "active" : ""} onClick={() => selectMode(v)}>{v === "focus" ? "Focus 25" : v === "short" ? "Short break" : "Long break"}</button>)}</div><div className="ws-timer-readout" aria-live="polite">{fmt(seconds)}</div><div className="ws-button-row"><button className="btn primary" onClick={toggleFocus}>{running ? "Pause" : seconds === 0 ? "Start again" : "Start focus"}</button><button className="btn" onClick={resetFocus}>Reset</button></div></section><section className="ws-card ws-stopwatch"><span className="ws-kicker">STOPWATCH</span><div className="ws-stopwatch-display">{String(Math.floor(elapsed / 60)).padStart(2,"0")}:{String(elapsed % 60).padStart(2,"0")}</div><div className="ws-button-row"><button className="btn" onClick={() => setStopwatchRunning((v) => !v)}>{stopwatchRunning ? "Pause" : "Start"}</button><button className="btn" onClick={() => { setStopwatchRunning(false); setElapsed(0); }}>Reset</button></div></section></div>
  </Shell>;
}

function CalculatorApp() {
  const [expression, setExpression] = useState("");
  const [answer, setAnswer] = useState("");
  const [conversion, setConversion] = useState("1");
  const [from, setFrom] = useState<Unit>("km");
  const [to, setTo] = useState<Unit>("mi");
  const result = evaluateExpression(expression);
  const units = Object.keys(UNIT_DEFINITIONS) as Unit[];
  const conversionResult = useMemo(() => {
    if (!conversion.trim()) return { value: Number.NaN, error: "Enter a numeric value." };
    try { return { value: convertUnit(Number(conversion), from, to), error: "" }; }
    catch (error) { return { value: Number.NaN, error: error instanceof Error ? error.message : "Could not convert this value." }; }
  }, [conversion, from, to]);
  const unitKeys = units.filter((key) => UNIT_DEFINITIONS[key].group === UNIT_DEFINITIONS[from].group);
  const calculate = () => { const r = evaluateExpression(expression); setAnswer(r.ok ? String(Number(r.value.toPrecision(12))) : r.error); };
  return <Shell active="calculator" title="Calculator" subtitle="Arithmetic uses a constrained parser; unit conversions run locally in your browser.">
    <div className="ws-calculator-grid"><section className="ws-card ws-calc-card"><span className="ws-kicker">SAFE CALCULATOR</span><label className="ws-field-label" htmlFor="ws-expression">Expression</label><input id="ws-expression" className="ws-calc-display" inputMode="decimal" value={expression} onChange={(e) => setExpression(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") calculate(); }} placeholder="(18 + 6) × 4"/><div className="ws-calculation-preview" aria-live="polite">{expression ? result.ok ? `Preview: ${Number(result.value.toPrecision(12))}` : result.error : "Numbers, parentheses, + − × ÷ % ^"}</div><div className="ws-calc-buttons">{["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","^","+","(",")","%","⌫"].map((key) => <button key={key} onClick={() => key === "⌫" ? setExpression((v) => v.slice(0,-1)) : setExpression((v) => v + key)}>{key}</button>)}</div><div className="ws-button-row"><button className="btn" onClick={() => { setExpression(""); setAnswer(""); }}>Clear</button><button className="btn primary" onClick={calculate}>Calculate</button></div>{answer && <p className="ws-answer" role="status">{answer}</p>}</section><section className="ws-card ws-convert-card"><span className="ws-kicker">UNIT CONVERTER</span><h2>Convert units</h2><label className="ws-field-label">Value<input className="text-input ws-input" type="number" value={conversion} onChange={(e) => setConversion(e.target.value)} /></label><div className="ws-convert-controls"><label className="ws-field-label">From<select className="text-input ws-select" value={from} onChange={(e) => { const next = e.target.value as Unit; setFrom(next); if (UNIT_DEFINITIONS[to].group !== UNIT_DEFINITIONS[next].group) setTo(units.find((k) => UNIT_DEFINITIONS[k].group === UNIT_DEFINITIONS[next].group && k !== next) || next); }}>{units.map((unit) => <option key={unit} value={unit}>{UNIT_DEFINITIONS[unit].label} ({unit})</option>)}</select></label><Icon name="right" size={17}/><label className="ws-field-label">To<select className="text-input ws-select" value={to} onChange={(e) => setTo(e.target.value as Unit)}>{unitKeys.map((unit) => <option key={unit} value={unit}>{unit}</option>)}</select></label></div><div className="ws-convert-result" aria-live="polite">{Number.isFinite(conversionResult.value) ? Number(conversionResult.value.toPrecision(10)) : "—"} <span>{to}</span></div>{conversionResult.error && <p className="ws-error" role="alert">{conversionResult.error}</p>}<p className="ws-muted">Temperature conversion uses an affine Celsius/Fahrenheit mapping. Values stay in this browser.</p></section></div>
  </Shell>;
}

function JsonApp() {
  const store = useLocalDocument("json-studio", '{\n  "hello": "Omen",\n  "items": [1, 2, 3]\n}');
  const source = store.value;
  const parsed = useMemo(() => { try { return { ok: true as const, value: JSON.parse(source) }; } catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : "Invalid JSON" }; } }, [source]);
  const format = () => { if (parsed.ok) store.setValue(JSON.stringify(parsed.value, null, 2)); };
  const minify = () => { if (parsed.ok) store.setValue(JSON.stringify(parsed.value)); };
  const copy = async () => { try { await navigator.clipboard.writeText(source); } catch { /* clipboard permission may be denied */ } };
  return <Shell active="json" title="JSON Studio" subtitle="Format, minify, and validate JSON locally. Invalid input is shown with a clear parse error." status={store.status} retry={store.retry}>
    <section className="ws-card ws-json-card"><div className="ws-json-toolbar"><span className={`ws-json-validity ${parsed.ok ? "valid" : "invalid"}`}><span>{parsed.ok ? "✓" : "!"}</span>{parsed.ok ? "Valid JSON" : "Invalid JSON"}</span><div className="ws-button-row"><button className="btn" onClick={format} disabled={!parsed.ok}>Format</button><button className="btn" onClick={minify} disabled={!parsed.ok}>Minify</button><button className="btn" onClick={() => void copy()}>Copy</button></div></div><textarea className="ws-code-area" value={source} onChange={(e) => store.setValue(e.target.value)} spellCheck={false} aria-label="JSON input"/><div className={`ws-json-message ${parsed.ok ? "valid" : "invalid"}`} aria-live="polite">{parsed.ok ? `Parsed successfully · ${Array.isArray(parsed.value) ? parsed.value.length + " array items" : parsed.value && typeof parsed.value === "object" ? Object.keys(parsed.value).length + " top-level keys" : typeof parsed.value}` : parsed.error}</div></section>
  </Shell>;
}

function MarkdownApp() {
  const store = useLocalDocument("markdown", "# A private draft\n\nWrite **Markdown** here. The preview is sanitized by rendering only escaped text and a small safe formatting subset.\n\n- Lists work\n- Code: `const ready = true`\n\n[External links](https://example.org) open separately.");
  const html = useMemo(() => renderSafeMarkdown(store.value), [store.value]);
  return <Shell active="markdown" title="Markdown Editor" subtitle="Write and preview Markdown. Raw HTML is escaped; preview links only allow HTTP and HTTPS." status={store.status} retry={store.retry}>
    <div className="ws-markdown-grid"><section className="ws-card ws-markdown-editor"><div className="ws-card-head"><strong>Editor</strong><span>Markdown</span></div><textarea className="ws-code-area" value={store.value} onChange={(e) => store.setValue(e.target.value)} spellCheck={false} aria-label="Markdown source"/></section><section className="ws-card ws-markdown-preview"><div className="ws-card-head"><strong>Preview</strong><span>HTML is not executed</span></div><article className="ws-preview-content" dangerouslySetInnerHTML={{ __html: html }}/></section></div>
  </Shell>;
}

interface DiffResponse { ok: boolean; mode: "rust-wasm" | "javascript-fallback"; output?: string; added?: number; removed?: number; error?: string; fallbackReason?: string; requestId?: number }
function DiffApp() {
  const [left, setLeft] = useState("Omen\nA browser desktop\nLocal-first data");
  const [right, setRight] = useState("Omen\nA polished browser desktop\nLocal-first data\nRust-powered diff when built");
  const [result, setResult] = useState<DiffResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState("");
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  useEffect(() => () => workerRef.current?.terminate(), []);
  const compare = () => {
    const requestId = ++requestIdRef.current;
    setBusy(true);
    setResult(null);
    try {
      let worker = workerRef.current;
      if (!worker) {
        const newWorker = new Worker(new URL("./text-diff.worker.js", import.meta.url), { type: "module" });
        worker = newWorker;
        workerRef.current = newWorker;
        newWorker.onmessage = (event: MessageEvent<DiffResponse>) => {
          if (event.data.requestId !== requestIdRef.current) return;
          setResult(event.data);
          setBusy(false);
        };
        newWorker.onerror = () => {
          setResult({ ok: false, mode: "javascript-fallback", error: "The comparison worker stopped unexpectedly. Retry or reduce the input size." });
          setBusy(false);
          newWorker.terminate();
          workerRef.current = null;
        };
      }
      worker.postMessage({ requestId, left, right });
    } catch {
      setResult({ ok: false, mode: "javascript-fallback", error: "Workers are unavailable in this browser context." });
      setBusy(false);
    }
  };
  const loadFiles = async (files: FileList | null) => {
    if (!files || files.length < 2) { setPicked("Select two text files to compare."); return; }
    const [a, b] = Array.from(files).slice(0, 2);
    if (a.size + b.size > 500_000) { setPicked("Together the selected files must be smaller than 500 KB."); return; }
    try { setLeft(await a.text()); setRight(await b.text()); setPicked(`Loaded locally: ${a.name} and ${b.name}`); }
    catch { setPicked("Could not read those files. Choose plain-text files and try again."); }
  };
  const copy = async () => { if (!result?.output) return; try { await navigator.clipboard.writeText(result.output); } catch { setPicked("Clipboard access was denied by the browser."); } };
  const exportDiff = () => { if (!result?.output) return; const url = URL.createObjectURL(new Blob([result.output], { type: "text/plain;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = "omen-diff.txt"; a.click(); URL.revokeObjectURL(url); };
  return <Shell active="diff" title="Text Diff Lab" subtitle="Compare local text in a worker. Rust/WASM is used when the compiled module is available; the active engine is shown in results.">
    <div className="ws-diff-toolbar"><label className="btn ws-file-pick">Choose two text files<input type="file" multiple accept=".txt,.md,.json,.csv,.log,.diff,text/*,application/json" onChange={(e) => void loadFiles(e.target.files)} aria-label="Choose two text files"/></label><span className="ws-muted">Files are read locally and never uploaded.</span></div>{picked && <p className="ws-muted" role="status">{picked}</p>}
    <div className="ws-diff-editors"><label className="ws-card ws-diff-pane"><span>Original text</span><textarea className="ws-code-area" value={left} onChange={(e) => setLeft(e.target.value)} aria-label="Original text"/></label><label className="ws-card ws-diff-pane"><span>Updated text</span><textarea className="ws-code-area" value={right} onChange={(e) => setRight(e.target.value)} aria-label="Updated text"/></label></div><div className="ws-diff-actions"><button className="btn primary" disabled={busy} onClick={compare}>{busy ? "Comparing…" : "Compare text"}</button>{result?.ok && <><button className="btn" onClick={() => void copy()}>Copy diff</button><button className="btn" onClick={exportDiff}>Export .txt</button></>}</div>
    {result && <section className="ws-card ws-diff-result" aria-live="polite">{result.ok ? <><div className="ws-diff-summary"><strong>{result.added} additions</strong><strong>{result.removed} removals</strong><span className="ws-engine-label">{result.mode === "rust-wasm" ? "Rust / WASM" : "JavaScript fallback · Rust / WASM unavailable"}</span></div>{result.fallbackReason && result.mode === "javascript-fallback" && <p className="ws-muted" role="status">Rust / WASM unavailable: {result.fallbackReason}</p>}<pre className="ws-diff-output">{result.output?.split("\n").map((line, i) => <span key={i} className={line.startsWith("+") && !line.startsWith("+++") ? "addition" : line.startsWith("-") && !line.startsWith("---") ? "removal" : "context"}>{line}{"\n"}</span>)}</pre></> : <p className="ws-error">{result.error}</p>}</section>}
  </Shell>;
}

export function WorkspaceSuite({ app }: { app: AppId | "diff" }) {
  return <div className="ws-root">{app === "notes" ? <NotesApp/> : app === "tasks" ? <TasksApp/> : app === "clock" ? <ClockApp/> : app === "calculator" ? <CalculatorApp/> : app === "json" ? <JsonApp/> : app === "markdown" ? <MarkdownApp/> : <DiffApp/>}<style jsx global>{STYLES}</style></div>;
}

const STYLES = `
.ws-root{--ws-bg:#101722;--ws-surface:rgba(25,35,49,.86);--ws-surface2:#1c2838;--ws-line:rgba(177,198,225,.13);--ws-muted:#9babbe;--ws-text:#edf3fa;--ws-accent:#89c7bd;color:var(--ws-text);min-height:100vh;background:radial-gradient(ellipse at 15% 0%,rgba(61,106,121,.2),transparent 40%),radial-gradient(ellipse at 90% 20%,rgba(69,78,129,.17),transparent 38%),#101722;font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;padding-bottom:25px}
.ws-root .site-header{background:rgba(17,25,36,.86);border-color:var(--ws-line);backdrop-filter:blur(20px)}
.ws-page{max-width:1360px}.ws-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:22px;margin:10px 0 22px}.ws-heading .eyebrow{color:#91a7b8}.ws-mark{width:18px;height:18px;border-radius:7px;background:linear-gradient(145deg,#a4e5d7,#668aa1);color:#11212c;display:grid;place-items:center;font-weight:800;font-size:10px;letter-spacing:0}.ws-heading .page-heading{color:#f0f5fa;letter-spacing:-1.7px}.ws-heading .page-subtitle{color:#a5b5c6}.ws-save-state{font-size:11px;color:var(--ws-muted);display:flex;align-items:center;gap:6px;white-space:nowrap;padding:9px 12px;border:1px solid var(--ws-line);background:#ffffff08;border-radius:999px}.ws-save-state.saved span{color:#92dfbc}.ws-save-state.error{color:#ffaaa5;border-color:#f0787438}.ws-inline-retry{border:0;background:none;text-decoration:underline;color:inherit;padding:0 0 0 4px;font-size:inherit}
.ws-nav{display:flex;gap:7px;overflow:auto;padding:7px 0 16px;margin-bottom:16px;border-bottom:1px solid var(--ws-line);scrollbar-width:thin}.ws-nav-link{display:flex;align-items:center;gap:9px;white-space:nowrap;padding:9px 13px;border:1px solid transparent;border-radius:12px;color:#a6b6c7;font-size:12px;transition:background .16s,border-color .16s,color .16s}.ws-nav-link:hover{color:#fff;background:#ffffff0b}.ws-nav-link.active{background:linear-gradient(135deg,rgba(137,199,189,.16),rgba(119,151,195,.1));border-color:rgba(137,199,189,.28);color:#effdfa}.ws-nav-icon{display:grid;place-items:center;color:#91cfc4}.ws-content{position:relative;min-height:430px}.ws-loading-overlay{position:absolute;inset:0;z-index:3;display:grid;place-items:center;min-height:230px;border-radius:18px;background:rgba(15,22,32,.88);color:var(--ws-text);font-size:13px;backdrop-filter:blur(5px)}.ws-privacy-note{margin-top:20px;color:#8799ad;font-size:10px;line-height:1.6}.ws-card{border:1px solid var(--ws-line);border-radius:18px;background:linear-gradient(155deg,rgba(255,255,255,.035),transparent 45%),var(--ws-surface);box-shadow:0 18px 55px rgba(2,8,17,.22);backdrop-filter:blur(16px)}.ws-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 17px;border-bottom:1px solid var(--ws-line);font-size:13px}.ws-card-head>span{color:var(--ws-muted);font-size:10px}.ws-muted{color:var(--ws-muted);font-size:11px;line-height:1.65}.ws-square-btn{width:34px;height:34px;display:grid;place-items:center;background:#ffffff08;border:1px solid var(--ws-line);border-radius:10px;color:#bdd1df}.ws-square-btn:hover{background:#ffffff12;color:#fff}.ws-input,.ws-select{width:100%;min-height:39px;background:#101925!important;border-color:var(--ws-line)!important;border-radius:10px!important;color:#edf3fa!important}.ws-input::placeholder{color:#8193a8}.ws-notes-layout{display:grid;grid-template-columns:minmax(240px,310px) minmax(0,1fr);gap:16px}.ws-note-list{overflow:hidden;min-height:540px}.ws-note-list>.ws-input{width:calc(100% - 28px);margin:14px}.ws-note-items{padding:0 10px 12px;max-height:420px;overflow:auto}.ws-note-item{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:5px;text-align:left;padding:12px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--ws-text);margin-bottom:4px}.ws-note-item:hover{background:#ffffff08}.ws-note-item.selected{background:rgba(137,199,189,.1);border-color:rgba(137,199,189,.2)}.ws-note-item strong{font-size:12px}.ws-note-item small{font-size:10px;color:var(--ws-muted);line-height:1.5}.ws-note-item>span{font-size:9px;color:#8dc5bc}.ws-note-editor{min-height:540px;padding:16px 20px;display:flex;flex-direction:column}.ws-editor-toolbar{display:flex;justify-content:space-between;align-items:center;color:var(--ws-muted);font-size:10px;padding-bottom:14px;border-bottom:1px solid var(--ws-line)}.ws-text-danger{color:#f3a29d;background:none;border:0;font-size:11px}.ws-title-input{border:0;background:transparent;outline:0;color:#f3f6fa;font-size:24px;font-weight:650;letter-spacing:-.7px;padding:20px 0 10px}.ws-writing-area{resize:vertical;flex:1;min-height:310px;border:0;outline:0;background:transparent;color:#d5dfeb;font:13px/1.85 ui-monospace,SFMono-Regular,monospace}.ws-tags-row{padding-top:12px;border-top:1px solid var(--ws-line);display:flex;align-items:center;justify-content:space-between;gap:12px}.ws-tags{display:flex;flex-wrap:wrap;gap:6px}.ws-tag{border:1px solid rgba(137,199,189,.18);border-radius:999px;color:#a4d8ce;background:rgba(137,199,189,.08);font-size:10px;padding:5px 8px}.ws-tags-row form{width:130px}.ws-empty{padding:48px 18px;text-align:center;color:var(--ws-muted)}.ws-empty svg{color:#91cfc4}.ws-empty h2{font-size:16px;color:#eaf0f7}.ws-task-board{padding:18px}.ws-task-add{display:grid;grid-template-columns:minmax(160px,1fr) 170px auto;gap:10px}.ws-task-toolbar{display:flex;justify-content:space-between;align-items:center;margin:22px 0 14px;padding-bottom:14px;border-bottom:1px solid var(--ws-line)}.ws-task-toolbar .pill{font-size:10px;padding:7px 12px}.ws-task-list{display:grid;gap:8px}.ws-task-row{display:flex;align-items:center;gap:13px;padding:13px;border:1px solid transparent;background:#ffffff04;border-radius:12px}.ws-task-row:hover{border-color:var(--ws-line);background:#ffffff07}.ws-task-row.done .ws-task-copy strong{text-decoration:line-through;color:#8291a2}.ws-check{flex:none;width:22px;height:22px;border:1px solid #718397;border-radius:7px;background:transparent;color:#10211f}.ws-check.checked{background:#8bd1c3;border-color:#8bd1c3}.ws-task-copy{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.ws-task-copy strong{font-size:12px;overflow-wrap:anywhere}.ws-priority{font-size:9px;padding:4px 7px;border-radius:999px;text-transform:capitalize;background:#ffffff0a;color:#b2c2d2;white-space:nowrap}.ws-priority.high{color:#ffb4aa;background:#ff78671a}.ws-priority.low{color:#9ab0bd}.ws-due-label{display:flex;align-items:center;gap:6px;color:var(--ws-muted);font-size:10px}.ws-due-label input{max-width:135px;color:#bdcbd9;background:#101925;border:1px solid var(--ws-line);border-radius:7px;padding:6px;font-size:10px}.ws-clock-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ws-clock-card,.ws-focus-card,.ws-stopwatch{padding:22px}.ws-clock-card .ws-card-head{padding:0;border:0}.ws-kicker{font-size:9px;letter-spacing:.16em;color:#95aaad;font-weight:700}.ws-clock-card h2{font-size:35px;letter-spacing:-1.5px;margin:7px 0 0;font-variant-numeric:tabular-nums}.ws-clock-card p{margin:15px 0 4px;color:#d1dce8;font-size:12px}.ws-clock-card small{color:var(--ws-muted);font-size:10px}.ws-clock-orbit{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:rgba(137,199,189,.1);color:#a5e1d5}.ws-mode-tabs{display:flex;gap:7px;margin:18px 0}.ws-mode-tabs button{border:1px solid var(--ws-line);background:transparent;color:var(--ws-muted);border-radius:9px;padding:8px 10px;font-size:10px}.ws-mode-tabs button.active{background:rgba(137,199,189,.14);color:#c7eee4;border-color:#89c7bd55}.ws-timer-readout{font-size:58px;font-weight:600;letter-spacing:-3px;font-variant-numeric:tabular-nums;text-align:center;padding:14px}.ws-button-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ws-focus-card .ws-button-row,.ws-stopwatch .ws-button-row{justify-content:center}.ws-stopwatch{grid-column:1/-1}.ws-stopwatch-display{text-align:center;font-size:43px;font-variant-numeric:tabular-nums;letter-spacing:-2px;margin:20px}.ws-stopwatch-display small{font-size:20px;color:var(--ws-muted)}.ws-calculator-grid{display:grid;grid-template-columns:minmax(320px,.9fr) minmax(300px,1.1fr);gap:14px}.ws-calc-card,.ws-convert-card{padding:20px}.ws-field-label{display:flex;flex-direction:column;gap:7px;color:#aebdcb;font-size:10px;margin:14px 0 8px}.ws-calc-display{width:100%;font:24px ui-monospace,monospace;text-align:right;background:#101925;color:#f1f6fa;border:1px solid var(--ws-line);border-radius:12px;padding:15px}.ws-calculation-preview{height:23px;text-align:right;font-size:10px;color:#92cfc1;padding:5px}.ws-calc-buttons{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:10px 0 14px}.ws-calc-buttons button{min-height:39px;border:1px solid var(--ws-line);border-radius:9px;background:#ffffff07;color:#d9e5ee}.ws-calc-buttons button:hover{background:rgba(137,199,189,.16)}.ws-answer{font-size:16px;color:#a5e1d5}.ws-convert-card h2{margin:9px 0 20px;font-size:21px}.ws-convert-controls{display:grid;grid-template-columns:1fr 20px 1fr;align-items:end;gap:10px}.ws-convert-controls>svg{margin-bottom:24px;color:#8bcfc0}.ws-convert-result{font-size:40px;margin:26px 0 8px;letter-spacing:-1px}.ws-convert-result span{font-size:17px;color:#9eafbf}.ws-json-card{padding:15px}.ws-json-toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:3px 2px 14px}.ws-json-validity{font-size:11px;display:flex;align-items:center;gap:8px}.ws-json-validity>span{width:20px;height:20px;display:grid;place-items:center;border-radius:50%;background:#fff1}.ws-json-validity.valid{color:#9be0b7}.ws-json-validity.invalid{color:#ffaaa5}.ws-code-area{display:block;width:100%;height:420px;resize:vertical;background:#0e1621;border:1px solid var(--ws-line);border-radius:12px;color:#dce7f2;padding:16px;font:12px/1.75 ui-monospace,SFMono-Regular,monospace;tab-size:2}.ws-json-message{padding:10px 12px;font-size:10px;margin-top:9px;border-radius:9px;background:#ffffff05}.ws-json-message.valid{color:#a0d7b5}.ws-json-message.invalid,.ws-error{color:#ffaaa5}.ws-markdown-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ws-markdown-editor,.ws-markdown-preview{padding:14px}.ws-markdown-editor .ws-code-area{margin-top:12px;height:540px}.ws-markdown-preview .ws-preview-content{height:540px;overflow:auto;background:#0e1621;border:1px solid var(--ws-line);border-radius:12px;margin-top:12px;padding:20px;color:#d8e2ec;font-size:13px;line-height:1.8}.ws-preview-content h1,.ws-preview-content h2,.ws-preview-content h3{color:#f2f6fa;line-height:1.3}.ws-preview-content code{background:#ffffff12;padding:2px 5px;border-radius:5px}.ws-preview-content pre{background:#09101a;border:1px solid var(--ws-line);padding:12px;border-radius:9px;overflow:auto}.ws-preview-content a{color:#9ddccf;text-decoration:underline}.ws-preview-content li{margin:4px 0}.ws-diff-toolbar,.ws-diff-actions{display:flex;align-items:center;gap:12px;margin:12px 0}.ws-file-pick{position:relative;overflow:hidden}.ws-file-pick input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}.ws-diff-editors{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ws-diff-pane{padding:13px;display:grid;gap:10px;font-size:11px;color:#b4c5d5}.ws-diff-pane .ws-code-area{height:250px}.ws-diff-result{margin-top:14px;padding:14px}.ws-diff-summary{display:flex;align-items:center;gap:15px;flex-wrap:wrap;font-size:11px;color:#9ddbc7}.ws-diff-summary strong:nth-child(2){color:#ffaaa5}.ws-engine-label{margin-left:auto;color:#a2b1c0;font-size:10px}.ws-diff-output{max-height:380px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#0c1420;padding:14px;border-radius:10px;font:11px/1.7 ui-monospace,monospace}.ws-diff-output span{display:block}.ws-diff-output .addition{color:#a3e5b6;background:#19322666}.ws-diff-output .removal{color:#ffaaa5;background:#3c222766}.ws-diff-output .context{color:#bdc8d5}
@media(max-width:800px){.ws-page{padding-left:18px;padding-right:18px}.ws-heading{align-items:flex-start;flex-direction:column}.ws-notes-layout{grid-template-columns:1fr}.ws-note-list{min-height:auto}.ws-note-items{max-height:230px}.ws-task-add{grid-template-columns:1fr 140px}.ws-task-add .btn{grid-column:1/-1}.ws-clock-grid,.ws-calculator-grid,.ws-markdown-grid{grid-template-columns:1fr}.ws-stopwatch{grid-column:auto}.ws-due-label{display:none}}
@media(max-width:520px){.ws-page{padding-left:12px;padding-right:12px}.ws-nav-link{padding:8px 10px}.ws-nav-link>span:last-child{font-size:10px}.ws-task-board{padding:12px}.ws-task-add{grid-template-columns:1fr}.ws-task-add .btn{grid-column:auto}.ws-task-toolbar{align-items:flex-start;gap:8px;flex-direction:column}.ws-task-copy{align-items:flex-start;flex-direction:column;gap:4px}.ws-json-toolbar{align-items:flex-start;flex-direction:column}.ws-diff-editors{grid-template-columns:1fr}.ws-engine-label{margin-left:0}.ws-calc-buttons button{min-height:36px}.ws-title-input{font-size:20px}}
@media(prefers-reduced-motion:reduce){.ws-root *,.ws-root *::before,.ws-root *::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;
