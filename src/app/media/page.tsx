import type { Metadata } from "next";
import { MediaPlayerApp } from "@/components/native-apps";

export const metadata: Metadata = { title: "media — Omen" };
export default function Page() { return <MediaPlayerApp />; }
