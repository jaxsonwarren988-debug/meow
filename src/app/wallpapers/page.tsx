import { SiteHeader } from "@/components/site-header";
import { WallpaperStudio } from "@/components/wallpaper-studio";

export const metadata = {
  title: "Wallpapers & DesktopHut Live — GalaxyOS",
  description: "Browse 25,000+ live wallpapers from DesktopHut alongside bundled 4K masters and SafeSearch 4K photos.",
};

export default function WallpapersPage() {
  return (
    <>
      <SiteHeader />
      <main className="page page-wide">
        <WallpaperStudio />
      </main>
    </>
  );
}
