"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createVaultRecord, isMarkdownVaultPath, MAX_VAULT_FILE_BYTES, MAX_VAULT_TOTAL_BYTES, sortVaultRecords, type VaultFileRecord } from "@/lib/obsidian-vault-core";
import { renderSafeMarkdown } from "@/lib/markdown-safe";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface WritableFile { write(data: string): Promise<void>; close(): Promise<void> }
interface VaultFileHandle { kind: "file"; name: string; getFile(): Promise<File>; createWritable?(): Promise<WritableFile> }
interface VaultDirectoryHandle {
  kind: "directory"; name: string;
  values(): AsyncIterableIterator<VaultDirectoryHandle | VaultFileHandle>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<VaultDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<VaultFileHandle>;
  queryPermission?(options: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(options: { mode: "readwrite" }): Promise<PermissionState>;
}
interface VaultPickerWindow extends Window { showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<VaultDirectoryHandle> }
const DB_NAME = "omen_obsidian_vault_v1";
const DB_STORE = "directory_handles";
const HANDLE_ID = "selected_vault";
const MAX_FILES = 1500;
const MAX_SCAN_ENTRIES = 10_000;

function openHandleDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(DB_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local vault-handle storage."));
  });
}
async function saveRememberedHandle(handle: VaultDirectoryHandle): Promise<void> {
  const db = await openHandleDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put(handle, HANDLE_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Could not remember this vault."));
  }).finally(() => db.close());
}
async function readRememberedHandle(): Promise<VaultDirectoryHandle | null> {
  const db = await openHandleDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get(HANDLE_ID);
    request.onsuccess = () => { db.close(); resolve(request.result?.kind === "directory" ? request.result as VaultDirectoryHandle : null); };
    request.onerror = () => { db.close(); reject(request.error || new Error("Could not read the remembered vault handle.")); };
  });
}
async function forgetRememberedHandle(): Promise<void> {
  const db = await openHandleDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).delete(HANDLE_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Could not remove the remembered handle."));
  }).finally(() => db.close());
}

async function readVault(directory: VaultDirectoryHandle): Promise<{ records: VaultFileRecord[]; capped: boolean }> {
  const records: VaultFileRecord[] = [];
  let totalBytes = 0, scannedEntries = 0;
  async function walk(current: VaultDirectoryHandle, parent: string, depth: number) {
    if (depth > 10 || records.length >= MAX_FILES || totalBytes >= MAX_VAULT_TOTAL_BYTES || scannedEntries >= MAX_SCAN_ENTRIES) return;
    for await (const entry of current.values()) {
      scannedEntries++;
      if (records.length >= MAX_FILES || totalBytes >= MAX_VAULT_TOTAL_BYTES || scannedEntries >= MAX_SCAN_ENTRIES) break;
      if (!entry.name || entry.name.startsWith(".")) continue;
      const path = parent ? `${parent}/${entry.name}` : entry.name;
      if (entry.kind === "directory") { await walk(entry as VaultDirectoryHandle, path, depth + 1); continue; }
      if (!isMarkdownVaultPath(path)) continue;
      const fileHandle = entry as VaultFileHandle;
      const file = await fileHandle.getFile();
      if (file.size > MAX_VAULT_FILE_BYTES || totalBytes + file.size > MAX_VAULT_TOTAL_BYTES) continue;
      const record = createVaultRecord(path, await file.text());
      if (record) { records.push(record); totalBytes += record.size; }
    }
  }
  await walk(directory, "", 0);
  return { records: sortVaultRecords(records), capped: records.length >= MAX_FILES || scannedEntries >= MAX_SCAN_ENTRIES || totalBytes >= MAX_VAULT_TOTAL_BYTES };
}

