export type Borough =
  | "Brooklyn"
  | "Queens"
  | "Manhattan"
  | "Bronx"
  | "Staten Island";

export type JobTypeCategory = "New Building" | "Demolition" | "Alteration";

export type Tier = "Hot" | "Strong" | "Watch" | "Hidden";

export interface CrimeCounts {
  burglary: number;
  larceny: number;
  criminalMischief: number;
  trespass: number;
  total: number;
}

export interface ScoreBreakdown {
  projectValue: number;
  jobType: number;
  recency: number;
  crime: number;
  borough: number;
}

export interface Lead {
  id: string;
  jobFilingNumber: string;
  houseNo: string;
  streetName: string;
  address: string;
  borough: Borough;
  neighborhood: string | null;
  jobType: JobTypeCategory;
  jobTypeRaw: string;
  estCost: number | null;
  ownerName: string;
  ownerIsBusiness: boolean;
  filingDate: string;
  daysAgo: number;
  lat: number | null;
  lon: number | null;
  crimeAvailable: boolean;
  crime: CrimeCounts | null;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  tier: Tier;
  sourceUrl: string;
  source: "dob-now" | "bis";
}
