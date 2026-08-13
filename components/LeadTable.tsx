"use client";

import { useMemo, useState } from "react";
import type { Lead, Tier } from "@/lib/types";
import { formatDaysAgo, formatUsd } from "@/lib/format";

const TIER_STYLES: Record<Tier, string> = {
  Hot: "bg-gold/15 text-gold border-gold/40",
  Strong: "bg-green/15 text-green border-green/40",
  Watch: "bg-amber/15 text-amber border-amber/40",
  Hidden: "bg-red/10 text-red border-red/30",
};

const JOB_TYPE_LABEL: Record<Lead["jobType"], string> = {
  "New Building": "New Bldg",
  Demolition: "Demo",
  Alteration: "Alt",
};

function crimeColor(count: number | null): string {
  if (count === null) return "text-text-dim";
  if (count >= 16) return "text-red";
  if (count >= 6) return "text-amber";
  return "text-green";
}

interface LeadTableProps {
  leads: Lead[];
  selectedId?: string | null;
  onRowClick?: (lead: Lead) => void;
}

export function LeadTable({ leads, selectedId, onRowClick }: LeadTableProps) {
  const [showHidden, setShowHidden] = useState(false);

  const visible = useMemo(
    () => leads.filter((l) => showHidden || l.tier !== "Hidden"),
    [leads, showHidden]
  );
  const hiddenCount = leads.length - leads.filter((l) => l.tier !== "Hidden").length;

  return (
    <div className="rounded-lg border border-border bg-panel overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text">
          Ranked leads{" "}
          <span className="text-text-dim font-normal">
            ({visible.length})
          </span>
        </h2>
        {hiddenCount > 0 && (
          <button
            onClick={() => setShowHidden((v) => !v)}
            className="text-xs text-text-dim hover:text-text underline underline-offset-2 cursor-pointer"
          >
            {showHidden
              ? `Hide Watch-tier and below (${hiddenCount})`
              : `Show ${hiddenCount} hidden low-score lead${hiddenCount === 1 ? "" : "s"}`}
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-dim uppercase tracking-wide border-b border-border">
              <th className="px-4 py-2 font-medium">Score</th>
              <th className="px-4 py-2 font-medium">Project</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Est. cost</th>
              <th className="px-4 py-2 font-medium">Owner / Business</th>
              <th className="px-4 py-2 font-medium">Filed</th>
              <th className="px-4 py-2 font-medium">Crime 500m</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((lead) => (
              <tr
                key={lead.id}
                onClick={() => onRowClick?.(lead)}
                className={`border-b border-border last:border-0 cursor-pointer hover:bg-white/[0.03] transition-colors ${
                  selectedId === lead.id ? "bg-white/[0.05]" : ""
                }`}
              >
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-xs font-semibold ${TIER_STYLES[lead.tier]}`}
                  >
                    {lead.score}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="text-text font-medium">{lead.address}</div>
                  <div className="text-xs text-text-dim">
                    {lead.neighborhood ?? lead.borough}
                  </div>
                </td>
                <td className="px-4 py-3 text-text-dim">
                  {JOB_TYPE_LABEL[lead.jobType]}
                </td>
                <td className="px-4 py-3 text-text-dim">
                  {lead.estCost !== null ? formatUsd(lead.estCost) : "—"}
                </td>
                <td className="px-4 py-3 text-text-dim">{lead.ownerName}</td>
                <td className="px-4 py-3 text-text-dim whitespace-nowrap">
                  {formatDaysAgo(lead.daysAgo)}
                </td>
                <td className={`px-4 py-3 font-medium ${crimeColor(lead.crime?.total ?? null)}`}>
                  {lead.crimeAvailable ? lead.crime?.total ?? 0 : "—"}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-text-dim">
                  No leads match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
