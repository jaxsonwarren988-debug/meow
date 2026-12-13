import type { Metadata } from "next";
import { Planner } from "@/components/planner";

export const metadata: Metadata = {
  title: "Calendar & Tasks — Omen",
  description: "Plan tasks and jot quick notes backed by the sandboxed virtual filesystem.",
};

export default function PlannerPage() {
  return <Planner />;
}
