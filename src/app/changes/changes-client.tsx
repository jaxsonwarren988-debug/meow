"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { Icon, type IconName } from "@/components/icons";
import { WALLPAPER_PACK } from "@/lib/wallpapers";
import { useGalaxy } from "@/components/galaxy-provider";

const changes: { icon: IconName; title: string; text: string; points: string[]; href: string; link: string }[] = [
  {
    icon: "terminal",
    title: "Sandboxed Linux Terminal (xterm.js)",
    text: "A real browser-based xterm.js shell with a persistent virtual filesystem — zero host OS access.",
    points: [
      "root@webterm:~# with 40+ commands, pipes & > / >> redirection",
      "Built-in nano modal editor (Ctrl+S save, Ctrl+X exit)",
      "Tab autocomplete, Up/Down history & 5 terminal themes",
    ],
    href: "/terminal",
    link: "Launch Terminal",
  },
  {
    icon: "menu",
    title: "Linux Mint Cinnamon Menu",
    text: "Authentic 3-column application launcher with quick favorites rail, hover categories & live search.",
    points: [
      "Left favorites rail + theme toggle & lock screen",
      "Category filtering with arrow-key navigation (Alt+M)",
      "One-click pin/unpin to dock and favorites",
    ],
    href: "/os",
    link: "Open Desktop",
  },
  {
    icon: "move",
    title: "Move stuff & remove buttons",
    text: "Customize your desktop freely — drag icons & widgets, reorder the dock, and hide any button.",
    points: [
      "Freely draggable desktop icons with grid snap",
      "Edit Mode removes desktop, dock & topbar buttons",
      "4 draggable widgets: Clock, Notes, Timer, System Info",
    ],
    href: "/os",
    link: "Customize Desktop",
  },
  {
    icon: "image",
    title: "SafeSearch 4K Wallpaper Engine",
    text: "Bundled 4K anime & nature scenes plus live SafeSearch online APIs, Canvas2D particles & offline caching.",
    points: [
      "Wikimedia (free), Unsplash, Pexels & Pixabay support",
      "IndexedDB LRU cache (120 MB cap) + Intersection Observer scroll",
      "Live Canvas2D petals, rain, stars, fireflies & aurora",
    ],
    href: "/wallpapers",
    link: "Open Wallpaper Studio",
  },
  {
    icon: "folder",
    title: "Virtual File Explorer & Utilities",
    text: "Everyday apps integrated directly into the desktop and synced live with the Terminal.",
    points: [
      "Browse, edit, rename, import & download VFS files",
      "Calculator, Pomodoro timer with chime & Quick Notes",
      "Live FPS / DB / cache System Monitor & Color/Unit tools",
    ],
    href: "/files",
    link: "Open File Explorer",
  },
  {
    icon: "sun",
    title: "Full Dark & Light Glass Modes",
    text: "Switch instantly between sleek Midnight Mint Glass and frosted Alpine Light Glass on any route.",
    points: [
      "Quick toggle in top bar, header, Mint menu & Control Center",
      "High-contrast accessible palettes & keyboard focus rings",
      "Persisted to PostgreSQL and synced across open windows",
    ],
    href: "/settings",
    link: "Open Appearance",
  },
];

