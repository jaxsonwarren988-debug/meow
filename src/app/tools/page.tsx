import type { Metadata } from "next";
import { ToolsHub } from "@/components/tools-hub";

export const metadata: Metadata = {
  title: "Utilities Hub — GalaxyOS",
  description: "Calculator, Pomodoro focus timer, virtual filesystem notes, system monitor, and unit converter.",
};

export default function ToolsPage() {
  return <ToolsHub />;
}
