import type { Metadata } from "next";
import { PluginManager } from "@/components/plugin-manager";

export const metadata: Metadata = {
  title: "Plugin Catalog — Omen",
  description: "Permission-gated local plugin catalog with sandboxed previews and no remote code execution.",
};

export default function PluginCatalogPage() {
  return <PluginManager />;
}
