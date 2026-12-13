import type { Metadata } from "next";
import { FileExplorer } from "@/components/file-explorer";

export const metadata: Metadata = {
  title: "Virtual File Explorer — GalaxyOS",
  description: "Browse and edit sandboxed virtual files synchronized with the GalaxyOS Linux terminal.",
};

export default function FilesPage() {
  return <FileExplorer />;
}
