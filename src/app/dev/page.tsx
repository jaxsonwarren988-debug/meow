import type { Metadata } from "next";
import { DevTools } from "@/components/dev-tools";

export const metadata: Metadata = {
  title: "Developer Tools — Omen",
  description: "JSON formatter, diff viewer, and browser storage information running locally in your tab.",
};

export default function DevToolsPage() {
  return <DevTools />;
}
