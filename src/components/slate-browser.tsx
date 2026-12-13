"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeUrl, searchUrl, titleFromUrl, SEARCH_ENGINES } from "@/lib/data";
import type { SearchEngine } from "@/lib/types";
import { safeResource, internalAppUrl } from "@/lib/connections";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";

interface BrowserTab { id: number; url: string | null; title: string; history: string[]; index: number; reload?: number; blocked?: string; forceEmbed?: boolean }
const shortcuts = [
  { name: "YouTube", url: "https://youtube.com", domain: "youtube.com", color: "#ff0033" },
  { name: "Discord", url: "https://discord.com/app", domain: "discord.com", color: "#5865f2" },
  { name: "Reddit", url: "https://reddit.com", domain: "reddit.com", color: "#ff4500" },
  { name: "GeForce NOW", url: "https://play.geforcenow.com/mall/", domain: "geforcenow.com", color: "#76b900" },
  { name: "GitHub", url: "https://github.com", domain: "github.com", color: "#e6edf3" },
  { name: "Twitch", url: "https://twitch.tv", domain: "twitch.tv", color: "#9146ff" },
];

function favicon(domain: string) { return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`; }

export function SlateBrowser({ preview = false }: { preview?: boolean }) {
  const { state, update, addBookmark, removeBookmark, notify, logLaunch } = useGalaxy();
  const [tabs, setTabs] = useState<BrowserTab[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [menu, setMenu] = useState<"settings" | "bookmarks" | "extensions" | null>(null);
  const [bookmarkForm, setBookmarkForm] = useState(false);
  const [bookmarkDraft, setBookmarkDraft] = useState({ title: "", url: "" });
  const [inspect, setInspect] = useState(false);
  const [slow, setSlow] = useState(false);
  const [clock, setClock] = useState("");
  const addressRef = useRef<HTMLInputElement>(null);

  const newTab = useCallback(() => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setTabs((current) => [...current, { id, url: null, title: "New Tab", history: [], index: -1 }]);
    setActiveId(id); setAddress(""); setMenu(null);
  }, []);

  useEffect(() => {
    if (preview) return;
    const timer = setTimeout(() => {
      const id = Date.now();
      setTabs([{ id, url: null, title: "New Tab", history: [], index: -1 }]); setActiveId(id); setAddress("");
    }, 0);
    return () => clearTimeout(timer);
  }, [preview]);
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !state.appearance.clock24 }));
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => { clearTimeout(initial); clearInterval(timer); };
  }, [state.appearance.clock24]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t") { e.preventDefault(); newTab(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") { e.preventDefault(); addressRef.current?.focus(); addressRef.current?.select(); }
      if (e.key === "Escape") { setMenu(null); setBookmarkForm(false); setInspect(false); }
    };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  }, [newTab]);

  const active = useMemo(() => tabs.find((tab) => tab.id === activeId) || tabs[0], [tabs, activeId]);

  // Watchdog: if a page iframe hasn't signaled anything in 10s, surface a helpful note (no blank white screen)
  useEffect(() => {
    const key = `${active?.id}|${active?.url}|${active?.reload}`;
    if (!active?.url || active.blocked) return;
    const t = setTimeout(() => setSlow(true), 10000);
    const reset = setTimeout(() => setSlow(false), 0);
    return () => { clearTimeout(t); clearTimeout(reset); };
  }, [active?.id, active?.url, active?.reload]);
  const selectTab = (id: number) => {
    const tab = tabs.find((item) => item.id === id);
    setActiveId(id); setAddress(tab?.url || "");
  };

  const navigate = (raw: string) => {
    if (!active || !raw.trim()) return;
    const value = raw.trim();
    const looksLikeUrl = /^https?:\/\//i.test(value) || /^localhost(:\d+)?/.test(value) || /^[\w-]+(\.[\w-]+)+(\/[^\s]*)?$/.test(value);
    const local = internalAppUrl(value, location.origin);
    const url = local ? new URL(local, location.origin).href : looksLikeUrl ? safeResource(value) : searchUrl(value, state.searchEngine);
    if (!url) { notify("Please enter a valid http or https address."); return; }
    const target = new URL(url);
    if (target.origin === location.origin && ["/", "/os", "/slate", "/launch"].includes(target.pathname)) { notify("Open Galaxy's desktop apps from the dock to avoid nested browser windows."); return; }
    const tabId = active.id;
    const isSameOrigin = target.origin === location.origin;
    setTabs((current) => current.map((tab) => {
      if (tab.id !== tabId) return tab;
      const history = [...tab.history.slice(0, tab.index + 1), url];
      return { ...tab, url, title: titleFromUrl(url), history, index: history.length - 1, blocked: undefined, forceEmbed: false };
    }));
    setAddress(url); setMenu(null); addressRef.current?.blur(); logLaunch("Slate Browser", url, "direct");
    if (!isSameOrigin) {
      fetch(`/api/embed-check?url=${encodeURIComponent(url)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d && d.embeddable === false) {
            setTabs((cur) => cur.map((t) => (t.id === tabId && t.url === url ? { ...t, blocked: d.reason || "This site blocks iframe embedding." } : t)));
          }
        })
        .catch(() => {});
    }
  };
  const goHistory = (direction: -1 | 1) => {
    if (!active) return;
    const index = active.index + direction;
    if (index < 0 || index >= active.history.length) return;
    const url = active.history[index];
    setTabs((current) => current.map((tab) => tab.id === active.id ? { ...tab, url, title: titleFromUrl(url), index } : tab));
    setAddress(url);
  };
  const closeTab = (id: number) => {
    const index = tabs.findIndex((tab) => tab.id === id);
    const next = tabs.filter((tab) => tab.id !== id);
    if (!next.length) {
      const id = (tabs[0]?.id || 0) + 1; setTabs([{ id, url: null, title: "New Tab", history: [], index: -1 }]); setActiveId(id); setAddress(""); return;
    }
    setTabs(next);
    if (activeId === id) {
      const target = next[Math.max(0, index - 1)] || next[0] || null;
      setActiveId(target?.id || null); setAddress(target?.url || "");
    }
  };
  const saveBookmark = (event: React.FormEvent) => {
    event.preventDefault();
    if (!bookmarkDraft.title.trim() || !normalizeUrl(bookmarkDraft.url)) return;
    addBookmark({ title: bookmarkDraft.title.trim(), url: normalizeUrl(bookmarkDraft.url), lethe: state.proxy });
    setBookmarkDraft({ title: "", url: "" }); setBookmarkForm(false); notify("Bookmark saved");
  };
  const quickBookmark = () => {
    if (!active?.url) return;
    if (state.bookmarks.some((b) => b.url === active.url)) { notify("This page is already bookmarked"); return; }
    addBookmark({ title: active.title, url: active.url, lethe: state.proxy }); notify("Bookmark saved");
  };
  const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); setMenu(null); };
  const greeting = useMemo(() => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }, []);

  const home = (
    <div className="browser-home"><div className="browser-home-inner"><h1 className="browser-brand">Galaxy<span className="browser-version">× Lumen</span></h1><p className="browser-greeting">{greeting} · {clock}</p><form className="browser-home-search" onSubmit={(e) => { e.preventDefault(); navigate(address); }}><Icon name="search" size={19}/><input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Search the universe" aria-label="Search"/><button type="submit" style={{border:0,background:"transparent",color:"inherit",display:"grid",placeItems:"center"}}><Icon name="arrowUpRight" size={18}/></button></form><div className="browser-shortcuts">{shortcuts.map((shortcut) => <button key={shortcut.name} className="browser-shortcut" onClick={() => navigate(shortcut.url)}><img src={favicon(shortcut.domain)} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }}/><span>{shortcut.name}</span></button>)}</div></div></div>
  );

  if (preview) return <div className="browser">{home}</div>;

  return (
    <div className="browser">
      <div className="browser-tabs">
        {tabs.map((tab) => <div key={tab.id} className={`browser-tab ${active?.id === tab.id ? "active" : ""}`} onClick={() => selectTab(tab.id)} onContextMenu={(e) => { e.preventDefault(); closeTab(tab.id); }} onAuxClick={(e) => { if (e.button === 1) closeTab(tab.id); }}><img src={tab.url ? favicon((() => { try { return new URL(tab.url).hostname; } catch { return ""; } })()) : "/assets/icons/earth.png"} alt="" style={{width:14,height:14,objectFit:"contain"}} onError={(e) => { e.currentTarget.src = "/assets/icons/earth.png"; }}/><span className="tab-label">{tab.title}</span><button className="tab-close" onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }} title="Close tab"><Icon name="close" size={12}/></button></div>)}
        <button className="browser-newtab" onClick={newTab} title="New tab (Ctrl+T)"><Icon name="plus" size={17}/></button>
      </div>
      <div className="browser-toolbar">
        <div className="browser-nav"><button className="icon-btn" onClick={() => goHistory(-1)} disabled={!active || active.index <= 0} title="Back"><Icon name="left" size={17}/></button><button className="icon-btn" onClick={() => goHistory(1)} disabled={!active || active.index >= active.history.length - 1} title="Forward"><Icon name="right" size={17}/></button><button className="icon-btn" onClick={() => setTabs((current) => current.map((tab) => tab.id === active?.id ? { ...tab, reload: (tab.reload || 0) + 1 } : tab))} disabled={!active?.url} title="Reload"><Icon name="reload" size={16}/></button></div>
        <form className="browser-address" onSubmit={(e) => { e.preventDefault(); navigate(address); }}><Icon name={active?.url ? "globe" : "search"} size={15}/><input ref={addressRef} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Search or enter address" aria-label="Address bar" spellCheck={false}/><button type="button" onClick={quickBookmark} title="Bookmark this page"><Icon name="star" size={16}/></button></form>
        <div className="browser-actions"><button className={`icon-btn ${menu === "extensions" ? "active" : ""}`} onClick={() => setMenu(menu === "extensions" ? null : "extensions")} title="Popup controls"><Icon name="puzzle" size={17}/></button><button className={`icon-btn ${state.bookmarks.some((b) => b.url === active?.url) ? "active" : ""}`} onClick={() => setMenu(menu === "bookmarks" ? null : "bookmarks")} title="Bookmarks"><Icon name="book" size={17}/></button><button className={`icon-btn ${menu === "settings" ? "active" : ""}`} onClick={() => setMenu(menu === "settings" ? null : "settings")} title="Browser settings"><Icon name="more" size={18}/></button></div>
      </div>
      <div className="browser-content">
        {active?.url ? (
          active.blocked && !active.forceEmbed ? (
            <div className="embed-fallback-stage">
              <div className="embed-fallback-card surface">
                <img src={favicon(new URL(active.url).hostname)} alt="" width={48} height={48} style={{ borderRadius: 12 }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                <h2>{active.title}</h2>
                <p>{active.blocked}</p>
                <small>Open directly in a browser tab or popup window for the fastest, full-featured experience (no white screen).</small>
                <div className="embed-fallback-actions">
                  <a className="btn primary" href={active.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> Open in New Tab</a>
                  <button type="button" className="btn" onClick={() => setTabs((cur) => cur.map((t) => (t.id === active.id ? { ...t, forceEmbed: true } : t)))}>Try embed anyway</button>
                  <button type="button" className="btn" onClick={() => setTabs((cur) => cur.map((t) => (t.id === active.id ? { ...t, url: null, title: "New Tab", blocked: undefined } : t)))}>Home</button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <iframe
                key={`${active.id}-${active.reload || 0}`}
                className="browser-frame"
                src={active.url}
                title={active.title}
                allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write"
                sandbox={active.url.startsWith(typeof window !== "undefined" ? window.location.origin : "") ? undefined : `allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-presentation${state.popupInterceptor ? "" : " allow-popups allow-popups-to-escape-sandbox"}`}
              />
              {slow && (
                <div className="viewer-note"><Icon name="info" size={15}/><span>Site slow to load? It may block embedded browsing.</span><a className="btn" style={{minHeight:28,padding:"4px 10px"}} href={active.url} target="_blank" rel="noopener noreferrer">Open externally</a></div>
              )}
            </>
          )
        ) : home}
      </div>
      <div className="bookmark-bar">{state.bookmarks.length ? state.bookmarks.map((bookmark) => <button key={bookmark.id} className="bookmark" onClick={() => navigate(bookmark.url)} onContextMenu={(e) => { e.preventDefault(); removeBookmark(bookmark.id); notify("Bookmark removed"); }} title="Right-click to remove"><Icon name="globe" size={11}/>{bookmark.title}</button>) : <span style={{fontSize:10,color:"var(--color-text-subtle)",paddingLeft:5}}>Right-click a bookmark to remove it</span>}</div>
      {menu && <><div className="browser-overlay" onClick={() => setMenu(null)}/><div className="browser-dropdown">
        {menu === "settings" && <><h3>Browser Settings</h3><p className="studio-fineprint" style={{margin:"0 0 15px"}}>Direct connection. Sites that block embedding can be opened in a browser tab.</p><div className="field"><label>Search engine</label><select value={state.searchEngine} onChange={(e) => update({ searchEngine: e.target.value as SearchEngine })}>{Object.keys(SEARCH_ENGINES).map((engine) => <option key={engine} value={engine}>{engine === "default" ? "Default" : engine}</option>)}</select></div><button className="btn" onClick={fullscreen}><Icon name="fullscreen" size={14}/> Full screen</button><button className="btn" onClick={() => { setInspect(!inspect); setMenu(null); }}><Icon name="code" size={14}/> Inspect</button></>}
        {menu === "bookmarks" && <><h3>Bookmarks</h3><button className="btn" onClick={() => { setBookmarkForm(true); setBookmarkDraft({ title: active?.title || "", url: active?.url || "" }); setMenu(null); }}><Icon name="plus" size={14}/> Add bookmark</button><div style={{display:"grid",gap:5,marginTop:10}}>{state.bookmarks.map((bookmark) => <div key={bookmark.id} style={{display:"flex",gap:5}}><button className="bookmark" style={{flex:1}} onClick={() => { navigate(bookmark.url); setMenu(null); }}>{bookmark.title}</button><button className="icon-btn" style={{width:26,height:26}} onClick={() => removeBookmark(bookmark.id)} title="Remove"><Icon name="close" size={12}/></button></div>)}{!state.bookmarks.length && <p style={{color:"var(--color-text-subtle)",fontSize:12}}>No bookmarks yet.</p>}</div></>}
        {menu === "extensions" && <><h3>Popup controls</h3><div className="settings-row" style={{padding:0,border:0}}><div><h3 style={{fontSize:13}}>Block popups</h3><p style={{fontSize:11}}>Stop embedded pages from opening new browser tabs.</p></div><button className={`toggle ${state.popupInterceptor ? "on" : ""}`} onClick={() => update({ popupInterceptor: !state.popupInterceptor })} role="switch" aria-checked={state.popupInterceptor} aria-label="Block popups"/></div></>}
      </div></>}
      {bookmarkForm && <div className="modal-overlay"><form className="modal-card" onSubmit={saveBookmark}><h2>Add bookmark</h2><label className="modal-field"><span>Name</span><input className="modal-input" value={bookmarkDraft.title} onChange={(e) => setBookmarkDraft({...bookmarkDraft,title:e.target.value})} required/></label><label className="modal-field"><span>URL</span><input className="modal-input" value={bookmarkDraft.url} onChange={(e) => setBookmarkDraft({...bookmarkDraft,url:e.target.value})} required/></label><div className="modal-actions"><button type="button" className="btn" onClick={() => setBookmarkForm(false)}>Cancel</button><button className="btn primary" type="submit">Save</button></div></form></div>}
      {inspect && <div style={{position:"fixed",left:0,right:0,bottom:30,height:210,zIndex:13000,background:"#0b0c0f",borderTop:"1px solid var(--color-border)",padding:14,overflow:"auto"}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}><strong style={{fontSize:12}}>Slate Inspector</strong><button className="icon-btn" style={{width:25,height:25}} onClick={() => setInspect(false)}><Icon name="close" size={12}/></button></div><pre className="code-output" style={{minHeight:130}}>{JSON.stringify({ activeTab: active?.title, url: active?.url, connection: "direct", popupBlocking: state.popupInterceptor, searchEngine: state.searchEngine, bookmarks: state.bookmarks.length }, null, 2)}</pre></div>}
    </div>
  );
}
