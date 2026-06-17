import SectionHeading from "@/components/SectionHeading";
import RetreatCard from "@/components/RetreatCard";
import { getRetreats, getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function RetreatsPage() {
  const [retreats, settings] = await Promise.all([getRetreats(), getSiteSettings()]);

  return (
    <div className="container-shell page-shell">
      <SectionHeading
        kicker="Retreats"
        title={settings.retreatsPageTitle || "Upcoming experiences for renewal, silence, worship, and formation."}
        description={settings.retreatsPageDescription || "Each retreat is intentionally designed with space for guided prayer, friendship, rest, and practical formation."}
      />
      {retreats.length ? (
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {retreats.map((retreat) => (
            <RetreatCard key={retreat._id} retreat={retreat} />
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-[28px] border border-white/10 bg-white/[0.045] p-8 text-white/62">
          No retreats have been published yet.
        </div>
      )}
    </div>
  );
}
