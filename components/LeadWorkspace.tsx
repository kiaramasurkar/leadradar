"use client";

import { useMemo, useState } from "react";
import type { Lead } from "@/lib/types";
import { LeadTable } from "@/components/LeadTable";
import { LeadDetailDrawer } from "@/components/LeadDetailDrawer";

export function LeadWorkspace({ leads }: { leads: Lead[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const crimeRanked = useMemo(
    () =>
      leads
        .filter((l) => l.crimeAvailable && l.crime)
        .sort((a, b) => (b.crime?.total ?? 0) - (a.crime?.total ?? 0)),
    [leads]
  );

  const selectedLead = leads.find((l) => l.id === selectedId) ?? null;

  const crimePercentile = useMemo(() => {
    if (!selectedLead || !selectedLead.crimeAvailable) return null;
    const rank = crimeRanked.findIndex((l) => l.id === selectedLead.id);
    if (rank === -1) return null;
    return Math.max(1, Math.round(((rank + 1) / crimeRanked.length) * 100));
  }, [selectedLead, crimeRanked]);

  return (
    <>
      <LeadTable leads={leads} selectedId={selectedId} onRowClick={(lead) => setSelectedId(lead.id)} />
      {selectedLead && (
        <LeadDetailDrawer
          lead={selectedLead}
          crimePercentile={crimePercentile}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
}
