import type { Metadata } from "next";
import { BrowserDevToolkit } from "@/components/browser-dev-toolkit";

export const metadata: Metadata = { title: "Browser Dev Toolkit — Omen", description: "Local-only IPv4 CIDR, Web Crypto digest, UTF-8 Base64, and pasted HTTP header utilities." };
export default function BrowserDevToolsPage() { return <BrowserDevToolkit />; }
