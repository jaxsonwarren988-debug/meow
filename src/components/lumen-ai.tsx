"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LUMEN_AI_PROVIDERS, LUMEN_GRADIENTS } from "@/lib/lumen";
import { WALLPAPERS } from "@/lib/wallpapers";
import { DEFAULT_DESKTOP_LAYOUT } from "@/lib/preferences";
import { DEFAULT_PLUGINS } from "@/lib/plugins";
import { loadVfs, saveVfs, writeFileNode } from "@/lib/virtual-fs";
import { evaluateExpressionText } from "@/lib/safe-math";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface ChatTurn {
  id: string;
  role: "user" | "ciri";
  text: string;
  action?: { label: string; href: string };
}

function safeMath(expr: string): string | null {
  const text = evaluateExpressionText(expr);
  return text || null;
}

export function LumenAiHub() {
  const router = useRouter();
  const { state, update, notify, logLaunch } = useGalaxy();
  const [tab, setTab] = useState<"ciri" | "hub">("ciri");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "ciri",
      text: "Hey, I'm **Ciri** — your built-in Galaxy × Lumen OS assistant. Ask me to switch to **macOS**, **Linux Mint**, or **Lumen** style, toggle **dark/light** or **Turbo** mode, turn on **snow** or **sakura petals**, set a wallpaper, check **weather in Tokyo**, save a **note**, solve **math**, or open any app!",
    },
  ]);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [messages, busy]);

  const reply = (text: string, action?: ChatTurn["action"]) => {
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "ciri", text, action }]);
  };

  const handlePrompt = async (raw: string) => {
    const prompt = raw.trim();
    if (!prompt || busy) return;
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text: prompt }]);
    setInput("");
    setBusy(true);

    const lower = prompt.toLowerCase();
    const plugins = state.desktopLayout?.plugins || DEFAULT_PLUGINS;

    try {
      // OS Style switching
      if (/\b(mac\s*os|macos|apple|sequoia)\b/.test(lower)) {
        update((s) => ({
          ...s,
          appearance: { ...s.appearance, accent: "#60a5fa", dock: "floating", radius: 16 },
          desktopLayout: {
            ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT),
            plugins: {
              ...(s.desktopLayout?.plugins || DEFAULT_PLUGINS),
              desktopStyle: "macos",
              windowStyle: "macos",
              bootStyle: "macos",
              lockStyle: "macos",
              dockMagnify: true,
            },
          },
        }));
        reply("Switched your desktop to **macOS Sequoia** style — top menu bar, magnifying dock, traffic-light buttons, and Spotlight (`Ctrl+K`) are active!", { label: "Go to Desktop", href: "/os" });
      } else if (/\b(mint|cinnamon|linux)\b/.test(lower) && /\b(style|mode|theme|switch|use|set)\b/.test(lower)) {
        update((s) => ({
          ...s,
          appearance: { ...s.appearance, accent: "#86efac", dock: "classic", radius: 12 },
          desktopLayout: {
            ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT),
            plugins: { ...(s.desktopLayout?.plugins || DEFAULT_PLUGINS), desktopStyle: "mint", windowStyle: "mint" },
          },
        }));
        reply("Switched back to **Linux Mint** style with the clean bottom Menu panel.", { label: "Go to Desktop", href: "/os" });
      } else if (/\blumen\b/.test(lower) && /\b(style|mode|theme|switch|use|set|os)\b/.test(lower)) {
        update((s) => {
          const curP = s.desktopLayout?.plugins || DEFAULT_PLUGINS;
          const nextExt = [...new Set([...curP.enabledExtensions, "ext-lumen-sidebar" as const, "ext-desktop-day" as const])];
          return {
            ...s,
            appearance: { ...s.appearance, accent: "#818cf8", dock: "floating", radius: 16 },
            desktopLayout: {
              ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT),
              plugins: { ...curP, desktopStyle: "lumen", windowStyle: "minimal", lockStyle: "lumen", bootStyle: "fusion", enabledExtensions: nextExt },
            },
          };
        });
        reply("Activated **Lumen-OS Fusion** style — centered day wordmark, floating pill dock, and right Quick-Access sidebar!", { label: "Go to Desktop", href: "/os" });
      } else if (/\b(light mode|light theme|bright)\b/.test(lower)) {
        update((s) => ({ ...s, appearance: { ...s.appearance, colorScheme: "light" } }));
        reply("Switched to **Light Glass** mode across all windows.");
      } else if (/\b(dark mode|dark theme|night mode)\b/.test(lower)) {
        update((s) => ({ ...s, appearance: { ...s.appearance, colorScheme: "dark" } }));
        reply("Switched to **Dark Glass** mode across all windows.");
      } else if (/\bturbo\b/.test(lower)) {
        const next = lower.includes("off") || lower.includes("disable") ? false : lower.includes("on") || lower.includes("enable") ? true : !plugins.turboMode;
        update((s) => ({
          ...s,
          appearance: { ...s.appearance, animations: !next },
          desktopLayout: {
            ...(s.desktopLayout || DEFAULT_DESKTOP_LAYOUT),
            plugins: { ...(s.desktopLayout?.plugins || DEFAULT_PLUGINS), turboMode: next, disableBlur: next, disableShadows: next, opaqueSurfaces: next },
          },
        }));
        reply(`**Turbo Fast Mode** is now **${next ? "ON" : "OFF"}**${next ? " — blur, shadows & heavy animations disabled for peak FPS." : "."}`);
      } else if (/\b(snow|rain|petals|sakura|stars|fireflies|aurora)\b/.test(lower) && /\b(on|enable|add|turn|effect|particle|make it)\b/.test(lower)) {
        const mode = lower.includes("snow") ? "snow" : lower.includes("rain") ? "rain" : lower.includes("petal") || lower.includes("sakura") ? "petals" : lower.includes("firefl") ? "fireflies" : lower.includes("aurora") ? "aurora" : "stars";
        update((s) => ({ ...s, wallpaper: { ...s.wallpaper, effects: true, particleMode: mode, motion: true } }));
        reply(`Turned on live **${mode}** particles across your desktop wallpaper!`);
      } else if (/\b(stop|off|disable|no)\b.*\b(particle|snow|rain|effect)\b/.test(lower)) {
        update((s) => ({ ...s, wallpaper: { ...s.wallpaper, effects: false, particleMode: "none" } }));
        reply("Live particle overlay disabled for extra speed.");
      } else if (/\b(wallpaper|background)\b/.test(lower)) {
        const matchLocal = WALLPAPERS.find((w) => lower.includes(w.id.replace("-", " ")) || lower.includes(w.name.toLowerCase()));
        const matchGrad = LUMEN_GRADIENTS.find((g) => lower.includes(g.name.toLowerCase()));
        if (matchLocal) {
          update((s) => ({ ...s, background: matchLocal.poster, wallpaper: { ...s.wallpaper, id: matchLocal.id, customVideo: "", gradientCss: "", remoteLabel: matchLocal.name, motion: true } }));
          reply(`Applied **${matchLocal.name}** (4K ${matchLocal.collection})!`);
        } else if (matchGrad) {
          update((s) => ({ ...s, appearance: { ...s.appearance, accent: matchGrad.accent }, wallpaper: { ...s.wallpaper, id: "lumen-gradient", gradientCss: matchGrad.css, customVideo: "", remoteLabel: matchGrad.name, motion: true } }));
          reply(`Applied Lumen gradient **${matchGrad.name}**!`);
        } else {
          reply("You can browse 25,000+ DesktopHut live wallpapers, 10 local 4K scenes, 15 Lumen gradients, or upload your own GIF/MP4 in **Wallpaper Studio**.", { label: "Open Wallpapers", href: "/wallpapers" });
        }
      } else if (/\bweather\b/.test(lower)) {
        const cityMatch = prompt.match(/weather(?:\s+in|\s+for)?\s+([a-zA-Z\s,.-]{2,40})/i);
        const city = cityMatch?.[1]?.trim() || state.weatherCities?.[0] || "New York";
        const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
        const d = await res.json();
        if (res.ok && d.current) {
          const temp = state.weatherUnit === "C" ? `${Math.round(d.current.tempC)}°C` : `${Math.round((d.current.tempC * 9) / 5 + 32)}°F`;
          reply(`${d.current.icon} **${d.city}${d.country ? `, ${d.country}` : ""}**: **${temp}**, ${d.current.label}. Humidity ${d.current.humidity}%, wind ${Math.round(d.current.windKmh)} km/h.`, { label: "Full Forecast", href: "/weather" });
        } else {
          reply(d.error || "Couldn't fetch weather right now.", { label: "Open Weather", href: "/weather" });
        }
      } else if (/^(note|save note|remember)\b[:\s]*/i.test(prompt)) {
        const body = prompt.replace(/^(note|save note|remember)\b[:\s]*/i, "").trim();
        if (!body) {
          reply("Say `note: your message here` and I'll append it to `/root/notes.txt` in your virtual filesystem.");
        } else {
          const res = writeFileNode(loadVfs(), "/root/notes.txt", `\n• [${new Date().toLocaleString()}] ${body}\n`, true);
          if (res.ok) {
            saveVfs(res.root);
            notify("Saved note to /root/notes.txt");
            reply(`Saved to **/root/notes.txt**! You can view it in **Files** or run \`cat notes.txt\` in **Terminal**.`, { label: "Open Files", href: "/files" });
          } else {
            reply(`Could not save note: ${res.error}`);
          }
        }
      } else if (safeMath(prompt.replace(/^(calc|calculate|solve|what is)\s+/i, ""))) {
        const expr = prompt.replace(/^(calc|calculate|solve|what is)\s+/i, "").replace(/\?$/, "");
        reply(`\`${expr}\` = **${safeMath(expr)}**`);
      } else if (/\b(time|date|day)\b/.test(lower)) {
        reply(`It's currently **${new Date().toLocaleTimeString()}** on **${new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}**.`);
      } else if (/\b(open|launch|go to)\b/.test(lower)) {
        const map: Array<[RegExp, string, string]> = [
          [/terminal|shell|linux/, "Terminal", "/terminal"],
          [/play|ps5|console|game/, "Lumen-Play", "/play"],
          [/library|books/, "Game Library", "/books"],
          [/shop|lux|cosmetic/, "Lux Shop", "/shop"],
          [/chat|community/, "Lumen Chat", "/chat"],
          [/weather/, "Weather", "/weather"],
          [/plugin|tweak|spice/, "Plugins & Tweaks", "/plugins"],
          [/setting|config/, "Settings", "/settings"],
          [/store|app/, "App Store", "/apps"],
          [/file/, "File Explorer", "/files"],
          [/music|ripple|lumify/, "Ripple Audio", "/ripple"],
          [/movie|pyrite|cine/, "Pyrite Movies", "/pyrite/"],
          [/browser|slate/, "Slate Browser", "/slate"],
          [/tool|calc|timer/, "Utilities", "/tools"],
          [/desktop|os/, "Desktop", "/os"],
        ];
        const hit = map.find(([re]) => re.test(lower));
        if (hit) {
          reply(`Opening **${hit[1]}**!`, { label: `Open ${hit[1]}`, href: hit[2] });
          if (hit[2].startsWith("/pyrite")) window.location.assign("/pyrite/");
          else router.push(hit[2]);
        } else {
          reply("Tell me which app to open — e.g. `open terminal`, `open lumen-play`, `open shop`, `open weather`, `open settings`.");
        }
      } else if (/\b(help|commands|what can you do)\b/.test(lower)) {
        reply(
          "Here's what I can control right away:\n• **OS Style**: `switch to macOS`, `switch to Lumen OS`, `switch to Linux Mint`\n• **Appearance**: `dark mode`, `light mode`, `turbo on/off`\n• **Wallpapers**: `make it snow`, `enable sakura petals`, `set wallpaper neon rain`, `set wallpaper sequoia mesh`\n• **Live Info**: `weather in Tokyo`, `what time is it`, `calc (42*8)/3`\n• **Files & Apps**: `note: study chapter 4`, `open terminal`, `open lux shop`, `open lumen-play`\n\nFor full web AI conversations, switch to the **AI Hub** tab to launch Gemini, Claude, ChatGPT, DeepSeek & 8 more!"
        );
      } else {
        reply(
          `I run locally inside Galaxy × Lumen to control your OS, tweaks, wallpapers, weather, notes & math. For deep open-ended questions like *"${prompt.slice(0, 80)}"*, pick one of the **12 AI providers** in the **AI Hub** tab (Gemini, Claude, ChatGPT, DeepSeek, Perplexity & more)!`,
          { label: "Browse 12 AI Providers", href: "#hub" }
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const renderRich = (text: string) =>
    text.split("\n").map((line, i) => (
      <span key={i} style={{ display: "block", marginBottom: line ? 3 : 6 }}>
        {line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) return <strong key={j}>{part.slice(2, -2)}</strong>;
          if (part.startsWith("`") && part.endsWith("`")) return <code key={j} className="ciri-code">{part.slice(1, -1)}</code>;
          return <span key={j}>{part}</span>;
        })}
      </span>
    ));

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Ciri &amp; Lumen AI Hub</h1>
            <p className="page-subtitle">Control Galaxy × Lumen with natural commands, or launch 12 top AI assistants.</p>
          </div>
          <div className="filter-row" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "ciri"} className={`pill ${tab === "ciri" ? "active" : ""}`} onClick={() => setTab("ciri")}>
              <Icon name="sparkles" size={13} /> Ciri Assistant
            </button>
            <button type="button" role="tab" aria-selected={tab === "hub"} className={`pill ${tab === "hub" ? "active" : ""}`} onClick={() => setTab("hub")}>
              <Icon name="grid" size={13} /> AI Hub ({LUMEN_AI_PROVIDERS.length})
            </button>
          </div>
        </header>

        {tab === "ciri" ? (
          <section className="surface ciri-shell" aria-label="Ciri AI Assistant">
            <div className="ciri-header">
              <div className="ciri-orb" aria-hidden="true" />
              <div>
                <strong>CIRI.</strong>
                <small>Lumen Softwares × GalaxyOS · On-device OS Assistant</small>
              </div>
              <button
                type="button"
                className="btn"
                style={{ marginLeft: "auto", minHeight: 30, padding: "4px 10px", fontSize: 11 }}
                onClick={() => setMessages((m) => m.slice(0, 1))}
              >
                Clear
              </button>
            </div>

            <div ref={feedRef} className="ciri-feed" aria-live="polite">
              {messages.map((m) => (
                <div key={m.id} className={`ciri-msg ${m.role}`}>
                  <div className="ciri-bubble">
                    {renderRich(m.text)}
                    {m.action && (
                      <button
                        type="button"
                        className="btn primary"
                        style={{ minHeight: 28, padding: "4px 11px", fontSize: 11, marginTop: 8 }}
                        onClick={() => {
                          if (m.action!.href === "#hub") setTab("hub");
                          else if (m.action!.href.startsWith("/pyrite")) window.location.assign("/pyrite/");
                          else router.push(m.action!.href);
                        }}
                      >
                        {m.action.label} <Icon name="arrowUpRight" size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="ciri-msg ciri">
                  <div className="ciri-bubble"><span className="ciri-typing"><i /><i /><i /></span></div>
                </div>
              )}
            </div>

            <div className="ciri-suggestions">
              {["Switch to macOS", "Switch to Lumen OS", "Make it snow", "Weather in Tokyo", "Turbo on", "Set wallpaper Sequoia Mesh", "Help"].map((chip) => (
                <button key={chip} type="button" className="cat-chip" onClick={() => void handlePrompt(chip)}>{chip}</button>
              ))}
            </div>

            <form
              className="ciri-composer"
              onSubmit={(e) => { e.preventDefault(); void handlePrompt(input); }}
            >
              <input
                className="text-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Ciri to change OS style, check weather, save a note, or open an app…"
                aria-label="Message Ciri"
              />
              <button type="submit" className="btn primary" disabled={busy || !input.trim()}>
                <Icon name="send" size={14} /> Send
              </button>
            </form>
          </section>
        ) : (
          <section className="ai-hub-grid" aria-label="AI providers">
            {LUMEN_AI_PROVIDERS.map((ai) => (
              <article key={ai.id} className="surface ai-provider-card">
                <div className="ai-provider-top">
                  <span className="ai-provider-icon" style={{ borderColor: `color-mix(in srgb, ${ai.color} 45%, transparent)` }}>
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${ai.host}&sz=128`}
                      alt=""
                      width={28}
                      height={28}
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3>{ai.name}</h3>
                    <small>{ai.host}</small>
                  </div>
                  {ai.badge && <span className="store-tag">{ai.badge}</span>}
                </div>
                <p>{ai.desc}</p>
                <div style={{ display: "flex", gap: 7, marginTop: "auto" }}>
                  <a
                    className="btn primary"
                    style={{ flex: 1, minHeight: 34, fontSize: 11.5 }}
                    href={ai.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => logLaunch(`AI: ${ai.name}`, ai.url, "direct")}
                  >
                    Open <Icon name="external" size={12} />
                  </a>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
