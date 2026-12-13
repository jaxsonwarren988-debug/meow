import type { Metadata } from "next";
import { LumenAiHub } from "@/components/lumen-ai";

export const metadata: Metadata = {
  title: "Ciri & AI Hub — Galaxy × Lumen OS",
  description: "Built-in Ciri OS assistant plus 12 AI providers from Lumen.",
};

export default function AiPage() {
  return <LumenAiHub />;
}
