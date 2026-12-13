"use client";

import { useState } from "react";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

type Mode = "json" | "diff" | "storage";

export function DevTools() {
  const { notify } = useGalaxy();
  const [mode, setMode] = useState<Mode>("json");
  const [jsonInput, setJsonInput] = useState('{\n  "example": true,\n  "items": [1, 2, 3]\n}');
  const [jsonOutput, setJsonOutput] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [diffA, setDiffA] = useState("");
  const [diffB, setDiffB] = useState("");
  const [diffResult, setDiffResult] = useState<string[]>([]);
  const [storage, setStorage] = useState<{ used: number; quota: number; keys: number } | null>(null);

  const formatJson = (indent: number) => {
    try {
      setJsonError("");
      setJsonOutput(JSON.stringify(JSON.parse(jsonInput), null, indent));
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "Invalid JSON");
    }
  };

  const minify = () => {
    try {
      setJsonError("");
      setJsonOutput(JSON.stringify(JSON.parse(jsonInput)));
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "Invalid JSON");
    }
  };

  const runDiff = () => {
    const a = diffA.split("\n");
    const b = diffB.split("\n");
    const out: string[] = [];
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      const left = a[i] ?? "";
      const right = b[i] ?? "";
      if (left === right) out.push(`  ${left}`);
      else {
        if (left) out.push(`- ${left}`);
        if (right) out.push(`+ ${right}`);
      }
    }
    setDiffResult(out);
    notify("Diff computed locally.");
  };

  const loadStorage = async () => {
    if (!navigator.storage?.estimate) {
      setStorage(null);
      notify("Storage estimate is not available in this browser.");
      return;
    }
    const estimate = await navigator.storage.estimate();
    setStorage({ used: estimate.usage ?? 0, quota: estimate.quota ?? 0, keys: Object.keys(localStorage).length });
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Developer Tools</h1>
            <p className="page-subtitle">JSON formatter, text diff, and honest browser storage information. Everything runs locally in your tab.</p>
          </div>
          <div className="filter-row" role="tablist" aria-label="Developer tools">
            <button type="button" role="tab" aria-selected={mode === "json"} className={`pill ${mode === "json" ? "active" : ""}`} onClick={() => setMode("json")}>JSON Formatter</button>
            <button type="button" role="tab" aria-selected={mode === "diff"} className={`pill ${mode === "diff" ? "active" : ""}`} onClick={() => setMode("diff")}>Diff Viewer</button>
            <button type="button" role="tab" aria-selected={mode === "storage"} className={`pill ${mode === "storage" ? "active" : ""}`} onClick={() => { setMode("storage"); void loadStorage(); }}>Storage Info</button>
          </div>
        </header>

        {mode === "json" && (
          <div className="tools-two-col">
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="code" size={16} /><h2>Input</h2></div>
              <textarea className="code-output" style={{ minHeight: 300, width: "100%", marginTop: 12 }} value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} aria-label="JSON input" />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button type="button" className="btn primary" onClick={() => formatJson(2)}>Format</button>
                <button type="button" className="btn" onClick={minify}>Minify</button>
                <button type="button" className="btn" onClick={() => { setJsonInput(""); setJsonOutput(""); setJsonError(""); }}>Clear</button>
              </div>
              {jsonError && <p className="studio-error" role="alert">{jsonError}</p>}
            </section>
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="file" size={16} /><h2>Result</h2></div>
              <pre className="code-output" style={{ minHeight: 300, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{jsonOutput || "Formatted JSON will appear here."}</pre>
            </section>
          </div>
        )}

        {mode === "diff" && (
          <div className="tools-two-col">
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="layers" size={16} /><h2>Side A</h2></div>
              <textarea className="code-output" style={{ minHeight: 260, width: "100%", marginTop: 12 }} value={diffA} onChange={(e) => setDiffA(e.target.value)} aria-label="Side A text" />
            </section>
            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="layers" size={16} /><h2>Side B</h2></div>
              <textarea className="code-output" style={{ minHeight: 260, width: "100%", marginTop: 12 }} value={diffB} onChange={(e) => setDiffB(e.target.value)} aria-label="Side B text" />
            </section>
          </div>
        )}

        {mode === "storage" && (
          <section className="surface studio-panel">
            <div className="studio-panel-head"><Icon name="database" size={16} /><h2>Browser Storage Estimate</h2></div>
            {storage ? (
              <div className="info-rows">
                <div className="info-row"><span>Used</span><span>{(storage.used / 1024 / 1024).toFixed(2)} MB</span></div>
                <div className="info-row"><span>Quota</span><span>{(storage.quota / 1024 / 1024 / 1024).toFixed(2)} GB</span></div>
                <div className="info-row"><span>localStorage keys</span><span>{storage.keys}</span></div>
                <div className="info-row"><span>Source</span><span>navigator.storage.estimate() — browser-reported</span></div>
              </div>
            ) : (
              <p className="page-subtitle">Select this tab again or use a Chromium browser to read the quota.</p>
            )}
            <button type="button" className="btn primary" onClick={() => void loadStorage()}><Icon name="reload" size={14} /> Refresh</button>
          </section>
        )}

        <button type="button" className="btn" style={{ marginTop: 16 }} onClick={runDiff}>
          <Icon name="layers" size={14} /> Compute line diff
        </button>
        {diffResult.length > 0 && (
          <pre className="code-output" style={{ marginTop: 12, minHeight: 120, whiteSpace: "pre-wrap" }}>{diffResult.join("\n")}</pre>
        )}
      </main>
    </>
  );
}
