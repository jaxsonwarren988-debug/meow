"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_WALLPAPER } from "@/lib/preferences";
import { setSafeMode } from "@/lib/startup-mode.js";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";

const STARTUP_OPTIONS = [
  { title: "Start the web OS", detail: "Open your Omen desktop workspace.", icon: "monitor" },
  { title: "Start in Safe Mode", detail: "Open the desktop with optional effects and extensions disabled.", icon: "shield" },
  { title: "System Diagnostics", detail: "Open connection and service health checks.", icon: "terminal" },
  { title: "Recovery and Settings", detail: "Restore the default wallpaper or open appearance settings.", icon: "settings" },
];

export function StartupMenu() {
  const router = useRouter();
  const { hydrated, update, notify } = useGalaxy();
  const [selected, setSelected] = useState(0);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const menuRef = useRef(null);
  const optionRefs = useRef([]);

  useEffect(() => {
    menuRef.current?.focus({ preventScroll: true });
  }, []);

  const choose = (index) => {
    if (index === 0) { setSafeMode(false); router.push("/os"); }
    if (index === 1) { setSafeMode(true); router.push("/os?safeMode=1"); }
    if (index === 2) { setSafeMode(false); router.push("/lethe"); }
    if (index === 3) setRecoveryOpen((value) => !value);
  };

  const focusOption = (index) => {
    setSelected(index);
    optionRefs.current[index]?.focus();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (selected + (event.key === "ArrowDown" ? 1 : STARTUP_OPTIONS.length - 1)) % STARTUP_OPTIONS.length;
      focusOption(next);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(STARTUP_OPTIONS.length - 1);
    } else if (event.key === "Escape") {
      if (recoveryOpen) {
        event.preventDefault();
        setRecoveryOpen(false);
        setSelected(0);
        menuRef.current?.focus();
      }
    } else if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      choose(selected);
    }
  };

  const restoreWallpaper = () => {
    update((current) => ({
      ...current,
      background: "/wallpapers/aurora-preview.webp",
      wallpaper: { ...current.wallpaper, ...DEFAULT_WALLPAPER },
    }));
    notify("Default wallpaper restored. Your other settings and data are unchanged.");
  };

  return (
    <main className="startup-screen" ref={menuRef} tabIndex={0} onKeyDown={onKeyDown} aria-labelledby="startup-title">
      <div className="startup-frame">
        <header className="startup-brand-row">
          <span className="startup-mark" aria-hidden="true"><Icon name="monitor" size={20} /></span>
          <div><p className="startup-overline">OMEN · WEB WORKSPACE</p><h1 id="startup-title">Startup menu</h1></div>
          <span className="startup-ready"><i aria-hidden="true" /> Local session</span>
        </header>

        <p className="startup-intro">Choose how to continue. This is a simulated startup screen inside the website; it does not boot or change your computer.</p>

        <section className="startup-selector" aria-label="Startup options">
          <p className="startup-section-label">OMEN WEB SESSION <span>↑ / ↓ SELECT · ENTER OPEN</span></p>
          <div className="startup-option-list">
            {STARTUP_OPTIONS.map((option, index) => (
              <button
                key={option.title}
                ref={(node) => { optionRefs.current[index] = node; }}
                type="button"
                className={`startup-option ${selected === index ? "is-selected" : ""}`}
                aria-pressed={selected === index}
                aria-expanded={index === 3 ? recoveryOpen : undefined}
                onFocus={() => setSelected(index)}
                onMouseEnter={() => setSelected(index)}
                onClick={() => choose(index)}
              >
                <span className="startup-option-icon"><Icon name={option.icon} size={18} /></span>
                <span className="startup-option-copy"><strong>{option.title}</strong><small>{option.detail}</small></span>
                <Icon className="startup-option-arrow" name="chevron" size={16} />
              </button>
            ))}
          </div>

          {recoveryOpen && (
            <div className="startup-recovery" aria-label="Recovery options">
              <button type="button" onClick={restoreWallpaper} disabled={!hydrated} title={!hydrated ? "Wait for saved settings to finish loading" : undefined}><Icon name="rotateCcw" size={15} /><span><strong>Restore default wallpaper</strong><small>{hydrated ? "Only resets the wallpaper; keeps your other preferences and saved data." : "Waiting for saved preferences to load."}</small></span></button>
              <button type="button" onClick={() => { setSafeMode(false); router.push("/settings?tab=appearance"); }}><Icon name="palette" size={15} /><span><strong>Open appearance settings</strong><small>Adjust theme, accent, density, wallpaper, and motion.</small></span></button>
              <button type="button" onClick={() => { setSafeMode(false); router.push("/settings"); }}><Icon name="settings" size={15} /><span><strong>Open all settings</strong><small>Review and restore settings without deleting personal data.</small></span></button>
            </div>
          )}
        </section>

        <footer className="startup-footer"><span><Icon name="shield" size={13} /> Simulated browser experience · no firmware or device changes</span><span>Press Enter to continue</span></footer>
      </div>
    </main>
  );
}
