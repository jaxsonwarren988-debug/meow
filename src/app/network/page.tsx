import type { Metadata } from "next";
import { SecurityTools } from "@/components/security-tools";

export const metadata: Metadata = {
  title: "Network & Security Toolkit — Omen",
  description: "Honest browser-based DNS, RDAP, URL inspection and local packet-capture file analysis.",
};

export default function NetworkPage() {
  return <SecurityTools />;
}
