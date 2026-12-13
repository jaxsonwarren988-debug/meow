import type { Metadata } from "next";
import { GalleryApp } from "@/components/native-apps";

export const metadata: Metadata = { title: "gallery — Omen" };
export default function Page() { return <GalleryApp />; }
