"use client";

import { useEffect, useRef } from "react";
import type { CursorPack } from "@/lib/preferences";

const DECORATIONS: Record<Exclude<CursorPack, "system">, string> = {
  sparkles: "✦",
  hearts: "♥",
  pawprints: "🐾",
  bubbles: "◌",
};

/** A lightweight, local-only cursor accent. The native pointer remains the fallback. */
export function CuteCursorLayer({ pack, reducedMotion }: { pack: CursorPack; reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pack === "system") return;
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    let x = 0, y = 0;
    const reveal = () => { node.style.opacity = "1"; };
    const conceal = () => { node.style.opacity = "0"; };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") { conceal(); return; }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], iframe")) { conceal(); return; }
      x = event.clientX; y = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        reveal();
      });
    };
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) conceal(); };
    const blur = () => conceal();
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave, { passive: true });
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      window.removeEventListener("blur", blur);
    };
  }, [pack]);

  if (pack === "system") return null;
  return <>
    <div ref={ref} className={`omen-cute-cursor ${reducedMotion ? "reduced" : ""}`} data-cursor-pack={pack} aria-hidden="true">
      <svg className="omen-cursor-arrow" width="26" height="30" viewBox="0 0 26 30" focusable="false"><path d="M2.25 1.6 22.1 18.2l-8.5 1.4 4.9 7.2-4.4 2.1-4.3-7.7-5.3 6.4L2.25 1.6Z" fill="currentColor" stroke="white" strokeWidth="1.6" strokeLinejoin="round"/></svg>
      <span className="omen-cursor-charm">{DECORATIONS[pack]}</span>
    </div>
    <style jsx global>{CSS}</style>
  </>;
}

const CSS = `
html[data-cursor-pack="sparkles"] body,html[data-cursor-pack="sparkles"] body *,html[data-cursor-pack="hearts"] body,html[data-cursor-pack="hearts"] body *,html[data-cursor-pack="pawprints"] body,html[data-cursor-pack="pawprints"] body *,html[data-cursor-pack="bubbles"] body,html[data-cursor-pack="bubbles"] body *{cursor:none!important}
html[data-cursor-pack] input,html[data-cursor-pack] textarea,html[data-cursor-pack] [contenteditable="true"]{cursor:text!important}
.omen-cute-cursor{position:fixed;left:0;top:0;z-index:2147483000;width:27px;height:31px;pointer-events:none;opacity:0;will-change:transform,opacity;transition:opacity .12s ease;color:#a98cff}.omen-cursor-arrow{position:absolute;left:0;top:0;filter:drop-shadow(0 2px 3px #0008)}.omen-cursor-charm{position:absolute;left:16px;top:-7px;font:15px/1 system-ui,sans-serif;color:#fff2a6;text-shadow:0 0 8px currentColor;animation:omen-cursor-float 1.4s ease-in-out infinite alternate}.omen-cute-cursor[data-cursor-pack="hearts"]{color:#ff79b9}.omen-cute-cursor[data-cursor-pack="hearts"] .omen-cursor-charm{color:#ffacd1}.omen-cute-cursor[data-cursor-pack="pawprints"]{color:#c79b72}.omen-cute-cursor[data-cursor-pack="pawprints"] .omen-cursor-charm{color:#ffe0b7}.omen-cute-cursor[data-cursor-pack="bubbles"]{color:#64cfe3}.omen-cute-cursor[data-cursor-pack="bubbles"] .omen-cursor-charm{color:#abf2ff;font-size:18px}.omen-cute-cursor.reduced .omen-cursor-charm{animation:none}@keyframes omen-cursor-float{from{transform:translate3d(0,2px,0) rotate(-9deg) scale(.9)}to{transform:translate3d(1px,-3px,0) rotate(10deg) scale(1.08)}}
@media(hover:none),(pointer:coarse){.omen-cute-cursor{display:none!important}html[data-cursor-pack] body,html[data-cursor-pack] body *{cursor:auto!important}}
@media(prefers-reduced-motion:reduce){.omen-cursor-charm{animation:none!important}}
`;
