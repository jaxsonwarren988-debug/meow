import type { Metadata } from "next";
import { LumenChat } from "@/components/lumen-chat";

export const metadata: Metadata = {
  title: "Lumen Chat — Galaxy × Lumen OS",
  description: "Live PostgreSQL-backed community chat with Lux profile cosmetics and reactions.",
};

export default function ChatPage() {
  return <LumenChat />;
}
