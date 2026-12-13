import { jsx, jsxs } from "react/jsx-runtime";

export function cn(...values) {
  return values.flat(Infinity).filter((value) => typeof value === "string" && value.trim()).join(" ");
}

export function pick(values) {
  return Array.isArray(values) && values.length ? values[Math.floor(Math.random() * values.length)] : undefined;
}

export function Btn({ children, icon, variant = "outline", size = "sm", className = "", type = "button", ...props }) {
  const content = icon ? jsxs("span", { className: "sglr-btn-content", children: [icon, children] }) : children;
  return jsx("button", {
    ...props,
    type,
    className: `sglr-btn sglr-btn-${variant} sglr-btn-${size} ${className}`.trim(),
    children: content,
  });
}

let context;
let muted = false;
const voices = new Set();

export const audio = {
  setMuted(value) { muted = Boolean(value); if (muted) stopGameAudio(); },
  blip(frequency = 720, duration = 0.07, volume = 0.045, waveform = "sine") {
    if (muted || typeof window === "undefined") return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context ||= new AudioContextClass();
      if (context.state === "suspended") void context.resume().catch(() => {});
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime;
      const safeDuration = Math.max(0.025, Math.min(0.2, Number(duration) || 0.07));
      oscillator.type = ["sine", "triangle", "square", "sawtooth"].includes(waveform) ? waveform : "sine";
      oscillator.frequency.setValueAtTime(Math.max(80, Math.min(2400, Number(frequency) || 720)), start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, Math.min(0.12, Number(volume) || 0.045)), start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + safeDuration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      voices.add(oscillator);
      oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + safeDuration + 0.01);
    } catch { /* Audio is optional; gameplay remains usable when unavailable. */ }
  },
};

export function stopGameAudio() {
  for (const voice of voices) {
    try { voice.stop(); } catch { /* already stopped */ }
  }
  voices.clear();
}
