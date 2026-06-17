import GalleryGrid from "@/components/GalleryGrid";
import SectionHeading from "@/components/SectionHeading";
import { getSiteSettings } from "@/lib/data";

export async function generateMetadata() {
  const settings = await getSiteSettings();
  return { title: settings.galleryMetaTitle || "Gallery" };
}

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const settings = await getSiteSettings();

  return (
    <div className="container-shell page-shell">
      <SectionHeading
        kicker="Gallery"
        title={settings.galleryTitle || "Moments of prayer, friendship, and quiet wonder."}
        description={settings.galleryDescription || "A living visual archive of retreats, worship nights, and ministry gatherings."}
      />
      <div className="mt-12">
        <GalleryGrid images={settings.galleryImages} />
      </div>
    </div>
  );
}
