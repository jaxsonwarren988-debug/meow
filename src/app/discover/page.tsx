import type { Metadata } from "next";
import { GitHubDiscovery } from "@/components/github-discovery";

export const metadata: Metadata = { title: "GitHub Project Discovery — Omen", description: "Discover public Rust, Linux, WASM, terminal, and creative coding projects on GitHub." };
export default function GitHubDiscoveryPage() { return <GitHubDiscovery />; }
