import type { Metadata } from "next";
import { ChangesClient } from "./changes-client";

export const metadata: Metadata = { title: "What's new — GalaxyV7 Fluid Glass", description: "Everything that changed in the Galaxy 7.1 Fluid Glass redesign." };

export default function ChangesPage() {
  return <ChangesClient />;
}
