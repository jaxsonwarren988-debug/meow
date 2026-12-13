"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGalaxy } from "./galaxy-provider";
import { internalAppUrl, safeResource } from "@/lib/connections";
import { inspectExternalUrl } from "@/lib/safe-external";
import { AppErrorBoundary } from "./error-boundary";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

export function AppViewer({ resource, name }: { resource: string; name: string }) {
  const router = useRouter();
  const { logLaunch, notify } = useGalaxy();
  const [reloadKey, setReloadKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [value, setValue] = useState("");
  const [check, setCheck] = useState<{ state: "checking" | "ok" | "blocked"; reason: string }>({
    state: "checking",
    reason: "",
  });
  const [forceEmbed, setForceEmbed] = useState(false);

  const isLocal = resource.startsWith("/") && !resource.startsWith("//");
  const hostname = (() => {
    try { return isLocal ? "GalaxyOS" : new URL(resource).hostname.replace(/^www\./, ""); } catch { return resource; }
  })();

  useEffect(() => {
    if (!resource) return;
    logLaunch(name || hostname, resource, "direct");
    if (isLocal) {
      const t = setTimeout(() => setCheck({ state: "ok", reason: "Local app" }), 0);
      return () => clearTimeout(t);
    }
    let cancelled = false;
    fetch(`/api/embed-check?url=${encodeURIComponent(resource)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setCheck(d.embeddable ? { state: "ok", reason: "" } : { state: "blocked", reason: d.reason || "This site does not allow embedded iframes." });
      })
      .catch(() => {
        if (!cancelled) setCheck({ state: "ok", reason: "" });
      });
    return () => { cancelled = true; };
  }, [hostname, isLocal, logLaunch, name, resource]);

  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push("/apps");
  };

  const launch = (event: React.FormEvent) => {
    event.preventDefault();
    const local = internalAppUrl(value, location.origin);
    if (local) {
      if (local.startsWith("/pyrite")) window.location.assign("/pyrite/");
      else router.push(local);
      return;
    }
    const url = safeResource(value);
    if (!url) { notify("Enter a valid http or https website address."); return; }
    router.push(`/launch?resource=${encodeURIComponent(url)}`);
  };

  const openPopup = () => {
    const inspected = inspectExternalUrl(resource);
    if (!inspected.ok) { notify(inspected.reason); return; }
    const w = Math.min(1200, Math.round(screen.availWidth * 0.85));
    const h = Math.min(820, Math.round(screen.availHeight * 0.85));
    const win = window.open(inspected.href, "_blank", `noopener,noreferrer,width=${w},height=${h}`);
    if (!win) notify("Pop-up blocked — use Open in New Tab.");
  };

  if (!resource) {
    return (
      <>
        <SiteHeader />
        <main className="page page-narrow">
          <section className="tool-card">
            <p className="eyebrow"><Icon name="globe" size={13} />Direct Launcher</p>
            <h1 className="page-heading">Open an app</h1>
            <p className="page-subtitle">Enter any website URL. Sites that block embedding open in a clean launch card instead of a white screen.</p>
            <form onSubmit={launch} style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
              <input className="text-input" aria-label="Website address" placeholder="https://example.com" style={{ flex: 1, minWidth: 200 }} value={value} onChange={(e) => setValue(e.target.value)} required />
              <button className="btn primary">Open <Icon name="arrowUpRight" size={15} /></button>
            </form>
          </section>
        </main>
      </>
    );
  }

  const showBlockedCard = check.state === "blocked" && !forceEmbed;

  return (
    <div className="viewer">
      <div className="viewer-bar">
        <button className="icon-btn" onClick={back} title="Go back" aria-label="Go back"><Icon name="left" size={16} /></button>
        {!showBlockedCard && (
          <button className="icon-btn" onClick={() => { setLoaded(false); setReloadKey((k) => k + 1); }} title="Reload" aria-label="Reload">
            <Icon name="reload" size={15} />
          </button>
        )}
        <span className="viewer-title">{name || hostname}</span>
        <a className="btn primary" style={{ minHeight: 32, padding: "5px 12px", fontSize: 11.5 }} href={resource} target="_blank" rel="noopener noreferrer">
          Open tab <Icon name="external" size={13} />
        </a>
      </div>

      {showBlockedCard ? (
        <div className="embed-fallback-stage">
          <div className="embed-fallback-card surface">
            <img
              src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`}
              alt=""
              width={52}
              height={52}
              style={{ borderRadius: 12 }}
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <h2>{name || hostname}</h2>
            <p>{check.reason}</p>
            <small>To prevent a blank white screen, open it directly in its own fast browser window or tab.</small>
            <div className="embed-fallback-actions">
              <a className="btn primary" href={resource} target="_blank" rel="noopener noreferrer">
                <Icon name="external" size={14} /> Open in New Tab
              </a>
              <button type="button" className="btn" onClick={openPopup}>
                <Icon name="browser" size={14} /> Open Window
              </button>
              <button type="button" className="btn" onClick={() => router.push("/launch")}>
                <Icon name="globe" size={14} /> Try another site
              </button>
              <button type="button" className="btn" onClick={() => router.push("/os")}>
                <Icon name="monitor" size={14} /> Return to desktop
              </button>
              <button type="button" className="btn" onClick={() => { setForceEmbed(true); setLoaded(false); }}>
                Try embed anyway
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="viewer-stage-wrap">
          <AppErrorBoundary label={name || hostname} onRetry={() => { setLoaded(false); setReloadKey((k) => k + 1); }}>
            {(!loaded || check.state === "checking") && (
              <div className="frame-loading">
                <Icon name="globe" size={26} />
                <span>Opening {name || hostname}…</span>
                <span className="loading-line" />
              </div>
            )}
            {check.state !== "checking" && (
              <iframe
                key={reloadKey}
                className="viewer-frame"
                src={resource}
                title={name || hostname}
                allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write"
                sandbox={isLocal ? undefined : "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-pointer-lock allow-presentation"}
                onLoad={() => setLoaded(true)}
              />
            )}
          </AppErrorBoundary>
        </div>
      )}
    </div>
  );
}
