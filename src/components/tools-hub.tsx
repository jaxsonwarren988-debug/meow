"use client";

import { useEffect, useRef, useState } from "react";
import { countNodes, getNode, loadVfs, saveVfs, writeFileNode } from "@/lib/virtual-fs";
import { clearWallpaperCache, getWallpaperCacheStats } from "@/lib/local-media";
import { evaluateExpression } from "@/lib/safe-math";
import { useGalaxy } from "./galaxy-provider";
import { Icon, type IconName } from "./icons";
import { SiteHeader } from "./site-header";

type ToolTab = "calculator" | "pomodoro" | "notes" | "monitor" | "converter";

const TABS: Array<{ id: ToolTab; label: string; icon: IconName }> = [
  { id: "calculator", label: "Calculator", icon: "calculator" },
  { id: "pomodoro", label: "Focus Timer", icon: "timer" },
  { id: "notes", label: "Quick Notes", icon: "note" },
  { id: "monitor", label: "System Monitor", icon: "cpu" },
  { id: "converter", label: "Converter", icon: "palette" },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + i * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.6);
    });
  } catch {}
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function ToolsHub() {
  const { state, notify, syncStatus } = useGalaxy();
  const [tab, setTab] = useState<ToolTab>("calculator");

  // Calculator
  const [expr, setExpr] = useState("");
  const [answer, setAnswer] = useState("0");
  const [calcHist, setCalcHist] = useState<string[]>([]);

  const evaluateCalc = (raw = expr) => {
    if (!raw.trim()) return;
    const result = evaluateExpression(raw);
    if (!result.ok) { setAnswer("Error"); return; }
    const formatted = String(Number(result.value.toFixed(10)));
    setAnswer(formatted);
    setCalcHist((h) => [`${raw} = ${formatted}`, ...h].slice(0, 12));
    setExpr(formatted);
  };

  // Pomodoro
  const [mode, setMode] = useState<"focus" | "short" | "long">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          if (mode === "focus") setSessions((s) => s + 1);
          notify(mode === "focus" ? "Focus session complete! Take a breather." : "Break complete! Ready to focus.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mode, notify, running]);

  const setTimerMode = (next: "focus" | "short" | "long") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === "focus" ? 25 * 60 : next === "short" ? 5 * 60 : 15 * 60);
  };

  // VFS Notes
  const [noteFile, setNoteFile] = useState("/root/Documents/journal.md");
  const [noteText, setNoteText] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      const n = getNode(loadVfs(), "/root/Documents/journal.md");
      setNoteText(n?.content || "");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const loadNote = (path: string) => {
    setNoteFile(path);
    const n = getNode(loadVfs(), path);
    setNoteText(n?.content || "");
  };

  const saveNote = () => {
    const res = writeFileNode(loadVfs(), noteFile, noteText, false);
    if (res.ok) {
      saveVfs(res.root);
      notify(`Saved ${noteFile} to Virtual FS`);
    } else {
      notify(res.error);
    }
  };

  // System Monitor
  const [fps, setFps] = useState(60);
  const [cacheStats, setCacheStats] = useState({ count: 0, bytes: 0 });
  const [vfsStats, setVfsStats] = useState({ files: 0, dirs: 0, bytes: 0 });
  const [dbHealth, setDbHealth] = useState("checking");
  const [viewport, setViewport] = useState("—");
  const rafRef = useRef(0);

  useEffect(() => {
    if (tab !== "monitor") return;
    let frames = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frames++;
      if (now - last >= 750) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    const timer = setTimeout(() => {
      setViewport(`${window.innerWidth} × ${window.innerHeight} (${window.devicePixelRatio}x)`);
      setVfsStats(countNodes(loadVfs()));
      void getWallpaperCacheStats().then((s) => setCacheStats({ count: s.count, bytes: s.bytes }));
      fetch("/api/health").then((r) => r.json()).then((d) => setDbHealth(d.database || "ok")).catch(() => setDbHealth("offline"));
    }, 0);
    return () => { cancelAnimationFrame(rafRef.current); clearTimeout(timer); };
  }, [tab]);

  // Converter
  const [color, setColor] = useState("#86efac");
  const [pxVal, setPxVal] = useState("16");
  const [tempC, setTempC] = useState("22");
  const rgb = hexToRgb(color);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <div className="catalog-toolbar">
          <div>
            <p className="eyebrow"><Icon name="wrench" size={13} /> Everyday desktop tools</p>
            <h1 className="page-heading">Utilities Hub</h1>
            <p className="page-subtitle">Calculator, focus timer, VFS-backed notes, live performance monitor, and quick converters.</p>
          </div>
          <div className="filter-row" role="tablist" aria-label="Utility tools">
            {TABS.map((item) => (
              <button key={item.id} role="tab" aria-selected={tab === item.id} className={`pill ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}>
                <Icon name={item.icon} size={13} /> {item.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "calculator" && (
          <div className="tools-two-col">
            <section className="surface calc-card" aria-label="Calculator">
              <div className="calc-display">
                <input
                  className="calc-expr"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") evaluateCalc(); if (e.key === "Escape") { setExpr(""); setAnswer("0"); } }}
                  placeholder="0"
                  aria-label="Calculator expression"
                />
                <output className="calc-result">{answer}</output>
              </div>
              <div className="calc-grid">
                {["C", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "^", "="].map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`calc-key ${key === "=" ? "eq" : ["÷", "×", "-", "+", "^"].includes(key) ? "op" : key === "C" ? "clr" : ""}`}
                    onClick={() => {
                      if (key === "C") { setExpr(""); setAnswer("0"); }
                      else if (key === "=") evaluateCalc();
                      else setExpr((cur) => cur + key);
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </section>
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="clock" size={16} /><h2>History</h2></div>
              {calcHist.length ? (
                <ul className="fix-list" style={{ marginTop: 12 }}>
                  {calcHist.map((item, i) => (
                    <li key={`${item}-${i}`} className="fix-item" style={{ justifyContent: "space-between", alignItems: "center" }}>
                      <code>{item}</code>
                      <button type="button" className="btn" style={{ minHeight: 28, padding: "4px 8px", fontSize: 10.5 }} onClick={() => setExpr(item.split(" = ")[1] || "")}>Use</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="page-subtitle" style={{ marginTop: 14, fontSize: 12 }}>Type with your keyboard or tap buttons. Supports parentheses and powers (`^`).</p>
              )}
            </section>
          </div>
        )}

        {tab === "pomodoro" && (
          <section className="surface pomo-card" aria-label="Focus timer">
            <div className="filter-row" style={{ justifyContent: "center" }}>
              <button className={`pill ${mode === "focus" ? "active" : ""}`} onClick={() => setTimerMode("focus")}>Focus · 25m</button>
              <button className={`pill ${mode === "short" ? "active" : ""}`} onClick={() => setTimerMode("short")}>Short break · 5m</button>
              <button className={`pill ${mode === "long" ? "active" : ""}`} onClick={() => setTimerMode("long")}>Long break · 15m</button>
            </div>
            <div className="pomo-clock" aria-live="off">{mm}:{ss}</div>
            <div className="pomo-actions">
              <button className="btn primary" onClick={() => setRunning((r) => !r)}>
                <Icon name={running ? "pause" : "play"} size={15} /> {running ? "Pause" : "Start"}
              </button>
              <button className="btn" onClick={() => setTimerMode(mode)}>
                <Icon name="rotateCcw" size={14} /> Reset
              </button>
              <button className="btn" onClick={playChime}>Test chime</button>
            </div>
            <p className="studio-fineprint" style={{ textAlign: "center" }}>Completed focus sessions today: <strong>{sessions}</strong></p>
          </section>
        )}

        {tab === "notes" && (
          <section className="surface studio-panel" aria-label="Quick notes">
            <div className="files-toolbar" style={{ padding: "0 0 12px", borderBottom: "1px solid var(--line)" }}>
              <div className="filter-row">
                {["/root/Documents/journal.md", "/root/notes.txt", "/root/todo.md"].map((path) => (
                  <button key={path} className={`pill ${noteFile === path ? "active" : ""}`} onClick={() => loadNote(path)}>
                    {path.split("/").pop()}
                  </button>
                ))}
              </div>
              <button className="btn primary" onClick={saveNote}><Icon name="save" size={14} /> Save to VFS</button>
            </div>
            <textarea
              className="code-output"
              style={{ minHeight: 340, marginTop: 14, color: "var(--text)", background: "rgba(0,0,0,.18)" }}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveNote(); } }}
              aria-label="Note text"
            />
            <p className="studio-fineprint">Stored directly in your sandboxed virtual filesystem (<code>{noteFile}</code>) — openable in Terminal (`cat {noteFile}`) and File Explorer.</p>
          </section>
        )}

        {tab === "monitor" && (
          <section className="surface studio-panel" aria-label="System monitor">
            <div className="studio-panel-head"><Icon name="cpu" size={17} /><h2>Live Runtime &amp; Storage</h2></div>
            <div className="diagnostic-grid">
              <div className="diagnostic-item"><div className="diag-label"><Icon name="zap" size={14} />Frame rate</div><strong>{fps} FPS</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="database" size={14} />PostgreSQL</div><strong style={{ textTransform: "capitalize" }}>{dbHealth}</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="shield" size={14} />Pref Sync</div><strong style={{ textTransform: "capitalize" }}>{syncStatus}</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="monitor" size={14} />Viewport</div><strong style={{ fontSize: 13 }}>{viewport}</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="folder" size={14} />Virtual FS</div><strong>{vfsStats.files} files · {(vfsStats.bytes / 1024).toFixed(1)} KB</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="image" size={14} />Wallpaper Cache</div><strong>{cacheStats.count} items · {(cacheStats.bytes / (1024 * 1024)).toFixed(1)} MB</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="palette" size={14} />Appearance</div><strong style={{ textTransform: "capitalize" }}>{state.appearance.colorScheme} · {state.theme}</strong></div>
              <div className="diagnostic-item"><div className="diag-label"><Icon name="sparkles" size={14} />Active Wallpaper</div><strong style={{ fontSize: 13 }}>{state.wallpaper.id}</strong></div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                className="btn"
                onClick={async () => {
                  await clearWallpaperCache();
                  setCacheStats({ count: 0, bytes: 0 });
                  notify("IndexedDB wallpaper cache cleared");
                }}
              >
                <Icon name="trash" size={14} /> Clear wallpaper cache
              </button>
            </div>
          </section>
        )}

        {tab === "converter" && (
          <div className="tools-two-col">
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="palette" size={16} /><h2>Color Inspector</h2></div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 64, height: 64, border: 0, borderRadius: 12, cursor: "pointer", background: "transparent" }} aria-label="Pick a color" />
                <div style={{ flex: 1, display: "grid", gap: 6 }}>
                  <input className="text-input" value={color} onChange={(e) => setColor(e.target.value)} aria-label="HEX color" />
                  <small style={{ color: "var(--muted)" }}>RGB: <code>rgb({rgb.r}, {rgb.g}, {rgb.b})</code></small>
                  <small style={{ color: "var(--muted)" }}>HSL: <code>hsl({hsl.h}, {hsl.s}%, {hsl.l}%)</code></small>
                </div>
              </div>
              <button className="btn" style={{ marginTop: 12 }} onClick={() => { void navigator.clipboard.writeText(color); notify(`Copied ${color}`); }}>
                <Icon name="copy" size={14} /> Copy HEX
              </button>
            </section>
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="sliders" size={16} /><h2>Quick Units</h2></div>
              <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
                <label className="modal-field" style={{ margin: 0 }}>
                  <span>CSS Pixels → REM (base 16px)</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input className="text-input" type="number" value={pxVal} onChange={(e) => setPxVal(e.target.value)} />
                    <code style={{ minWidth: 90 }}>{((parseFloat(pxVal) || 0) / 16).toFixed(3)} rem</code>
                  </div>
                </label>
                <label className="modal-field" style={{ margin: 0 }}>
                  <span>Celsius → Fahrenheit / Kelvin</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input className="text-input" type="number" value={tempC} onChange={(e) => setTempC(e.target.value)} />
                    <code style={{ minWidth: 130 }}>{(((parseFloat(tempC) || 0) * 9) / 5 + 32).toFixed(1)} °F · {((parseFloat(tempC) || 0) + 273.15).toFixed(1)} K</code>
                  </div>
                </label>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
