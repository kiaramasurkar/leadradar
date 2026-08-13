import { socrataFetch } from "./socrata";
import type { Borough, JobTypeCategory, Lead } from "./types";

const PRIMARY_DATASET = "w9ak-ipjd";
// The dataset's human-facing "Data" tab (verified with a real browser —
// Socrata's SPA silently falls back to the About tab for any other path,
// including the bare `/d/{id}` shorthand and a guessed `/data` path).
// There's no URL-addressable link to a single filtered row on this site —
// its in-page search box holds no state in the URL — so this lands on the
// live grid and the UI tells the user to search by job filing number there.
const PRIMARY_DATASET_URL =
  "https://data.cityofnewyork.us/Housing-Development/DOB-NOW-Build-Job-Application-Filings/w9ak-ipjd/data_preview";
// NOTE: verified during build (see scripts/probe.ts) that this legacy BIS
// dataset stopped receiving new issuances around 2020-06 — DOB NOW replaced
// it. Kept as a defensive fallback only; it will not surface fresh leads.
const FALLBACK_DATASET = "ipu4-2q9a";
const FALLBACK_DATASET_URL =
  "https://data.cityofnewyork.us/Housing-Development/DOB-Permit-Issuance/ipu4-2q9a/data_preview";

const LOOKBACK_DAYS = 30;
const COST_THRESHOLD = 300_000;

type SocrataRow = Record<string, string>;

function lookbackIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 19);
}

function normalizeBorough(raw: string | undefined): Borough | null {
  if (!raw) return null;
  const v = raw.trim().toUpperCase();
  if (v.startsWith("BROOK")) return "Brooklyn";
  if (v.startsWith("QUEEN")) return "Queens";
  if (v.startsWith("MANHATTAN") || v === "NEW YORK") return "Manhattan";
  if (v.startsWith("BRONX")) return "Bronx";
  if (v.startsWith("STATEN")) return "Staten Island";
  return null;
}

function normalizeJobType(raw: string | undefined): JobTypeCategory | null {
  if (!raw) return null;
  const v = raw.trim().toUpperCase();
  if (v === "NB" || v.startsWith("NEW BUILDING")) return "New Building";
  if (v === "DM" || v.includes("DEMOLITION")) return "Demolition";
  if (v === "A1" || v === "A2" || v === "A3" || v.startsWith("ALTERATION"))
    return "Alteration";
  return null;
}

