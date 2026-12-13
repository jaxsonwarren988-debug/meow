"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getNode, loadVfs, writeFileNode, saveVfs, type VfsNode } from "@/lib/virtual-fs";
import { listLocalMedia, removeLocalMedia, saveLocalMedia } from "@/lib/local-media";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

/* ---------------- PAINT ---------------- */
export function PaintApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState("#86efac");
  const [size, setSize] = useState(5);
  const { notify } = useGalaxy();

  const ctx = () => canvasRef.current?.getContext("2d");
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 960;
    canvas.height = 560;
    const c = canvas.getContext("2d");
    if (c) { c.fillStyle = "#0b0f19"; c.fillRect(0, 0, canvas.width, canvas.height); }
  }, []);

  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
  };
  const down = (e: React.PointerEvent) => { drawing.current = true; last.current = pos(e); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const c = ctx(); const p = pos(e);
    if (c && last.current) {
      c.strokeStyle = color; c.lineWidth = size; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(last.current.x, last.current.y); c.lineTo(p.x, p.y); c.stroke();
      last.current = p;
    }
  };
  const up = () => { drawing.current = false; last.current = null; };
  const clear = () => { const canvas = canvasRef.current; const c = canvas?.getContext("2d"); if (canvas && c) { c.fillStyle = "#0b0f19"; c.fillRect(0, 0, canvas.width, canvas.height); } };
  const save = () => {
    const url = canvasRef.current?.toDataURL("image/png");
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `omen-paint-${Date.now()}.png`;
    a.click();
    notify("Painting exported!");
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div><h1>Paint</h1><p className="page-subtitle">Native Omen canvas editor. Draw, then export a PNG.</p></div>
        </header>
        <div className="tool-row">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: 46, height: 38, border: "1px solid var(--line)", borderRadius: 9, background: "transparent", cursor: "pointer" }} aria-label="Brush color" />
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--muted)" }}>Size <input type="range" min="1" max="40" value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Brush size" style={{ width: 130 }} /> {size}px</label>
          <button type="button" className="btn" onClick={clear}><Icon name="rotateCcw" size={13} /> Clear</button>
          <button type="button" className="btn primary" onClick={save}><Icon name="download" size={13} /> Export PNG</button>
        </div>
        <div className="app-canvas-wrap">
          <canvas ref={canvasRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
        </div>
      </main>
    </>
  );
}

/* ---------------- TEXT EDITOR (VFS) ---------------- */
function walkFiles(node: VfsNode, path: string, out: string[]) {
  if (node.type === "file") out.push(path + node.name);
  else for (const [name, child] of Object.entries(node.children || {})) walkFiles(child, `${path}${name}/`, out);
}

