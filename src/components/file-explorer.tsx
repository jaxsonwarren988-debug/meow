"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  copyOrMoveNode,
  countNodes,
  getNode,
  loadVfs,
  mkdirNode,
  nodeSize,
  removeNode,
  resetVfs,
  resolvePath,
  saveVfs,
  subscribeVfs,
  writeFileNode,
  type VfsNode,
} from "@/lib/virtual-fs";
import { useGalaxy } from "./galaxy-provider";
import { Icon, type IconName } from "./icons";
import { SiteHeader } from "./site-header";

const PLACES: Array<{ label: string; path: string; icon: IconName }> = [
  { label: "Home (~)", path: "/root", icon: "home" },
  { label: "Documents", path: "/root/Documents", icon: "note" },
  { label: "Projects", path: "/root/Projects", icon: "code" },
  { label: "Scripts", path: "/root/scripts", icon: "terminal" },
  { label: "Pictures", path: "/root/Pictures", icon: "image" },
  { label: "System (/etc)", path: "/etc", icon: "sliders" },
  { label: "Logs (/var/log)", path: "/var/log", icon: "info" },
  { label: "Scratch (/tmp)", path: "/tmp", icon: "layers" },
  { label: "Root (/)", path: "/", icon: "database" },
];

export function FileExplorer() {
  const { notify } = useGalaxy();
  const [vfs, setVfs] = useState<VfsNode>(() => ({ name: "/", type: "dir", children: {}, mode: "drwxr-xr-x", owner: "root", group: "root", mtime: 0 }));
  const [cwd, setCwd] = useState("/root");
  const [query, setQuery] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [editing, setEditing] = useState<{ path: string; name: string; content: string; original: string } | null>(null);
  const [creating, setCreating] = useState<"file" | "dir" | null>(null);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState<{ path: string; oldName: string; nextName: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setVfs(loadVfs()), 0);
    const unsub = subscribeVfs(setVfs);
    return () => { clearTimeout(t); unsub(); };
  }, []);

  const currentDir = useMemo(() => getNode(vfs, cwd), [vfs, cwd]);
  const stats = useMemo(() => countNodes(vfs), [vfs]);

  const entries = useMemo(() => {
    if (!currentDir || currentDir.type !== "dir") return [];
    const q = query.trim().toLowerCase();
    return Object.values(currentDir.children || {})
      .filter((n) => (showHidden || !n.name.startsWith(".")) && (!q || n.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.type !== b.type ? (a.type === "dir" ? -1 : 1) : a.name.localeCompare(b.name)));
  }, [currentDir, query, showHidden]);

  const breadcrumbs = useMemo(() => {
    if (cwd === "/") return [{ label: "/", path: "/" }];
    const parts = cwd.slice(1).split("/");
    return [
      { label: "/", path: "/" },
      ...parts.map((part, i) => ({ label: part, path: "/" + parts.slice(0, i + 1).join("/") })),
    ];
  }, [cwd]);

  const commit = (next: VfsNode) => {
    setVfs(next);
    saveVfs(next);
  };

  const openEntry = (entry: VfsNode) => {
    const abs = resolvePath(cwd, entry.name);
    if (entry.type === "dir") {
      setCwd(abs);
      setQuery("");
    } else {
      const content = entry.content || "";
      setEditing({ path: abs, name: entry.name, content, original: content });
    }
  };

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = newName.trim().replace(/[\\/]/g, "");
    if (!clean || !creating) return;
    const abs = resolvePath(cwd, clean);
    const res = creating === "dir" ? mkdirNode(vfs, abs, false) : writeFileNode(vfs, abs, "", false);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    commit(res.root);
    setCreating(null);
    setNewName("");
    notify(creating === "dir" ? `Folder '${clean}' created` : `File '${clean}' created`);
    if (creating === "file") {
      setEditing({ path: abs, name: clean, content: "", original: "" });
    }
  };

  const handleRename = (event: React.FormEvent) => {
    event.preventDefault();
    if (!renaming) return;
    const clean = renaming.nextName.trim().replace(/[\\/]/g, "");
    if (!clean || clean === renaming.oldName) { setRenaming(null); return; }
    const dst = resolvePath(cwd, clean);
    const res = copyOrMoveNode(vfs, renaming.path, dst, true, true);
    if (!res.ok) { notify(res.error); return; }
    commit(res.root);
    setRenaming(null);
    notify(`Renamed to ${clean}`);
  };

  const handleDelete = (entry: VfsNode) => {
    const abs = resolvePath(cwd, entry.name);
    const res = removeNode(vfs, abs, true, false);
    if (!res.ok) { notify(res.error); return; }
    commit(res.root);
    if (editing?.path === abs) setEditing(null);
    notify(`Deleted ${entry.name}`);
  };

  const saveEdit = () => {
    if (!editing) return;
    const res = writeFileNode(vfs, editing.path, editing.content, false);
    if (!res.ok) { notify(res.error); return; }
    commit(res.root);
    setEditing({ ...editing, original: editing.content });
    notify(`Saved ${editing.name}`);
  };

  const downloadFile = (entry: VfsNode) => {
    const blob = new Blob([entry.content || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = entry.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const uploadTextFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 512 * 1024) {
      notify("Sandbox text uploads are limited to 512 KB.");
      return;
    }
    const text = await file.text();
    const abs = resolvePath(cwd, file.name);
    const res = writeFileNode(vfs, abs, text, false);
    if (!res.ok) { notify(res.error); return; }
    commit(res.root);
    notify(`Imported ${file.name} into virtual FS`);
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-wide files-page">
        <div className="files-shell surface">
          <aside className="files-sidebar" aria-label="Pinned folders">
            <div className="files-sidebar-head">
              <Icon name="folder" size={18} />
              <strong>Files</strong>
              <span className="sandbox-mini">VFS</span>
            </div>
            <nav className="files-places">
              {PLACES.map((place) => (
                <button
                  key={place.path}
                  type="button"
                  className={cwd === place.path ? "active" : ""}
                  onClick={() => { setCwd(place.path); setQuery(""); }}
                >
                  <Icon name={place.icon} size={15} />
                  <span>{place.label}</span>
                </button>
              ))}
            </nav>
            <div className="files-sidebar-foot">
              <div><Icon name="shield" size={12} /> Synced with Terminal</div>
              <small>{stats.files} files · {stats.dirs} dirs · {(stats.bytes / 1024).toFixed(1)} KB</small>
              <Link className="btn" href="/terminal" style={{ marginTop: 8, width: "100%", minHeight: 34, fontSize: 11.5 }}>
                <Icon name="terminal" size={13} /> Open Terminal
              </Link>
            </div>
          </aside>

          <section className="files-main" aria-label="Directory contents">
            <header className="files-toolbar">
              <div className="files-breadcrumbs" role="navigation" aria-label="Path">
                <button
                  type="button"
                  className="icon-btn"
                  disabled={cwd === "/"}
                  onClick={() => setCwd(resolvePath(cwd, ".."))}
                  aria-label="Go up one folder"
                  title="Parent folder"
                >
                  <Icon name="left" size={15} />
                </button>
                {breadcrumbs.map((b, i) => (
                  <span key={b.path} className="crumb-wrap">
                    {i > 1 && <span className="crumb-sep">/</span>}
                    <button type="button" className={`crumb-btn ${i === breadcrumbs.length - 1 ? "current" : ""}`} onClick={() => setCwd(b.path)}>
                      {b.label}
                    </button>
                  </span>
                ))}
              </div>
              <div className="files-actions">
                <label className="search-box files-search">
                  <Icon name="search" size={14} />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter folder…" aria-label="Filter files" />
                </label>
                <button type="button" className="btn" onClick={() => { setCreating("file"); setNewName(""); }}>
                  <Icon name="filePlus" size={14} /> New file
                </button>
                <button type="button" className="btn" onClick={() => { setCreating("dir"); setNewName(""); }}>
                  <Icon name="folderPlus" size={14} /> New folder
                </button>
                <label className="btn" title="Import text file into virtual FS">
                  <Icon name="upload" size={14} /> Import
                  <input type="file" accept=".txt,.md,.json,.js,.ts,.css,.html,.sh,.csv,.log,text/*" hidden onChange={(e) => { void uploadTextFile(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <button
                  type="button"
                  className={`icon-btn ${showHidden ? "active" : ""}`}
                  onClick={() => setShowHidden((v) => !v)}
                  title={showHidden ? "Hide dotfiles" : "Show hidden dotfiles"}
                  aria-label="Toggle hidden files"
                >
                  <Icon name={showHidden ? "eye" : "eyeOff"} size={15} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setView((v) => (v === "grid" ? "list" : "grid"))}
                  title={view === "grid" ? "List view" : "Grid view"}
                  aria-label="Toggle view mode"
                >
                  <Icon name={view === "grid" ? "menu" : "grid"} size={15} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => { commit(resetVfs()); setCwd("/root"); setEditing(null); notify("Virtual FS reset to defaults"); }}
                  title="Reset virtual filesystem"
                  aria-label="Reset virtual filesystem"
                >
                  <Icon name="rotateCcw" size={14} />
                </button>
              </div>
            </header>

            <div className={`files-items ${view}`}>
              {entries.map((entry) => (
                <article key={entry.name} className={`file-item ${entry.type}`}>
                  <button type="button" className="file-open-btn" onClick={() => openEntry(entry)}>
                    <span className={`file-glyph ${entry.type}`}>
                      <Icon name={entry.type === "dir" ? "folder" : entry.name.endsWith(".sh") ? "terminal" : entry.name.endsWith(".json") ? "code" : "file"} size={view === "grid" ? 28 : 18} />
                    </span>
                    <span className="file-meta">
                      <strong>{entry.name}</strong>
                      <small>{entry.type === "dir" ? `${Object.keys(entry.children || {}).length} items` : `${nodeSize(entry)} B · ${entry.mode}`}</small>
                    </span>
                  </button>
                  <div className="file-row-actions">
                    {entry.type === "file" && (
                      <button type="button" className="icon-btn" onClick={() => downloadFile(entry)} title="Download to device" aria-label={`Download ${entry.name}`}>
                        <Icon name="download" size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setRenaming({ path: resolvePath(cwd, entry.name), oldName: entry.name, nextName: entry.name })}
                      title="Rename"
                      aria-label={`Rename ${entry.name}`}
                    >
                      <Icon name="edit" size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleDelete(entry)}
                      title="Delete"
                      aria-label={`Delete ${entry.name}`}
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </article>
              ))}
              {!entries.length && (
                <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
                  <Icon name="folder" size={30} />
                  <h3>Empty folder</h3>
                  <p>Create a file here or run <code>echo &quot;hello&quot; &gt; file.txt</code> inside the Linux Terminal.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {creating && (
          <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setCreating(null); }}>
            <form className="modal-card" onSubmit={handleCreate}>
              <h2>{creating === "dir" ? "New folder" : "New file"}</h2>
              <label className="modal-field">
                <span>Name inside {cwd}</span>
                <input className="modal-input" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={creating === "dir" ? "projects" : "notes.txt"} required />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setCreating(null)}>Cancel</button>
                <button type="submit" className="btn primary">Create</button>
              </div>
            </form>
          </div>
        )}

        {renaming && (
          <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setRenaming(null); }}>
            <form className="modal-card" onSubmit={handleRename}>
              <h2>Rename</h2>
              <label className="modal-field">
                <span>New name</span>
                <input className="modal-input" autoFocus value={renaming.nextName} onChange={(e) => setRenaming({ ...renaming, nextName: e.target.value })} required />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setRenaming(null)}>Cancel</button>
                <button type="submit" className="btn primary">Rename</button>
              </div>
            </form>
          </div>
        )}

        {editing && (
          <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
            <div className="modal-card editor-modal" role="dialog" aria-modal="true" aria-label={`Edit ${editing.name}`}>
              <div className="editor-modal-head">
                <div>
                  <h2>{editing.name} {editing.content !== editing.original ? "●" : ""}</h2>
                  <small>{editing.path} · Virtual Sandbox File</small>
                </div>
                <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close editor">
                  <Icon name="close" size={16} />
                </button>
              </div>
              <textarea
                className="code-output editor-modal-area"
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveEdit(); } }}
                spellCheck={false}
              />
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setEditing(null)}>Close</button>
                <button type="button" className="btn primary" onClick={saveEdit}><Icon name="save" size={14} /> Save file</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