export function ObsidianVault() {
  const [directory, setDirectory] = useState<VaultDirectoryHandle | null>(null);
  const [rememberedName, setRememberedName] = useState("");
  const [notes, setNotes] = useState<VaultFileRecord[]>([]);
  const [selectedPath, setSelectedPath] = useState("");
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"disconnected" | "loading" | "saved" | "dirty" | "saving" | "error">("disconnected");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const [rememberHandle, setRememberHandle] = useState(true);
  const [supported, setSupported] = useState(false);
  const fallbackInput = useRef<HTMLInputElement>(null);
  const current = notes.find((note) => note.path === selectedPath) || null;
  const visibleNotes = useMemo(() => notes.filter((note) => `${note.path} ${note.title}`.toLowerCase().includes(query.toLowerCase())), [notes, query]);
  const previewHtml = useMemo(() => renderSafeMarkdown(draft), [draft]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => { if (!cancelled) setSupported(typeof (window as VaultPickerWindow).showDirectoryPicker === "function"); });
    void readRememberedHandle().then((handle) => { if (!cancelled && handle) setRememberedName(handle.name); }).catch(() => { if (!cancelled) setRememberedName(""); });
    return () => { cancelled = true; };
  }, []);

  const loadDirectory = useCallback(async (handle: VaultDirectoryHandle, notify = true) => {
    setStatus("loading"); setMessage("Reading Markdown files from your selected folder…");
    try {
      const result = await readVault(handle);
      const records = result.records;
      setDirectory(handle); setNotes(records); setSelectedPath(records[0]?.path || ""); setDraft(records[0]?.body || ""); setStatus("saved");
      setRememberedName("");
      setMessage(result.capped ? `Loaded a bounded subset from “${handle.name}” (${records.length} notes, up to 32 MB). More vault files were left untouched.` : `Connected to “${handle.name}” · ${records.length} Markdown notes loaded locally.`);
      if (notify) {
        try {
          if (rememberHandle) { await saveRememberedHandle(handle); setRememberedName(handle.name); }
          else { await forgetRememberedHandle(); }
        } catch { setMessage(`Connected to “${handle.name}”. Browser could not update the remembered handle; reconnect next visit.`); }
      }
    } catch (error) {
      setStatus("error"); setMessage(error instanceof Error ? error.message : "Could not read this vault.");
    }
  }, [rememberHandle]);

  const confirmDiscard = () => !current || status !== "dirty" || draft === current.body || window.confirm("Discard unsaved changes to this Markdown note?");

  const chooseDirectory = async () => {
    if (!confirmDiscard()) return;
    const picker = (window as VaultPickerWindow).showDirectoryPicker;
    if (!picker) { fallbackInput.current?.click(); return; }
    try { const handle = await picker({ mode: "readwrite" }); await loadDirectory(handle); }
    catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; setStatus("error"); setMessage(error instanceof Error ? error.message : "Could not open the selected vault."); }
  };

  const reconnectRemembered = async () => {
    try {
      const handle = await readRememberedHandle();
      if (!handle) { setRememberedName(""); setMessage("No remembered vault is available. Choose its folder again."); return; }
      const permission = await handle.requestPermission?.({ mode: "readwrite" });
      if (permission !== "granted") { setMessage("Folder permission was not granted. Choose the vault folder to continue."); return; }
      await loadDirectory(handle, false);
    } catch (error) { setStatus("error"); setMessage(error instanceof Error ? error.message : "Could not reconnect to this vault."); }
  };

  const importFiles = async (files: FileList | null) => {
    if (!files?.length || !confirmDiscard()) return;
    setStatus("loading"); setMessage("Reading files selected in your browser…");
    try {
      const selected: VaultFileRecord[] = [];
      let totalBytes = 0;
      for (const file of Array.from(files).slice(0, MAX_FILES)) {
        const relative = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        if (!isMarkdownVaultPath(relative) || file.size > MAX_VAULT_FILE_BYTES || totalBytes + file.size > MAX_VAULT_TOTAL_BYTES) continue;
        const record = createVaultRecord(relative, await file.text());
        if (record) { selected.push(record); totalBytes += record.size; }
      }
      const records = sortVaultRecords(selected);
      setDirectory(null); setNotes(records); setSelectedPath(records[0]?.path || ""); setDraft(records[0]?.body || "");
      setStatus("saved"); setMessage(`Opened ${records.length} selected Markdown files. Changes in this browser fallback download edited copies; they do not overwrite the originals.`);
    } catch (error) { setStatus("error"); setMessage(error instanceof Error ? error.message : "Could not read the selected files."); }
    if (fallbackInput.current) fallbackInput.current.value = "";
  };

  const selectNote = (note: VaultFileRecord) => { if (!confirmDiscard()) return; setSelectedPath(note.path); setDraft(note.body); setStatus("saved"); setPreview(false); };
  const createNote = () => {
    if (!confirmDiscard()) return;
    const base = "Untitled.md";
    let path = base, count = 2;
    while (notes.some((note) => note.path.toLowerCase() === path.toLowerCase())) path = `Untitled ${count++}.md`;
    const note = createVaultRecord(path, "# Untitled\n\n")!;
    setNotes((all) => sortVaultRecords([...all, note])); setSelectedPath(path); setDraft(note.body); setStatus("dirty"); setMessage("New note · save to write it into your vault.");
  };

  const saveNote = async () => {
    if (!current || !isMarkdownVaultPath(current.path)) return;
    const record = createVaultRecord(current.path, draft);
    if (!record) { setStatus("error"); setMessage("This note path or size is not supported. Markdown files are limited to 2 MB."); return; }
    setStatus("saving");
    try {
      if (directory) {
        const parts = record.path.split("/");
        let parent = directory;
        for (const segment of parts.slice(0, -1)) parent = await parent.getDirectoryHandle(segment, { create: true });
        const file = await parent.getFileHandle(parts[parts.length - 1], { create: true });
        if (!file.createWritable) throw new Error("This browser does not support writing to the selected folder.");
        const writer = await file.createWritable();
        await writer.write(draft); await writer.close();
        setMessage(`Saved ${record.path} directly to the selected vault.`);
      } else {
        const url = URL.createObjectURL(new Blob([draft], { type: "text/markdown;charset=utf-8" }));
        const anchor = document.createElement("a"); anchor.href = url; anchor.download = record.path.split("/").pop() || "note.md"; anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage(`Downloaded an edited copy of ${record.path}. Browser fallback cannot overwrite the original file.`);
      }
      setNotes((all) => sortVaultRecords(all.map((note) => note.path === record.path ? record : note)));
      setStatus("saved");
    } catch (error) { setStatus("error"); setMessage(error instanceof Error ? error.message : "Could not save this note."); }
  };

  const forgetHandle = async () => {
    try { await forgetRememberedHandle(); setRememberedName(""); setMessage("Forgot the remembered directory handle. This does not delete or modify any vault files."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not forget that handle."); }
  };

  const stateLabel = status === "loading" ? "Reading locally…" : status === "saving" ? "Saving…" : status === "dirty" ? "Unsaved changes" : status === "error" ? "Action failed" : status === "saved" ? (directory ? "Connected · local" : "File import · local") : "No folder connected";

  return <>
    <SiteHeader />
    <main className="page page-wide ov-page">
      <header className="ov-heading"><div><p className="eyebrow"><Icon name="note" size={13}/> LOCAL MARKDOWN WORKSPACE</p><h1 className="page-heading">Obsidian Vault</h1><p className="page-subtitle">Open a vault folder you choose, edit Markdown notes, and save them back locally. This browser app does not sync with Obsidian or upload your files.</p></div><span className={`ov-status ${status}`} role="status">{stateLabel}</span></header>
      <section className="ov-connect surface">
        <div className="ov-connect-copy"><span className="ov-connect-mark"><Icon name="folder" size={20}/></span><div><strong>{directory ? `Connected: ${directory.name}` : rememberedName ? `Remembered vault: ${rememberedName}` : "Choose a vault folder"}</strong><p>{supported ? "Folder access is limited to the directory you explicitly select and grant." : "This browser does not expose direct folder writing. You can still open selected Markdown files and download edited copies."}</p></div></div>
        <div className="ov-connect-actions">
          {rememberedName && !directory && <button type="button" className="btn" onClick={() => void reconnectRemembered()}>Reconnect {rememberedName}</button>}
          <button type="button" className="btn primary" onClick={() => void chooseDirectory()}>{supported ? directory ? "Choose another vault" : "Choose vault folder" : "Open Markdown files"}</button>
          <input ref={fallbackInput} type="file" accept=".md,.markdown,text/markdown,text/plain" multiple hidden onChange={(event) => void importFiles(event.target.files)} />
          <label className="ov-remember"><input type="checkbox" checked={rememberHandle} onChange={(event) => setRememberHandle(event.target.checked)} disabled={!supported}/> Remember this handle on this browser</label>
        </div>
        {rememberedName && <button type="button" className="ov-forget" onClick={() => void forgetHandle()}>Forget remembered handle</button>}
      </section>
      {!supported && <p className="ov-info">Direct folder editing is supported in Chromium-based browsers on HTTPS/localhost. Your fallback selections are read locally and exports are downloaded as new copies.</p>}
      {message && <p className={`ov-message ${status === "error" ? "error" : ""}`} role={status === "error" ? "alert" : "status"}>{message}</p>}

      <section className="ov-workspace">
        <aside className="ov-sidebar surface"><div className="ov-sidebar-head"><strong>Markdown files</strong><button type="button" className="icon-btn" onClick={createNote} disabled={!directory && !notes.length} aria-label="Create a new note" title="Create a new note"><Icon name="plus" size={15}/></button></div><label className="ov-search"><Icon name="search" size={14}/><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search paths…" aria-label="Search vault notes"/></label><div className="ov-note-list">{visibleNotes.map((note) => <button type="button" key={note.path} className={`ov-note ${note.path === selectedPath ? "active" : ""}`} onClick={() => selectNote(note)}><strong>{note.title}</strong><small>{note.path}</small></button>)}{!visibleNotes.length && <div className="ov-empty">{notes.length ? "No notes match this search." : "Connect a vault or open Markdown files to begin."}</div>}</div><small className="ov-count">{visibleNotes.length} of {notes.length} notes · folders and hidden metadata are skipped</small></aside>
        <section className="ov-editor surface">
          {current ? <>
            <div className="ov-editor-head"><div><strong>{current.path}</strong><small>{new TextEncoder().encode(draft).byteLength.toLocaleString()} bytes · Markdown</small></div><div className="ov-editor-actions"><button type="button" className={`btn ${preview ? "primary" : ""}`} onClick={() => setPreview((value) => !value)}>{preview ? "Edit" : "Preview"}</button><button type="button" className="btn primary" onClick={() => void saveNote()} disabled={status === "saving" || status === "loading"}>{directory ? "Save to vault" : "Download edited copy"}</button></div></div>
            {preview ? <article className="ov-preview" dangerouslySetInnerHTML={{ __html: previewHtml }}/> : <textarea className="ov-editor-text" value={draft} spellCheck={false} aria-label="Markdown note contents" onChange={(event) => { setDraft(event.target.value); setStatus("dirty"); }}/>}
          </> : <div className="ov-editor-empty"><Icon name="note" size={28}/><h2>Your vault, your files</h2><p>Connect a folder or open Markdown files. Only user-selected local content is read.</p></div>}
        </section>
      </section>
      <div className="ov-privacy"><Icon name="shield" size={14}/> No account, remote code, or network sync. Hidden Obsidian configuration and non-Markdown attachments are not read.</div>
    </main>
    <style jsx global>{CSS}</style>
  </>;
}

const CSS = `
.ov-page{max-width:1320px;padding-bottom:48px}.ov-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin:20px 0}.ov-heading h1{margin:0 0 9px}.ov-heading .page-subtitle{max-width:720px}.ov-status{display:inline-flex;align-items:center;gap:7px;flex:none;padding:8px 11px;border:1px solid var(--color-border);border-radius:999px;background:#ffffff08;color:var(--color-text-muted);font-size:10px}.ov-status.saved{color:#a1e5c1}.ov-status.error{color:#ffaaa5}.ov-connect{position:relative;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px 18px;margin-bottom:12px;border-radius:17px;background:linear-gradient(125deg,#6ad6bd14,#9e8cf316 45%,transparent),var(--color-surface)}.ov-connect-copy{display:flex;align-items:center;gap:13px}.ov-connect-mark{width:43px;height:43px;display:grid;place-items:center;flex:none;border-radius:13px;color:#a6f2df;background:#79e8ce18;border:1px solid #9af2df31}.ov-connect-copy strong{font-size:13px}.ov-connect-copy p{margin:5px 0 0;color:var(--color-text-muted);font-size:10px;line-height:1.5}.ov-connect-actions{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap}.ov-remember{display:inline-flex;align-items:center;gap:5px;color:var(--color-text-muted);font-size:9px}.ov-forget{position:absolute;right:18px;bottom:-22px;border:0;background:none;color:var(--color-text-subtle);font-size:9px;text-decoration:underline;cursor:pointer}.ov-info,.ov-message{padding:10px 13px;border:1px solid var(--color-border);border-radius:10px;color:var(--color-text-muted);font-size:10px;line-height:1.55}.ov-message.error{color:#ffaaa5;border-color:#ffaaa535}.ov-workspace{display:grid;grid-template-columns:minmax(235px,310px) minmax(0,1fr);gap:14px;margin-top:20px;min-height:600px}.ov-sidebar,.ov-editor{border-radius:17px;overflow:hidden}.ov-sidebar{display:flex;flex-direction:column;min-height:600px}.ov-sidebar-head,.ov-editor-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 15px;border-bottom:1px solid var(--color-border)}.ov-sidebar-head strong{font-size:12px}.ov-search{height:36px;display:flex;align-items:center;gap:7px;margin:11px;padding:0 10px;border:1px solid var(--color-border);border-radius:9px;color:var(--color-text-subtle)}.ov-search input{width:100%;border:0;outline:0;background:transparent;color:var(--color-text);font-size:10px}.ov-note-list{flex:1;min-height:350px;overflow:auto;padding:0 8px 10px}.ov-note{width:100%;display:flex;flex-direction:column;gap:5px;text-align:left;margin:2px 0;padding:10px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--color-text)}.ov-note:hover{background:#ffffff08}.ov-note.active{background:color-mix(in srgb,var(--accent,#8dcabd) 12%,transparent);border-color:color-mix(in srgb,var(--accent,#8dcabd) 26%,transparent)}.ov-note strong{font-size:10px}.ov-note small{color:var(--color-text-subtle);font-size:8px;overflow-wrap:anywhere}.ov-empty{padding:20px 10px;color:var(--color-text-subtle);font-size:10px;line-height:1.6}.ov-count{padding:10px 13px;border-top:1px solid var(--color-border);color:var(--color-text-subtle);font-size:8px;line-height:1.5}.ov-editor{display:flex;flex-direction:column;min-width:0}.ov-editor-head>div:first-child{display:flex;flex-direction:column;gap:5px;min-width:0}.ov-editor-head strong{font-size:11px;overflow-wrap:anywhere}.ov-editor-head small{color:var(--color-text-subtle);font-size:9px}.ov-editor-actions{display:flex;gap:7px;flex:none}.ov-editor-actions .btn{min-height:32px;padding:6px 10px;font-size:9px}.ov-editor-text{flex:1;width:100%;min-height:520px;resize:vertical;padding:19px;border:0;outline:0;background:linear-gradient(145deg,#ffffff04,transparent 30%),rgba(8,14,24,.16);color:var(--color-text);font:12px/1.8 ui-monospace,SFMono-Regular,monospace;tab-size:2}.ov-preview{flex:1;min-height:520px;overflow:auto;padding:22px;color:var(--color-text);font-size:13px;line-height:1.8}.ov-preview h1,.ov-preview h2,.ov-preview h3{line-height:1.2}.ov-preview a{color:var(--accent,#8dcabd)}.ov-preview pre,.ov-preview code{background:#0002;padding:3px 5px;border-radius:4px}.ov-editor-empty{flex:1;display:grid;align-content:center;justify-items:center;gap:9px;padding:45px;text-align:center;color:var(--color-text-muted)}.ov-editor-empty h2{margin:3px 0;color:var(--color-text);font-size:16px}.ov-editor-empty p{max-width:360px;font-size:10px;line-height:1.7}.ov-privacy{display:flex;align-items:center;gap:8px;margin-top:15px;color:var(--color-text-subtle);font-size:9px}.ov-privacy svg{color:#9de4ca}
@media(max-width:760px){.ov-heading{align-items:flex-start;flex-direction:column}.ov-connect{align-items:flex-start;flex-direction:column}.ov-connect-actions{justify-content:flex-start}.ov-workspace{grid-template-columns:1fr}.ov-sidebar{min-height:270px}.ov-note-list{min-height:100px;max-height:220px}.ov-editor{min-height:520px}.ov-editor-head{align-items:flex-start;flex-direction:column}.ov-editor-actions{width:100%}.ov-editor-actions .btn{flex:1}}
`;