function parseCost(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseCoord(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : null;
}

const JUNK_OWNER_NAMES = new Set(["", "N/A", "NA", "PR", "NONE", "UNKNOWN"]);

function pickOwnerName(row: SocrataRow): {
  name: string;
  isBusiness: boolean;
} {
  const biz = row.owner_s_business_name?.trim() ?? "";
  if (biz && !JUNK_OWNER_NAMES.has(biz.toUpperCase())) {
    return { name: biz, isBusiness: true };
  }
  const first = row.owner_first_name ?? row.owner_s_first_name ?? "";
  const last = row.owner_last_name ?? row.owner_s_last_name ?? "";
  const full = [first, last].map((s) => s.trim()).filter(Boolean).join(" ");
  if (full) return { name: full, isBusiness: false };
  return { name: "Owner name not on filing", isBusiness: false };
}

/** Strips the "-I1" / "-S1" filing-sequence suffix to get a stable per-project id. */
function baseJobNumber(jobFilingNumber: string): string {
  const idx = jobFilingNumber.lastIndexOf("-");
  return idx > 0 ? jobFilingNumber.slice(0, idx) : jobFilingNumber;
}

function daysSince(iso: string): number {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

function mapPrimaryRow(row: SocrataRow): Lead | null {
  const borough = normalizeBorough(row.borough);
  const jobType = normalizeJobType(row.job_type);
  const filingDate = row.filing_date;
  if (!borough || !jobType || !filingDate || !row.house_no || !row.street_name) {
    return null;
  }
  const owner = pickOwnerName(row);
  const jobFilingNumber = row.job_filing_number;
  return {
    id: baseJobNumber(jobFilingNumber),
    jobFilingNumber,
    houseNo: row.house_no,
    streetName: row.street_name,
    address: `${row.house_no} ${row.street_name}`.replace(/\s+/g, " ").trim(),
    borough,
    neighborhood: row.nta?.trim() || null,
    jobType,
    jobTypeRaw: row.job_type,
    estCost: parseCost(row.initial_cost),
    ownerName: owner.name,
    ownerIsBusiness: owner.isBusiness,
    filingDate,
    daysAgo: daysSince(filingDate),
    lat: parseCoord(row.latitude),
    lon: parseCoord(row.longitude),
    crimeAvailable: false,
    crime: null,
    score: 0,
    scoreBreakdown: {
      projectValue: 0,
      jobType: 0,
      recency: 0,
      crime: 0,
      borough: 0,
    },
    tier: "Hidden",
    sourceUrl: PRIMARY_DATASET_URL,
    source: "dob-now",
  };
}

function mapFallbackRow(row: SocrataRow): Lead | null {
  const borough = normalizeBorough(row.borough);
  const jobType = normalizeJobType(row.job_type);
  const filingDate = row.issuance_date;
  if (!borough || !jobType || !filingDate || !row.house__ || !row.street_name) {
    return null;
  }
  const owner = pickOwnerName(row);
  const jobNumber = row.job__;
  return {
    id: jobNumber,
    jobFilingNumber: jobNumber,
    houseNo: row.house__,
    streetName: row.street_name,
    address: `${row.house__} ${row.street_name}`.replace(/\s+/g, " ").trim(),
    borough,
    neighborhood: row.gis_nta_name?.trim() || null,
    jobType,
    jobTypeRaw: row.job_type,
    estCost: null,
    ownerName: owner.name,
    ownerIsBusiness: owner.isBusiness,
    filingDate,
    daysAgo: daysSince(filingDate),
    lat: parseCoord(row.gis_latitude),
    lon: parseCoord(row.gis_longitude),
    crimeAvailable: false,
    crime: null,
    score: 0,
    scoreBreakdown: {
      projectValue: 0,
      jobType: 0,
      recency: 0,
      crime: 0,
      borough: 0,
    },
    tier: "Hidden",
    sourceUrl: FALLBACK_DATASET_URL,
    source: "bis",
  };
}

async function fetchPrimary(): Promise<Lead[]> {
  const since = lookbackIso(LOOKBACK_DAYS);
  const where = `filing_date > '${since}' AND (job_type in('New Building','Full Demolition') OR job_type like 'Alteration%')`;
  const url = `https://data.cityofnewyork.us/resource/${PRIMARY_DATASET}.json?$where=${encodeURIComponent(
    where
  )}&$order=filing_date DESC&$limit=200`;
  const rows = await socrataFetch<SocrataRow>(url);
  return rows.map(mapPrimaryRow).filter((l): l is Lead => l !== null);
}

async function fetchFallback(): Promise<Lead[]> {
  const since = lookbackIso(LOOKBACK_DAYS);
  const where = `issuance_date > '${since}' AND job_type in('NB','DM','A1')`;
  const url = `https://data.cityofnewyork.us/resource/${FALLBACK_DATASET}.json?$where=${encodeURIComponent(
    where
  )}&$order=issuance_date DESC&$limit=200`;
  const rows = await socrataFetch<SocrataRow>(url);
  return rows.map(mapFallbackRow).filter((l): l is Lead => l !== null);
}

/** Cost/job-type qualification filter, applied after fetch per spec Part C. */
function qualifies(lead: Lead): boolean {
  if (lead.estCost !== null) return lead.estCost >= COST_THRESHOLD;
  // No cost on file: NB/Demolition are inherently large, keep them.
  // Alterations without a cost figure are too noisy to trust — drop.
  return lead.jobType === "New Building" || lead.jobType === "Demolition";
}

function dedupe(leads: Lead[]): Lead[] {
  const byProject = new Map<string, Lead>();
  for (const lead of leads) {
    const existing = byProject.get(lead.id);
    if (!existing || new Date(lead.filingDate) > new Date(existing.filingDate)) {
      byProject.set(lead.id, lead);
    }
  }
  return [...byProject.values()];
}

export interface FetchLeadsResult {
  leads: Lead[];
  usedFallback: boolean;
}

export async function fetchLeads(): Promise<FetchLeadsResult> {
  let raw: Lead[];
  let usedFallback = false;
  try {
    raw = await fetchPrimary();
  } catch (err) {
    console.error("Primary permits source failed, trying fallback:", err);
    usedFallback = true;
    raw = await fetchFallback();
  }
  const qualified = raw.filter(qualifies);
  const deduped = dedupe(qualified);
  deduped.sort((a, b) => new Date(b.filingDate).getTime() - new Date(a.filingDate).getTime());
  return { leads: deduped, usedFallback };
}
