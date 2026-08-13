import { Header } from "@/components/Header";
import { StatTiles } from "@/components/StatTiles";
import { HowItWorks } from "@/components/HowItWorks";
import { LeadWorkspace } from "@/components/LeadWorkspace";
import { fetchLeads } from "@/lib/pipeline";
import { scoreLeads } from "@/lib/score";
import { enrichWithCrime } from "@/lib/enrich";

export default async function Home() {
  const { leads: rawLeads } = await fetchLeads();
  // First pass ranks by the four non-crime factors (crime scores neutral)
  // so we know which leads are worth spending crime-API calls on.
  const preScored = scoreLeads(rawLeads);
  const enriched = await enrichWithCrime(preScored);
  const leads = scoreLeads(enriched).sort((a, b) => b.score - a.score);

  const hotLeads = leads.filter((l) => l.tier === "Hot");
  const hotLeadValue = hotLeads.reduce((sum, l) => sum + (l.estCost ?? 0), 0);

  const crimeRanked = leads
    .filter((l) => l.crimeAvailable && l.crime)
    .sort((a, b) => (b.crime?.total ?? 0) - (a.crime?.total ?? 0));
  const topCrimeArea = crimeRanked[0]
    ? {
        label: crimeRanked[0].neighborhood ?? crimeRanked[0].borough,
        count: crimeRanked[0].crime?.total ?? 0,
      }
    : null;

  return (
    <div className="flex flex-col flex-1">
      <Header lastRefreshed={new Date()} />
      <div className="mx-auto max-w-7xl w-full px-6 py-6 flex flex-col gap-6">
        <StatTiles
          newPermits={leads.length}
          hotLeadCount={hotLeads.length}
          hotLeadValue={hotLeadValue}
          topCrimeArea={topCrimeArea}
        />
        <HowItWorks />
        <LeadWorkspace leads={leads} />
      </div>
    </div>
  );
}
