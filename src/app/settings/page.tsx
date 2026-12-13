import { SettingsPanel } from "@/components/settings-panel";
export const metadata = { title: "Settings — GalaxyV7" };
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  return <SettingsPanel initialTab={params.tab}/>;
}
