import type { Metadata } from "next";
import { LumenPlay } from "@/components/lumen-play";

export const metadata: Metadata = {
  title: "Lumen-Play Console — Galaxy × Lumen OS",
  description: "PS5-inspired game launcher & cloud gaming hub combining Galaxy's 555 games with Lumen-Play.",
};

export default function PlayPage() {
  return <LumenPlay />;
}
