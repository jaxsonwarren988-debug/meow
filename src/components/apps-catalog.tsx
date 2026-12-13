"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { STORE_APPS, STORE_CATEGORIES, type StoreApp, type StoreCategory } from "@/lib/app-store";
import { safeResource } from "@/lib/connections";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface UnifiedApp extends StoreApp {
  isCustom?: boolean;
  displayName: string;
  displayDesc: string;
  installed: boolean;
}

export function AppsCatalog() {
  const router = useRouter();
  const {
    state,
    addCustomApp,
    removeCustomApp,
    installStoreApp,
    uninstallStoreApp,
    renameApp,
    notify,
    logLaunch,
  } = useGalaxy();

  const [category, setCategory] = useState<StoreCategory>("All");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", url: "", description: "", genre: "Internet", icon: "", color: "#86efac" });
  const [formErr, setFormErr] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string; description: string; original: string } | null>(null);

  const installedIds = useMemo(() => new Set(state.installedStoreApps || []), [state.installedStoreApps]);
  const overrides = useMemo(() => state.customAppNames || {}, [state.customAppNames]);

  const allApps = useMemo<UnifiedApp[]>(() => {
    const storeList: UnifiedApp[] = STORE_APPS.map((app) => {
      const ov = overrides[app.id];
      return {
        ...app,
        displayName: ov?.name || app.name,
        displayDesc: ov?.description !== undefined ? ov.description : app.description,
        installed: Boolean(app.builtin || installedIds.has(app.id)),
      };
    });
    const customList: UnifiedApp[] = (state.customApps || []).map((c) => {
      const ov = overrides[c.id];
      return {
        id: c.id,
        name: c.name,
        url: c.url,
        category: "Productivity",
        menuCategory: (c.genre as StoreApp["menuCategory"]) || "Internet",
        description: c.description || c.url,
        image: c.icon,
        glyph: "globe",
        color: c.color || "#67e8f9",
        isCustom: true,
        tag: "Custom",
        displayName: ov?.name || c.name,
        displayDesc: ov?.description !== undefined ? ov.description : (c.description || c.url),
        installed: true,
      };
    });
    return [...customList, ...storeList];
  }, [installedIds, overrides, state.customApps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allApps.filter((app) => {
      if (category === "Installed" && !app.installed) return false;
      if (category !== "All" && category !== "Installed" && app.category !== category) return false;
      if (!q) return true;
      return `${app.displayName} ${app.name} ${app.displayDesc} ${app.category} ${app.tag || ""}`.toLowerCase().includes(q);
    });
  }, [allApps, category, query]);

  const installedCount = allApps.filter((a) => a.installed).length;

  const openApp = (app: UnifiedApp) => {
    logLaunch(app.displayName, app.url, "direct");
    if (app.url.startsWith("/pyrite")) {
      window.location.assign("/pyrite/");
      return;
    }
    if (app.url.startsWith("/") && !app.url.startsWith("//")) {
      router.push(app.url);
      return;
    }
    router.push(`/launch?resource=${encodeURIComponent(app.url)}&name=${encodeURIComponent(app.displayName)}`);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr("");
    const url = safeResource(form.url);
    const name = form.name.trim();
    if (!name || !url) {
      setFormErr("Enter a name and a valid http/https website URL.");
      return;
    }
    addCustomApp({
      name,
      url,
      description: form.description.trim() || new URL(url).hostname,
      genre: form.genre,
      icon: safeResource(form.icon) || undefined,
      color: form.color,
    });
    setForm({ name: "", url: "", description: "", genre: "Internet", icon: "", color: "#86efac" });
    setAddOpen(false);
    notify(`"${name}" added to your App Store & Menu!`);
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-wide">
        <header className="compact-page-head">
          <div>
            <h1>App Store</h1>
            <p className="page-subtitle">
              Install web apps straight into your Linux Mint Menu, rename anything, or add your own custom apps. ({installedCount} in Menu)
            </p>
          </div>
          <div className="wp-head-actions">
            <button type="button" className="btn primary" onClick={() => setAddOpen(true)}>
              <Icon name="plus" size={14} /> Add Custom App
            </button>
          </div>
        </header>

        <div className="clean-toolbar">
          <div className="cat-scroll" style={{ marginBottom: 0, paddingBottom: 2, flex: 1 }} role="tablist" aria-label="App categories">
            {STORE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`cat-chip ${category === cat ? "active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {cat === "Installed" ? `Installed (${installedCount})` : cat}
              </button>
            ))}
          </div>
          <label className="search-box compact-search">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${allApps.length} apps…`}
              aria-label="Search App Store"
            />
          </label>
        </div>

        <div className="store-grid" role="list">
          {filtered.map((app) => (
            <article key={app.id} className={`store-card surface ${app.installed ? "is-installed" : ""}`} role="listitem">
              <div className="store-card-top">
                <div className="store-icon-wrap" style={{ background: `color-mix(in srgb, ${app.color} 18%, rgba(15,23,42,.8))`, borderColor: `color-mix(in srgb, ${app.color} 42%, transparent)`, color: app.color }}>
                  {app.image ? (
                    <img
                      src={app.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                  ) : (
                    <Icon name={app.glyph} size={22} />
                  )}
                </div>
                <div className="store-meta">
                  <div className="store-title-row">
                    <h3>{app.displayName}</h3>
                    {app.tag && <span className="store-tag">{app.tag}</span>}
                  </div>
                  <small>{app.category}</small>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 28, height: 28 }}
                  title={`Rename ${app.displayName}`}
                  aria-label={`Rename ${app.displayName}`}
                  onClick={() => setRenaming({ id: app.id, name: app.displayName, description: app.displayDesc, original: app.name })}
                >
                  <Icon name="edit" size={12} />
                </button>
              </div>

              <p className="store-desc">{app.displayDesc}</p>

              <div className="store-actions">
                {app.builtin ? (
                  <button type="button" className="btn primary" onClick={() => openApp(app)}>
                    Open <Icon name="arrowUpRight" size={13} />
                  </button>
                ) : app.isCustom ? (
                  <>
                    <button type="button" className="btn primary" onClick={() => openApp(app)}>Open</button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => { removeCustomApp(app.id); notify(`Removed "${app.displayName}"`); }}
                    >
                      Remove
                    </button>
                  </>
                ) : app.installed ? (
                  <>
                    <button type="button" className="btn primary" onClick={() => openApp(app)}>Open</button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => { uninstallStoreApp(app.id); notify(`Removed "${app.displayName}" from Menu`); }}
                    >
                      Uninstall
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => { installStoreApp(app.id); notify(`Installed "${app.displayName}" to Menu!`); }}
                    >
                      <Icon name="plus" size={13} /> Install
                    </button>
                    <button type="button" className="btn" onClick={() => openApp(app)}>Open</button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>

        {!filtered.length && (
          <div className="empty-state">
            <Icon name="search" size={28} />
            <h3>No apps found</h3>
            <p>Try a different search or click <strong>Add Custom App</strong> to add any website to your Menu.</p>
          </div>
        )}
      </main>

      {/* Add Custom App Modal */}
      {addOpen && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setAddOpen(false); }}>
          <form className="modal-card" onSubmit={handleCreateCustom}>
            <h2>Add Custom App</h2>
            <label className="modal-field">
              <span>App Name</span>
              <input className="modal-input" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My App" required />
            </label>
            <label className="modal-field">
              <span>Website URL</span>
              <input className="modal-input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com" required />
            </label>
            <label className="modal-field">
              <span>Menu Category</span>
              <select className="modal-input" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
                {["Internet", "Media", "Games", "Accessories", "System", "Preferences", "Custom"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="modal-field">
              <span>Description (optional)</span>
              <input className="modal-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description for the Menu" />
            </label>
            <label className="modal-field">
              <span>Icon Image URL (optional)</span>
              <input className="modal-input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="https://example.com/icon.png" />
            </label>
            <label className="modal-field">
              <span>Badge Color</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ width: 42, height: 34, border: 0, background: "transparent", cursor: "pointer" }} />
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{form.color}</span>
              </div>
            </label>
            {formErr && <p className="modal-error" role="alert">{formErr}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" className="btn primary">Add to Menu</button>
            </div>
          </form>
        </div>
      )}

      {/* Rename App Modal */}
      {renaming && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setRenaming(null); }}>
          <form
            className="modal-card"
            onSubmit={(e) => {
              e.preventDefault();
              renameApp(renaming.id, { name: renaming.name.trim() || renaming.original, description: renaming.description.trim() });
              notify(`Renamed to "${renaming.name.trim() || renaming.original}"`);
              setRenaming(null);
            }}
          >
            <h2>Rename App</h2>
            <label className="modal-field">
              <span>Display Name (default: {renaming.original})</span>
              <input className="modal-input" autoFocus value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} required />
            </label>
            <label className="modal-field">
              <span>Description</span>
              <input className="modal-input" value={renaming.description} onChange={(e) => setRenaming({ ...renaming, description: e.target.value })} />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => { renameApp(renaming.id, null); notify("Restored default name"); setRenaming(null); }}>Reset</button>
              <button type="button" className="btn" onClick={() => setRenaming(null)}>Cancel</button>
              <button type="submit" className="btn primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
