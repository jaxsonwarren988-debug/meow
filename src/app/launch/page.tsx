import { redirect } from "next/navigation";
import { AppViewer } from "@/components/app-viewer";
import { internalAppUrl, safeResource } from "@/lib/connections";
export const metadata = { title: "Launch — GalaxyV7" };
export default async function LaunchPage({ searchParams }: { searchParams: Promise<{ resource?: string; name?: string }> }) {
  const params = await searchParams;
  const local = params.resource ? internalAppUrl(params.resource) : null;
  if (local) redirect(local);
  const resource = params.resource ? safeResource(params.resource) : null;
  return <AppViewer resource={resource || ""} name={params.name || ""}/>;
}
