import type { Metadata } from "next";
import { AppsCatalog } from "@/components/apps-catalog";

export const metadata: Metadata = {
  title: "App Store — GalaxyOS",
  description: "Install 55+ curated web apps into your Linux Mint Menu, rename apps, or add your own custom apps.",
};

export default function AppsPage() {
  return <AppsCatalog />;
}