export function EditorApp() {
  const { notify } = useGalaxy();
  const [files, setFiles] = useState<string[]>([]);
  const [current, setCurrent] = useState("/root/notes.txt");
  const [text, setText] = useState("");
  const [newName, setNewName] = useState("");
  const [dirty, setDirty] = useState(false);

  const refresh = useCallback(() => {
    const root = loadVfs();
    const out: string[] = [];
    walkFiles(root, "/", out);
    setFiles(out.filter((f) => /\.(txt|md|json|js|ts|css|html|sh|log|csv)$/i.test(f)));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      refresh();
      const node = getNode(loadVfs(), current);
      setText(node?.content || "");
      setDirty(false);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openFile = (f: string) => {
    const node = getNode(loadVfs(), f);
    setCurrent(f);
    setText(node?.content || "");
    setDirty(false);
  };

  const save = () => {
    const res = writeFileNode(loadVfs(), current, text, false);
    if (res.ok) { saveVfs(res.root); setDirty(false); refresh(); notify(`Saved ${current}`); }
    else notify(res.error);
  };

  const create = () => {
    const name = newName.trim();
    if (!name) return;
    const path = `/root/${name.replace(/^\/+/, "")}`;
    const res = writeFileNode(loadVfs(), path, "", false);
    if (res.ok) { saveVfs(res.root); refresh(); setCurrent(path); setText(""); setNewName(""); notify(`Created ${path}`); }
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-wide">
        <header className="compact-page-head">
          <div><h1>Text Editor</h1><p className="page-subtitle">Edit files in your sandboxed virtual filesystem. Saving writes to <code>/root</code> and syncs with Terminal &amp; Files.</p></div>
          <div className="head-stats">
            {dirty && <span className="chip turbo-chip">● Unsaved</span>}
            <button type="button" className="btn primary" onClick={save} disabled={!dirty}><Icon name="save" size={13} /> Save ({current})</button>
          </div>
        </header>
        <div className="editor-layout">
          <aside className="file-list" aria-label="Virtual files">
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <input className="text-input" style={{ minHeight: 30, fontSize: 11.5, flex: 1 }} placeholder="new-file.txt" value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="New file name" />
              <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} onClick={create} aria-label="Create file"><Icon name="plus" size={13} /></button>
            </div>
            {files.map((f) => (
              <button key={f} type="button" className={f === current ? "active" : ""} onClick={() => openFile(f)}>{f}</button>
            ))}
          </aside>
          <textarea className="editor-area" value={text} onChange={(e) => { setText(e.target.value); setDirty(true); }} aria-label={`Edit ${current}`} spellCheck={false} />
        </div>
      </main>
    </>
  );
}

/* ---------------- MEDIA PLAYER ---------------- */
export function MediaPlayerApp() {
  const { notify } = useGalaxy();
  const [src, setSrc] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [name, setName] = useState("");
  const [blobUrl, setBlobUrl] = useState("");

  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("video/") && !file.type.startsWith("audio/")) { notify("Choose a video or audio file."); return; }
    if (file.size > 500 * 1024 * 1024) { notify("Max 500 MB."); return; }
    try {
      await saveLocalMedia(file, file.type.startsWith("video/") ? "video" : "audio");
      const url = URL.createObjectURL(file);
      setBlobUrl(url);
      setSrc(url);
      setName(file.name);
      notify("Playing from your device (stored in IndexedDB).");
    } catch (err) { notify(err instanceof Error ? err.message : "Upload failed"); }
  };

  const loadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const u = new URL(urlInput.trim());
      if (u.protocol !== "https:") throw new Error();
      setSrc(u.href);
      setName(u.pathname.split("/").pop() || u.hostname);
    } catch { notify("Enter a valid HTTPS media URL."); }
  };

  const isAudio = /\.(mp3|wav|ogg|m4a)(\?|$)/i.test(name);

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div><h1>Media Player</h1><p className="page-subtitle">Play local videos/audio (saved to IndexedDB) or any HTTPS media URL.</p></div>
        </header>
        <div className="tool-row">
          <label className="btn upload-label"><Icon name="upload" size={14} /> Upload media<input type="file" accept="video/*,audio/*" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <form onSubmit={loadUrl} style={{ display: "flex", gap: 8, flex: 1, minWidth: 240 }}>
            <input className="text-input" placeholder="https://example.com/video.mp4" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} aria-label="Media URL" />
            <button type="submit" className="btn primary">Play</button>
          </form>
        </div>
        <div className="media-stage">
          {src ? (
            isAudio ? <audio src={src} controls autoPlay style={{ width: "min(520px,90%)" }} /> : <video src={src} controls autoPlay playsInline style={{ width: "100%" }} />
          ) : (
            <div className="empty-state" style={{ padding: 30 }}><Icon name="film" size={30} /><h3>Nothing playing</h3><p>Upload a file or paste a direct media URL above.</p></div>
          )}
        </div>
        {name && <p className="page-subtitle" style={{ fontSize: 12, marginTop: 10 }}>Now playing: <strong>{name}</strong></p>}
      </main>
    </>
  );
}

/* ---------------- IMAGE GALLERY ---------------- */
export function GalleryApp() {
  const { notify } = useGalaxy();
  const [images, setImages] = useState<Array<{ id: string; name: string; url: string }>>([]);
  const [viewing, setViewing] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const files = await listLocalMedia("image");
    setImages(
      files.map((f) => ({ id: f.id, name: f.name, url: URL.createObjectURL(f.blob) }))
    );
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void refresh(); }, 0);
    return () => {
      clearTimeout(t);
      setImages((prev) => { prev.forEach((p) => URL.revokeObjectURL(p.url)); return prev; });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 60 * 1024 * 1024) { notify("Max 60 MB per image."); continue; }
      await saveLocalMedia(file, "image");
    }
    await refresh();
    notify("Images added to gallery");
  };

  const remove = async (id: string) => {
    await removeLocalMedia(id);
    setImages((prev) => prev.filter((p) => p.id !== id));
    notify("Image removed");
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div><h1>Image Gallery</h1><p className="page-subtitle">Upload images — they persist in IndexedDB and can be set as wallpapers.</p></div>
          <label className="btn primary upload-label"><Icon name="upload" size={14} /> Upload images<input type="file" accept="image/*" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} /></label>
        </header>
        {images.length ? (
          <div className="gallery-grid">
            {images.map((img) => (
              <div key={img.id} style={{ position: "relative" }}>
                <img src={img.url} alt={img.name} onClick={() => setViewing(img.url)} />
                <button type="button" className="icon-btn" style={{ position: "absolute", top: 6, right: 6, width: 26, height: 26 }} onClick={() => void remove(img.id)} aria-label={`Delete ${img.name}`}><Icon name="trash" size={11} /></button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><Icon name="image" size={30} /><h3>Empty gallery</h3><p>Upload images to preview and reuse them as wallpapers.</p></div>
        )}
      </main>
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <img src={viewing} alt="Full view" style={{ maxWidth: "min(92vw,1100px)", maxHeight: "86vh", borderRadius: 14 }} />
        </div>
      )}
    </>
  );
}

/* shared export to silence unused import in some bundles */
export const NativeAppsNote = () => <span style={{ display: "none" }}><Link href="/os">desktop</Link></span>;
