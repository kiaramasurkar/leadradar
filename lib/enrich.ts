import type { Lead } from "./types";
import { fetchCrimeCounts, geocodeAddress } from "./crime";

// Perf rule (Part C.3): only enrich the top-scored leads, not all ~200.
const TOP_N = 25;

/**
 * Adds real NYPD crime counts to the top-scored leads (crime factor is
 * neutral in the score passed to this function, so ranking here is by the
 * other four factors). Geocodes leads missing lat/lon first. Callers should
 * re-score the returned leads once crime data is in, since crime affects score.
 */
export async function enrichWithCrime(leads: Lead[]): Promise<Lead[]> {
  const sorted = [...leads].sort((a, b) => b.score - a.score);
  const top = sorted.slice(0, TOP_N);
  const rest = sorted.slice(TOP_N);

  const enrichedTop = await Promise.all(
    top.map(async (lead): Promise<Lead> => {
      let { lat, lon } = lead;
      if (lat === null || lon === null) {
        const geo = await geocodeAddress(lead.houseNo, lead.streetName, lead.borough);
        if (geo) {
          lat = geo.lat;
          lon = geo.lon;
        }
      }
      if (lat === null || lon === null) {
        // Never drop a real lead over a failed geocode — just mark crime unavailable.
        return { ...lead, lat, lon, crimeAvailable: false, crime: null };
      }
      try {
        const crime = await fetchCrimeCounts(lat, lon);
        return { ...lead, lat, lon, crimeAvailable: true, crime };
      } catch (err) {
        console.error(`Crime lookup failed for ${lead.address}:`, err);
        return { ...lead, lat, lon, crimeAvailable: false, crime: null };
      }
    })
  );

  return [...enrichedTop, ...rest];
}
