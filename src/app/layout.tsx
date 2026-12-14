import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GalaxyProvider } from "@/components/galaxy-provider";
import "./themes.css";
import "./globals.css";
import "./enhancements.css";
import "./redesign.css";
import "./v8-theme.css";
import "./v10-mint.css";
import "./v11-fusion.css";
import "./v12-omen.css";
import "./v13-workspace.css";
import "./v14-cinematic.css";
import "./singularity-arcade.css";
import "./startup-menu.css";

export const metadata: Metadata = {
  title: "Omen — Galaxy × Lumen Fusion OS",
  description: "Omen is the ultra-fast customizable browser desktop combining GalaxyOS & Lumen-OS: cinematic boot, Linux Mint / macOS Sequoia / Lumen styles, live wallpapers, Ciri AI, Lumen-Play, Chat, Lux Shop, plugins & sandboxed Linux terminal.",
  applicationName: "Omen",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070a14",
};

// Tiny synchronous pre-hydration bootstrap: applies last saved theme, accent, speed tweaks & boot wallpaper BEFORE first paint.
const PREPAINT_SCRIPT = `(function(){try{var d=document.documentElement;if(new URLSearchParams(location.search).get('safeMode')==='1')d.dataset.safeMode='on';var raw=localStorage.getItem('galaxy_v7_state');if(raw){var s=JSON.parse(raw),a=s.appearance||{},p=(s.desktopLayout&&s.desktopLayout.plugins)||{};if(s.theme)d.dataset.theme=s.theme;if(a.colorScheme)d.dataset.scheme=a.colorScheme;if(a.density)d.dataset.density=a.density;if(a.accent&&/^#[0-9a-f]{6}$/i.test(a.accent))d.style.setProperty('--accent',a.accent);if(p.turboMode){d.dataset.turbo='on';d.dataset.blur='off';d.dataset.shadows='off';d.dataset.opaque='on';d.dataset.motion='reduced';}else{if(p.disableBlur)d.dataset.blur='off';if(p.disableShadows)d.dataset.shadows='off';if(p.opaqueSurfaces)d.dataset.opaque='on';}if(p.desktopStyle)d.dataset.desktopStyle=p.desktopStyle;if(p.windowStyle)d.dataset.windowStyle=p.desktopStyle==='macos'?'macos':p.windowStyle;if(p.uiFont)d.dataset.font=p.uiFont;}var wp=localStorage.getItem('galaxy_last_wp');if(wp){var w=JSON.parse(wp);if(w&&w.poster&&!w.poster.startsWith('local-image:')){d.style.setProperty('--boot-wp','url("'+w.poster.replace(/"/g,'')+'")');}}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="glass" data-scheme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <GalaxyProvider>{children}</GalaxyProvider>
      </body>
    </html>
  );
}
