import { socrataFetch } from "./socrata";
import type { CrimeCounts } from "./types";

const CRIME_DATASET = "5uac-w243";
const CRIME_WINDOW_DAYS = 365;
const RADIUS_METERS = 500;

interface CrimeCountRow {
  ofns_desc: string;
  n: string;
}

function sinceIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 19);
}

function categorize(ofnsDesc: string): keyof Omit<CrimeCounts, "total"> | null {
  const v = ofnsDesc.toUpperCase();
  if (v.includes("BURGLARY")) return "burglary";
  if (v.includes("LARCENY")) return "larceny";
  if (v.includes("CRIMINAL MISCHIEF")) return "criminalMischief";
  if (v.includes("TRESPASS")) return "trespass";
  return null;
}

/** Theft-relevant NYPD complaint counts within RADIUS_METERS of a point, last 12mo. */
export async function fetchCrimeCounts(lat: number, lon: number): Promise<CrimeCounts> {
  const since = sinceIso(CRIME_WINDOW_DAYS);
  const where =
    `within_circle(lat_lon, ${lat}, ${lon}, ${RADIUS_METERS}) ` +
    `AND cmplnt_fr_dt > '${since}' ` +
    `AND (ofns_desc like '%BURGLARY%' OR ofns_desc like '%LARCENY%' ` +
    `OR ofns_desc like '%CRIMINAL MISCHIEF%' OR ofns_desc like '%TRESPASS%')`;
  const url =
    `https://data.cityofnewyork.us/resource/${CRIME_DATASET}.json` +
    `?$select=ofns_desc,count(*) as n&$where=${encodeURIComponent(where)}&$group=ofns_desc`;

  const rows = await socrataFetch<CrimeCountRow>(url);
  const counts: CrimeCounts = { burglary: 0, larceny: 0, criminalMischief: 0, trespass: 0, total: 0 };
  for (const row of rows) {
    const n = Number.parseInt(row.n, 10);
    if (!Number.isFinite(n)) continue;
    const category = categorize(row.ofns_desc);
    if (category) counts[category] += n;
    counts.total += n;
  }
  return counts;
}

interface GeoCoords {
  lat: number;
  lon: number;
}

// In-memory per-address cache, per spec Part C.2 — persists for the life of
// the server process, avoids re-geocoding the same address on every request.
const geocodeCache = new Map<string, GeoCoords | null>();

/** NYC GeoSearch (NYC Planning) address -> lat/lon. No key required. */
export async function geocodeAddress(
  houseNo: string,
  streetName: string,
  borough: string
): Promise<GeoCoords | null> {
  const key = `${houseNo} ${streetName}, ${borough}`.toUpperCase();
  if (geocodeCache.has(key)) return geocodeCache.get(key) ?? null;

  const text = encodeURIComponent(`${houseNo} ${streetName}, ${borough}, NY`);
  const url = `https://geosearch.planninglabs.nyc/v2/search?text=${text}&size=1`;

  let result: GeoCoords | null = null;
  try {
    const res = await fetch(url, { next: { revalidate: 43200 } });
    if (res.ok) {
      const data = await res.json();
      const coords = data?.features?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        result = { lon: coords[0], lat: coords[1] };
      }
    }
  } catch (err) {
    console.error(`Geocode failed for "${key}":`, err);
  }

  geocodeCache.set(key, result);
  return result;
}
