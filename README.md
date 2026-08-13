# LeadRadar

**Permit-to-Prospect Engine - turning NYC public records into ranked sales leads.**

Built for Live Lion Security, a Brooklyn overnight video-monitoring company whose best customers are construction sites. Every one of those customers announces itself weeks in advance as a public DOB permit filing. LeadRadar finds those filings, scores them, and drafts the outreach.

**Live demo:** https://livelion.vercel.app

---

## What it does

1. **Finds leads.** Pulls fresh NYC construction permit filings (new buildings, demolitions, major alterations) from NYC Open Data. Owner and business names come straight off the public filing.
2. **Scores them.** Ranks every lead 0 to 100 on estimated job cost, project type, filing recency, real local crime density, and borough proximity.
3. **Sells for them.** Generates a per-lead Security Risk Snapshot from NYPD complaint data within 500m of the site, then drafts a personalized outreach email citing that block's actual theft numbers.

All of it runs on free public data. No fabricated leads, ever.

---

## Scoring model

| Factor | Weight | Logic |
|---|---|---|
| Project value | 30 | Log-scaled from $300K to $20M+ |
| Job type | 20 | New Building 20, Demolition 18, Major Alteration 12 |
| Recency | 20 | Filed within 7 days scores highest, since a fresh filing means about to break ground |
| Local crime density | 20 | Theft-relevant NYPD complaints within 500m over 12 months |
| Borough proximity | 10 | Brooklyn weighted highest |

Tiers: 80+ Hot, 60-79 Strong, 40-59 Watch. The full breakdown is visible in the UI drawer for every lead, so no score is a black box.

---

## Architecture

```
NYC Open Data (Socrata SODA APIs)
   |-- DOB permit filings
   |-- NYPD complaint data
                |
                v
   lib/pipeline.ts   fetch -> filter -> dedupe -> geocode -> score
                |
                v
   Server Component renders the ranked lead table
                |
                v
   Lead drawer -> Risk Snapshot -> /api/outreach -> drafted email
```

**Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, deployed on Vercel.

**Data sources:** NYC DOB job application filings and permit issuance, NYPD Complaint Data (Current YTD), and NYC Planning GeoSearch for geocoding. No API key required.

---

## Engineering decisions worth naming

- **Enrich selectively.** Crime data is fetched only for the top 25 scored leads, in parallel via `Promise.all`, rather than for all 200 pulled. Enrichment is the expensive step, so it only runs where it changes the ranking.
- **Cache instead of cron.** Open data is fetched with a 12-hour `revalidate`, so the feed refreshes itself without a scheduled job. Geocode lookups are memoized per address.
- **Keys never reach the client.** The Anthropic call sits behind an API route with the key in a server-side env var, plus in-memory rate limiting. A deterministic mock mode means the public link works fully with no key set and no cost.
- **Degrade, do not drop.** If geocoding fails for an address, the lead is kept and its crime data marked unavailable. A real lead is never lost to a lookup failure.
- **Human in the loop by design.** Permit records carry names, not contact details. The tool finds, scores, and drafts. A person reviews and sends.

---

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

Optional environment variables:

```
ANTHROPIC_API_KEY=      # omit to run in mock mode
MOCK_AI=true            # deterministic template drafts, no API cost
SOCRATA_APP_TOKEN=      # optional, removes NYC Open Data rate throttling
```

---

Built by [Kiara Masurkar](https://github.com/kiaramasurkar).
