import type { Borough, JobTypeCategory, Lead, ScoreBreakdown, Tier } from "./types";

/** Project value: log-scaled between anchor points, Part D. */
function scoreProjectValue(cost: number | null, jobType: JobTypeCategory): number {
  if (cost === null) {
    return jobType === "New Building" || jobType === "Demolition" ? 15 : 10;
  }
  const anchors: [number, number][] = [
    [300_000, 10],
    [1_000_000, 18],
    [5_000_000, 24],
    [20_000_000, 30],
  ];
  if (cost <= anchors[0][0]) return anchors[0][1];
  if (cost >= anchors[anchors.length - 1][0]) return anchors[anchors.length - 1][1];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [c0, p0] = anchors[i];
    const [c1, p1] = anchors[i + 1];
    if (cost >= c0 && cost <= c1) {
      const t = (Math.log(cost) - Math.log(c0)) / (Math.log(c1) - Math.log(c0));
      return p0 + t * (p1 - p0);
    }
  }
  return 10;
}

function scoreJobType(jobType: JobTypeCategory): number {
  if (jobType === "New Building") return 20;
  if (jobType === "Demolition") return 18;
  return 12; // Alteration
}

function scoreRecency(daysAgo: number): number {
  if (daysAgo <= 7) return 20;
  if (daysAgo <= 14) return 15;
  if (daysAgo <= 30) return 8;
  return 0;
}

function scoreCrime(crimeTotal: number | null): number {
  if (crimeTotal === null) return 8; // unavailable → neutral
  if (crimeTotal <= 5) return 5;
  if (crimeTotal <= 15) return 12;
  if (crimeTotal <= 30) return 17;
  return 20;
}

function scoreBorough(borough: Borough): number {
  if (borough === "Brooklyn") return 10;
  if (borough === "Queens" || borough === "Manhattan") return 7;
  return 5; // Bronx / Staten Island
}

export function tierForScore(score: number): Tier {
  if (score >= 80) return "Hot";
  if (score >= 60) return "Strong";
  if (score >= 40) return "Watch";
  return "Hidden";
}

export function computeScore(input: {
  estCost: number | null;
  jobType: JobTypeCategory;
  daysAgo: number;
  crimeTotal: number | null;
  borough: Borough;
}): { score: number; breakdown: ScoreBreakdown; tier: Tier } {
  const breakdown: ScoreBreakdown = {
    projectValue: scoreProjectValue(input.estCost, input.jobType),
    jobType: scoreJobType(input.jobType),
    recency: scoreRecency(input.daysAgo),
    crime: scoreCrime(input.crimeTotal),
    borough: scoreBorough(input.borough),
  };
  const score = Math.round(
    breakdown.projectValue +
      breakdown.jobType +
      breakdown.recency +
      breakdown.crime +
      breakdown.borough
  );
  return { score, breakdown, tier: tierForScore(score) };
}

/** Applies (or re-applies) scoring to a list of leads based on their current fields. */
export function scoreLeads(leads: Lead[]): Lead[] {
  return leads.map((lead) => {
    const { score, breakdown, tier } = computeScore({
      estCost: lead.estCost,
      jobType: lead.jobType,
      daysAgo: lead.daysAgo,
      crimeTotal: lead.crime?.total ?? null,
      borough: lead.borough,
    });
    return { ...lead, score, scoreBreakdown: breakdown, tier };
  });
}
