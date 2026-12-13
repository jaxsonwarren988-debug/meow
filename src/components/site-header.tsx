"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useGalaxy } from "./galaxy-provider";
import { Icon, type IconName } from "./icons";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/os", label: "Desktop", icon: "monitor" },
  { href: "/wallpapers", label: "Wallpapers", icon: "image" },
  { href: "/plugins", label: "Plugins", icon: "puzzle" },
  { href: "/terminal", label: "Terminal", icon: "terminal" },
  { href: "/books", label: "Library", icon: "book" },
  { href: "/apps", label: "App Store", icon: "download" },
];

const extra: { href: string; label: string; icon: IconName }[] = [
  { href: "/play", label: "Lumen-Play Console", icon: "gamepad" },
  { href: "/ai", label: "Ciri & AI Hub", icon: "sparkles" },
  { href: "/chat", label: "Lumen Chat", icon: "message" },
  { href: "/shop", label: "Lux Cosmetic Shop", icon: "gift" },
  { href: "/weather", label: "Lumen Weather", icon: "cloud" },
  { href: "/files", label: "File Explorer", icon: "folder" },
  { href: "/tools", label: "Utilities Hub", icon: "wrench" },
  { href: "/ripple", label: "Ripple Audio", icon: "music" },
  { href: "/slate", label: "Slate Browser", icon: "browser" },
  { href: "/changes", label: "What's new", icon: "sparkles" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { state, embedded, toggleColorScheme } = useGalaxy();
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => drawerRef.current?.focus(), 30);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; clearTimeout(focusTimer); window.removeEventListener("keydown", onKey); };
  }, [open]);

  if (embedded) return null;
  const isLight = state.appearance.colorScheme === "light";

  return (
    <>
      <header className="site-header slim-header">
        <Link href="/os" className="site-brand" aria-label="GalaxyOS desktop">
          <span className="mint-leaf-dot" aria-hidden="true" />
          <span>{state.desktopLayout?.plugins?.osName || "GalaxyOS"}</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={`site-nav-link ${pathname === link.href ? "active" : ""}`}
            >
              <Icon name={link.icon} size={14} />
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>
        <div className="site-header-right">
          <button
            type="button"
            className="header-icon-btn"
            onClick={toggleColorScheme}
            aria-label={isLight ? "Dark mode" : "Light mode"}
            title={isLight ? "Dark mode" : "Light mode"}
          >
            <Icon name={isLight ? "moon" : "sun"} size={16} />
          </button>
          <Link
            href="/settings"
            className={`header-icon-btn ${pathname === "/settings" ? "active" : ""}`}
            aria-label="Settings"
            title="Settings"
          >
            <Icon name="settings" size={16} />
          </Link>
          <button
            type="button"
            className="header-icon-btn menu-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <Icon name={open ? "close" : "menu"} size={18} />
          </button>
        </div>
      </header>
      <div className={`mobile-drawer ${open ? "open" : ""}`} id="mobile-navigation" aria-hidden={!open}>
        <div className="mobile-drawer-inner" role="dialog" aria-modal="true" aria-label="Navigation" tabIndex={-1} ref={drawerRef}>
          {[...links, ...extra].map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1} className={pathname === link.href ? "active" : ""}>
              <Icon name={link.icon} size={17} />{link.label}
            </Link>
          ))}
          {/* Full document load required because /pyrite/ serves SvelteKit HTML via route handler */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/pyrite/" className="mobile-action" tabIndex={open ? 0 : -1}>
            <Icon name="film" size={17} />Pyrite Movies
          </a>
        </div>
      </div>
    </>
  );
}
