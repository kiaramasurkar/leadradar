"use client";

import { useEffect, useRef, useState } from "react";
import { X, MapPin, ExternalLink, Zap, Copy, Check } from "lucide-react";
import type { Lead, Tier } from "@/lib/types";
import { formatDaysAgo, formatUsd } from "@/lib/format";

const TIER_STYLES: Record<Tier, string> = {
  Hot: "bg-gold/15 text-gold border-gold/40",
  Strong: "bg-green/15 text-green border-green/40",
  Watch: "bg-amber/15 text-amber border-amber/40",
  Hidden: "bg-red/10 text-red border-red/30",
};

const JOB_TYPE_LABEL: Record<Lead["jobType"], string> = {
  "New Building": "New Building",
  Demolition: "Demolition",
  Alteration: "Alteration",
};

const SCORE_FACTORS: { key: keyof Lead["scoreBreakdown"]; label: string; max: number }[] = [
  { key: "projectValue", label: "Project value", max: 30 },
  { key: "jobType", label: "Job type", max: 20 },
  { key: "recency", label: "Recency", max: 20 },
  { key: "crime", label: "Local crime density", max: 20 },
  { key: "borough", label: "Borough proximity", max: 10 },
];

function googleMapsUrl(lead: Lead): string {
  const query =
    lead.lat !== null && lead.lon !== null
      ? `${lead.lat},${lead.lon}`
      : `${lead.address}, ${lead.borough}, NY`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function TypewriterText({ text }: { text: string }) {
  const [shown, setShown] = useState("");

  useEffect(() => {
    setShown("");
    let i = 0;
    const id = setInterval(() => {
      i += 3;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, 12);
    return () => clearInterval(id);
  }, [text]);

  return <pre className="whitespace-pre-wrap font-sans text-sm text-text leading-relaxed">{shown}</pre>;
}

interface LeadDetailDrawerProps {
  lead: Lead;
  crimePercentile: number | null;
  onClose: () => void;
}

export function LeadDetailDrawer({ lead, crimePercentile, onClose }: LeadDetailDrawerProps) {
  const [outreach, setOutreach] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const requestedFor = useRef<string | null>(null);

  useEffect(() => {
    setOutreach(null);
    setError(null);
    setCopied(false);
  }, [lead.id]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    requestedFor.current = lead.id;
    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data = await res.json();
      if (requestedFor.current === lead.id) setOutreach(data.email);
    } catch {
      if (requestedFor.current === lead.id) setError("Could not generate outreach. Try again.");
    } finally {
      if (requestedFor.current === lead.id) setLoading(false);
    }
  }

  async function handleCopy() {
    if (!outreach) return;
    await navigator.clipboard.writeText(outreach);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const crime = lead.crime;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative h-full w-full max-w-lg overflow-y-auto border-l border-border bg-panel">
        <div className="sticky top-0 z-10 border-b border-border bg-panel px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-text font-semibold">
                {lead.address}
                <a
                  href={googleMapsUrl(lead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-normal text-gold hover:underline"
                >
                  <MapPin className="h-3 w-3" />
                  View on Google Maps
                </a>
              </div>
              <div className="text-xs text-text-dim mt-0.5">
                {lead.neighborhood ?? lead.borough} · {lead.borough}
              </div>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded-md p-1 text-text-dim hover:text-text hover:bg-white/5"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-sm font-semibold ${TIER_STYLES[lead.tier]}`}
            >
              {lead.score}
            </span>
            <span className="text-xs text-text-dim">{lead.tier} tier</span>
          </div>
        </div>

        <div className="px-5 py-5 flex flex-col gap-6">
          {/* Score breakdown */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim mb-3">
              Score breakdown
            </h3>
            <div className="flex flex-col gap-2.5">
              {SCORE_FACTORS.map((f) => {
                const value = lead.scoreBreakdown[f.key];
                const pct = Math.min(100, (value / f.max) * 100);
                return (
                  <div key={f.key}>
                    <div className="flex justify-between text-xs text-text-dim mb-1">
                      <span>{f.label}</span>
                      <span className="text-text">
                        {value.toFixed(value % 1 === 0 ? 0 : 1)} / {f.max}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border overflow-hidden">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Security Risk Snapshot */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim mb-3">
              Security risk snapshot
            </h3>
            {lead.crimeAvailable && crime ? (
              <div className="rounded-lg border border-border bg-bg p-3.5">
                <p className="text-sm text-text mb-2">Within 500m, last 12 months (NYPD data):</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-text-dim mb-3">
                  <div className="flex justify-between">
                    <span>Burglary</span>
                    <span className="text-text font-medium">{crime.burglary}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Larceny</span>
                    <span className="text-text font-medium">{crime.larceny}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Criminal mischief</span>
                    <span className="text-text font-medium">{crime.criminalMischief}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Trespass</span>
                    <span className="text-text font-medium">{crime.trespass}</span>
                  </div>
                </div>
                {crimePercentile !== null && (
                  <p className="text-xs text-text-dim border-t border-border pt-2">
                    This site is in the top {crimePercentile}% of theft-exposure among current leads.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-bg p-3.5 text-sm text-text-dim">
                Crime data unavailable for this address — geocoding or the NYPD lookup didn't return a
                result. Score used a neutral default for this factor.
              </div>
            )}
          </section>

          {/* Filing facts */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim mb-3">
              Filing facts
            </h3>
            <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              <dt className="text-text-dim">Job number</dt>
              <dd className="text-text text-right">{lead.jobFilingNumber}</dd>
              <dt className="text-text-dim">Type</dt>
              <dd className="text-text text-right">{JOB_TYPE_LABEL[lead.jobType]}</dd>
              <dt className="text-text-dim">Owner / business</dt>
              <dd className="text-text text-right">{lead.ownerName}</dd>
              <dt className="text-text-dim">Est. cost</dt>
              <dd className="text-text text-right">
                {lead.estCost !== null ? formatUsd(lead.estCost) : "Not on file"}
              </dd>
              <dt className="text-text-dim">Filed</dt>
              <dd className="text-text text-right">{formatDaysAgo(lead.daysAgo)}</dd>
            </dl>
            <a
              href={lead.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-gold hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              Open live data table on data.cityofnewyork.us
            </a>
            <p className="mt-1 text-xs text-text-dim">
              Search {lead.jobFilingNumber} there to jump straight to this filing — NYC Open Data
              doesn&apos;t support linking directly to a single row.
            </p>
          </section>

          {/* Outreach */}
          <section>
            {!outreach && (
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-bg hover:bg-gold/90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Zap className="h-4 w-4" />
                {loading ? "Drafting outreach…" : "Generate Outreach"}
              </button>
            )}
            {error && <p className="mt-2 text-xs text-red">{error}</p>}
            {outreach && (
              <div className="rounded-lg border border-border bg-bg p-4">
                <TypewriterText text={outreach} />
                <button
                  onClick={handleCopy}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs text-text-dim hover:text-text hover:border-gold/40"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
            <p className="mt-2 text-xs text-text-dim">
              Permits list names, not contact info — rep finds the contact (LinkedIn/company site) and
              sends. Human in the loop by design.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
