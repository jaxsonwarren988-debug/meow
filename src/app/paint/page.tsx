import type { Metadata } from "next";
import { PaintApp } from "@/components/native-apps";

export const metadata: Metadata = { title: "paint — Omen" };
export default function Page() { return <PaintApp />; }