export function ChangesClient() {
  const { state, toggleColorScheme } = useGalaxy();
  const [compare, setCompare] = useState<"new" | "old">("new");
  const isLight = state.appearance.colorScheme === "light";

  return (
    <>
      <SiteHeader />
      <main className="page page-narrow" id="main">
        <section className="changes-hero">
          <div className="changes-hero-content">
            <span className="version-pill">
              <span className="new-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "#86efac" }} />
              OMEN 12.0 · Cinematic Fusion Edition
            </span>
            <h1>Omen. Faster, flashier, fully yours.</h1>
            <p>
              Combined GalaxyOS with Lumen-OS: flashy warp-starfield Fusion boot, full macOS Sequoia &amp; Lumen desktop styles alongside Linux Mint, Spotlight (Ctrl+K), Launchpad, Mission Control, Lumen-Play console, Ciri AI Hub, live PostgreSQL Chat, Lux Shop, Weather, 20 applets, 10 desklets, 17 extensions &amp; 22 GitHub spices.
            </p>
            <div className="changes-actions">
              <Link className="btn primary" href="/os"><Icon name="monitor" size={15} />Open Desktop</Link>
              <Link className="btn" href="/plugins"><Icon name="puzzle" size={15} />Plugins &amp; Tweaks</Link>
              <Link className="btn" href="/wallpapers"><Icon name="image" size={15} />DesktopHut Live</Link>
              <Link className="btn" href="/terminal"><Icon name="terminal" size={15} />Terminal</Link>
              <button type="button" className="btn" onClick={toggleColorScheme}>
                <Icon name={isLight ? "moon" : "sun"} size={15} />Try {isLight ? "Dark" : "Light"} Mode
              </button>
            </div>
          </div>
          <div className="changes-stats">
            <div className="changes-stat"><strong>40+</strong><span>Terminal commands</span></div>
            <div className="changes-stat"><strong>10+</strong><span>4K &amp; API scenes</span></div>
            <div className="changes-stat"><strong>4</strong><span>Desktop widgets</span></div>
            <div className="changes-stat"><strong>2</strong><span>Color modes</span></div>
          </div>
        </section>

        <section aria-labelledby="highlights-title">
          <div className="catalog-toolbar" style={{ marginBottom: 14 }}>
            <div>
              <p className="eyebrow">WHAT CHANGED IN V8.0</p>
              <h2 id="highlights-title" className="page-heading" style={{ fontSize: "clamp(24px,3vw,32px)" }}>Six major upgrades</h2>
            </div>
          </div>
          <div className="changes-grid">
            {changes.map((change) => (
              <article className="change-card" key={change.title}>
                <div className="change-icon"><Icon name={change.icon} size={19} /></div>
                <h2>{change.title}</h2>
                <p>{change.text}</p>
                <ul>{change.points.map((point) => <li key={point}>{point}</li>)}</ul>
                <Link className="change-link" href={change.href}>{change.link}<Icon name="arrowUpRight" size={12} /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="compare-panel" aria-labelledby="compare-title">
          <div className="compare-card">
            <p className="eyebrow">SIDE BY SIDE</p>
            <h2 id="compare-title">Cinnamon Glass vs. Classic</h2>
            <p>Toggle between the earlier flat layout and the new customizable dark/light glass shell.</p>
            <div className="compare-toggle" role="group" aria-label="Compare interface versions">
              <button aria-pressed={compare === "old"} onClick={() => setCompare("old")}>Before</button>
              <button aria-pressed={compare === "new"} onClick={() => setCompare("new")}>After (v8)</button>
            </div>
            <div className={`compare-mock ${compare}`} aria-label={compare === "new" ? "New interface preview" : "Previous interface preview"}>
              <div className="mock-row"><span className="mock-dot" /><span className="mock-dot" /><span className="mock-dot" /><span className="mock-title" /></div>
              <div className="mock-card">
                <span className="mock-title" style={{ width: "48%" }} />
                <span className="mock-line" />
                <span className="mock-line short" />
                <span className="mock-btn" />
              </div>
            </div>
          </div>

          <div className="compare-card">
            <p className="eyebrow">BUG-FIX &amp; OPTIMIZATION PASS</p>
            <h2>Verified fixes &amp; safety</h2>
            <p>Audited across routes, media loaders, and API handlers.</p>
            <ul className="fix-list">
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Object URL cleanup:</strong> IndexedDB wallpaper and personal media blobs revoke cleanly on unmount/change.</span></li>
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Battery &amp; lag protection:</strong> Canvas2D particles cap at DPR 1.5 and pause when hidden, on low battery, or with reduced motion.</span></li>
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Strict SafeSearch API:</strong> enforces <code>content_filter=high</code> / <code>safesearch=true</code> and an HTTPS CDN allowlist.</span></li>
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Pyrite &amp; Ripple:</strong> direct local routes remain intact — zero Scramjet same-origin proxy loops.</span></li>
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Row-locked DB saves:</strong> desktop layout edits and preferences merge cleanly across open windows.</span></li>
              <li className="fix-item"><Icon name="check" size={14} /><span><strong>Terminal isolation:</strong> virtual FS lives strictly inside browser <code>localStorage</code> with zero host OS access.</span></li>
            </ul>
          </div>
        </section>

        <section className="surface studio-panel" aria-labelledby="limits-title" style={{ marginBottom: 16 }}>
          <div className="studio-panel-head"><Icon name="info" size={17} /><h2 id="limits-title">API Keys &amp; Transparent Notes</h2></div>
          <ul className="fix-list" style={{ marginTop: 14 }}>
            <li className="fix-item limitation"><Icon name="info" size={14} /><span><strong>Optional Wallpaper API keys:</strong> Add <code>UNSPLASH_ACCESS_KEY</code>, <code>PEXELS_API_KEY</code>, or <code>PIXABAY_API_KEY</code> to <code>.env</code>. Without keys, bundled 4K wallpapers and free Wikimedia Commons search work automatically.</span></li>
            <li className="fix-item limitation"><Icon name="info" size={14} /><span><strong>Simulated Terminal:</strong> The <code>root@webterm</code> shell is a browser sandbox for learning and managing virtual notes/files. It cannot touch your real device or run native Linux binaries.</span></li>
            <li className="fix-item limitation"><Icon name="info" size={14} /><span><strong>HDR note:</strong> Bundled artwork is SDR with 10-bit AVIF downloads and tunable HDR-style CSS vibrancy filters.</span></li>
          </ul>
        </section>

        <div className="pack-banner">
          <div className="pack-banner-copy">
            <p className="eyebrow">CHROMEOS-READY ARCHIVE</p>
            <h2>Every 4K scene, one download.</h2>
            <p>{WALLPAPER_PACK.description}</p>
          </div>
          <div className="pack-actions">
            <a className="btn primary" href={WALLPAPER_PACK.href} download><Icon name="download" size={15} />{WALLPAPER_PACK.size} ZIP</a>
            <Link className="btn" href="/changelog">Full changelog<Icon name="arrowUpRight" size={13} /></Link>
          </div>
        </div>
      </main>
    </>
  );
}
