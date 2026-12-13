import { SlateBrowser } from "@/components/slate-browser";

export const metadata = { title: "Slate Browser — GalaxyV7" };

export default async function SlatePage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const params = await searchParams;
  return <SlateBrowser preview={Boolean(params.preview)} />;
}
