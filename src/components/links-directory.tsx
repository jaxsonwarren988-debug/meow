"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LINKS } from "@/lib/data";
import type { LinkItem } from "@/lib/types";
import { SiteHeader } from "./site-header";
import { Icon } from "./icons";

export function LinksDirectory() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<(LinkItem & { category: string }) | null>(null);
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LINKS.map((category) => ({ ...category, links: !q || category.name.toLowerCase().includes(q) ? category.links : category.links.filter((link) => link.title.toLowerCase().includes(q) || link.url.toLowerCase().includes(q)) })).filter((category) => category.links.length > 0);
  }, [query]);

  useEffect(() => { if (selected) dialogRef.current?.showModal(); }, [selected]);
  const track = (category: string, destination: string) => fetch("/api/links/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, destination }) }).catch(() => {});
  const choose = (category: string, link: LinkItem) => { setSelected({ ...link, category }); setCopied(false); };
  const close = () => { dialogRef.current?.close(); setSelected(null); setCopied(false); };
  const copy = async () => {
    if (!selected) return;
    try { await navigator.clipboard.writeText(selected.url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setCopied(false); }
  };
  const proceed = () => { if (!selected) return; track(selected.category, selected.url); window.open(selected.url, "_blank", "noopener"); close(); };
  const batch = (category: string, links: LinkItem[]) => {
    setBlocked(false);
    for (const link of links) {
      track(category, link.url);
      const opened = window.open(link.url, "_blank");
      if (!opened) { setBlocked(true); return; }
      opened.opener = null;
    }
  };

  return (
    <>
      <SiteHeader/>
      <main className="page page-narrow">
        <div className="page-header" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}><div><p className="eyebrow"><Icon name="link" size={13}/> Directory</p><h1 className="page-heading">Links</h1><p className="page-subtitle">A categorized directory of community destinations and network resources.</p></div><button className="btn" onClick={() => choose("Other", LINKS[5].links[0])}>Join Discord <Icon name="external" size={14}/></button></div>
        <label className="search-box" style={{marginTop:26}}><Icon name="search" size={17}/><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or destinations..." aria-label="Search directory"/></label>
        {blocked && <p className="modal-error" style={{marginTop:14}} role="alert">Allow popups for batch-open to work.</p>}
        <section className="links-list" aria-label="Directory categories">
          {filtered.map((category) => <details key={category.name} className="link-category" open={Boolean(query.trim())}><summary><Icon name="chevron" size={16} className="chevron"/><span className="category-name">{category.name}</span><span className="category-count">{category.links.length} {category.links.length === 1 ? "link" : "links"}</span></summary><div className="category-body">{category.links.length > 1 && <div className="category-actions"><button className="btn" onClick={() => batch(category.name, category.links)}>Open all {category.links.length} <Icon name="external" size={13}/></button></div>}<ul className="link-items">{category.links.map((link) => <li key={link.url}><button className="link-item" onClick={() => choose(category.name, link)}><Icon name="globe" size={14}/><span>{link.title}</span><Icon name="arrowUpRight" size={13}/></button></li>)}</ul></div></details>)}
        </section>
        {!filtered.length && <div className="empty-state"><Icon name="search" size={30}/><h3>No matches</h3><p>No categories or destinations match your search.</p></div>}
      </main>
      <dialog ref={dialogRef} className="dialog" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}><div className="dialog-inner"><h2>Leaving GalaxyV7</h2><p className="page-subtitle">You&apos;re about to open <strong style={{color:"var(--color-text)"}}>{selected?.title}</strong>:</p><p className="dialog-url" style={{marginTop:14}}>{selected?.url}</p><p style={{fontSize:12,color:"var(--color-text-subtle)",minHeight:18}} role="status">{copied ? "Copied!" : ""}</p><div className="dialog-actions"><button className="btn" onClick={close}>Cancel</button><button className="btn" onClick={copy}><Icon name={copied ? "check" : "copy"} size={14}/>{copied ? "Copied!" : "Copy link"}</button><button className="btn primary" onClick={proceed}>Continue to site <Icon name="external" size={14}/></button></div></div></dialog>
    </>
  );
}
