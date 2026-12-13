import type { Metadata } from "next";
import { WebTerminal } from "@/components/web-terminal";

export const metadata: Metadata = {
  title: "Linux Terminal (Sandboxed) — GalaxyOS",
  description: "Interactive xterm.js Linux-like browser terminal with a persistent sandboxed virtual filesystem.",
};

export default function TerminalPage() {
  return <WebTerminal />;
}
