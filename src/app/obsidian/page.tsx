import type { Metadata } from "next";
import { ObsidianVault } from "@/components/obsidian-vault";

export const metadata: Metadata = {
  title: "Obsidian Vault — Omen",
  description: "Edit Markdown in a folder you explicitly select. Files stay local to your browser session and chosen vault.",
};

export default function ObsidianVaultPage() {
  return <ObsidianVault />;
}
