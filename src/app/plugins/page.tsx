import type { Metadata } from "next";
import { PluginsManager } from "@/components/plugins-manager";

export const metadata: Metadata = {
  title: "Plugins & Tweaks — GalaxyOS",
  description: "Linux Mint Cinnamon–style applets, desklets, extensions, and speed tweaks for GalaxyOS.",
};

export default function PluginsPage() {
  return <PluginsManager />;
}
