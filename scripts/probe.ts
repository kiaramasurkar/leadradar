/**
 * Run with: npx tsx scripts/probe.ts
 * Fetches a few rows from each Socrata dataset used by LeadRadar and prints
 * field names + sample values, so pipeline code can be written against
 * confirmed column names instead of assumed ones.
 */

const APP_TOKEN = process.env.SOCRATA_APP_TOKEN;

async function probe(name: string, url: string) {
  console.log(`\n=== ${name} ===`);
  console.log(url);
  try {
    const res = await fetch(url, {
      headers: APP_TOKEN ? { "X-App-Token": APP_TOKEN } : undefined,
    });
    console.log("status:", res.status);
    if (!res.ok) {
      const text = await res.text();
      console.log("body:", text.slice(0, 500));
      return;
    }
    const rows = (await res.json()) as Record<string, unknown>[];
    console.log("row count:", rows.length);
    if (rows[0]) {
      console.log("fields:", Object.keys(rows[0]));
      console.log("sample row:", JSON.stringify(rows[0], null, 2));
    } else {
      console.log("(no rows returned)");
    }
  } catch (err) {
    console.log("ERROR:", err);
  }
}

async function main() {
  // 1. DOB NOW: Build Job Application Filings (primary permits source)
  await probe(
    "DOB NOW Job Application Filings (w9ak-ipjd)",
    "https://data.cityofnewyork.us/resource/w9ak-ipjd.json?$limit=3&$order=filing_date DESC"
  );

  // 2. DOB Permit Issuance / BIS (fallback permits source, has lat/long)
  await probe(
    "DOB Permit Issuance BIS (ipu4-2q9a)",
    "https://data.cityofnewyork.us/resource/ipu4-2q9a.json?$limit=3&$order=issuance_date DESC"
  );

  // 3. NYPD Complaint Data Current (YTD) — crime risk snapshot
  await probe(
    "NYPD Complaint Data Current YTD (5uac-w243)",
    "https://data.cityofnewyork.us/resource/5uac-w243.json?$limit=3&$order=cmplnt_fr_dt DESC"
  );

  // 4. NYC GeoSearch (address -> lat/lon), not Socrata but confirm shape too
  await probe(
    "NYC GeoSearch (planninglabs)",
    "https://geosearch.planninglabs.nyc/v2/search?text=1%20Centre%20St%2C%20Manhattan%2C%20NY&size=1"
  );
}

main();
