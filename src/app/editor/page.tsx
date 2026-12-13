import type { Metadata } from "next";
import { EditorApp } from "@/components/native-apps";

export const metadata: Metadata = { title: "editor — Omen" };
export default function Page() { return <EditorApp />; }
