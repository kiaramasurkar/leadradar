import Anthropic from "@anthropic-ai/sdk";
import type { Lead } from "./types";
import { formatUsd } from "./format";

function contactName(lead: Lead): string {
  if (lead.ownerIsBusiness) return "team";
  const first = lead.ownerName.split(" ")[0];
  return first && lead.ownerName !== "Owner name not on filing" ? first : "there";
}

const JOB_DESCRIPTION: Record<Lead["jobType"], string> = {
  "New Building": "new building",
  Demolition: "demolition",
  Alteration: "alteration",
};

const OPENERS = [
  (lead: Lead) =>
    `I saw your ${JOB_DESCRIPTION[lead.jobType]} filing at ${lead.address} — congrats on getting it moving.`,
  (lead: Lead) =>
    `Your ${JOB_DESCRIPTION[lead.jobType]} project at ${lead.address} just showed up in NYC's public permit filings.`,
  (lead: Lead) =>
    `Noticed the ${JOB_DESCRIPTION[lead.jobType]} filing for ${lead.address} — good timing to get security lined up before the site fills up.`,
];

/** Deterministic template generator — the default, zero-key, zero-cost path (spec Part F). */
export function mockOutreach(lead: Lead): string {
  const opener = OPENERS[lead.score % OPENERS.length](lead);
  const theftCount = lead.crime ? lead.crime.burglary + lead.crime.larceny : null;
  const crimeLine =
    theftCount !== null
      ? `Sites at this stage sit exposed overnight for months, and this block specifically has seen ${theftCount} theft-related incidents within a quarter-mile in the past year (NYPD data).`
      : `Sites at this stage sit exposed overnight for months, often before an owner has security lined up.`;
  const costLine = lead.estCost ? ` on a project valued around ${formatUsd(lead.estCost)}` : "";

  return `Subject: Security for your ${lead.streetName} project

Hi ${contactName(lead)},

${opener}${costLine ? ` That's real exposure${costLine}.` : ""}

${crimeLine} The expensive part of a break-in isn't the theft — it's the few minutes before it, when someone tests the fence and realizes no one is watching. That's the window we close: Live Lion's operators watch your cameras live overnight and warn intruders off through on-site horns the moment they step on site, escalating to police if they stay. We work with your existing cameras, and stolen articles are insured up to $1M. Teams like Gilbane, Kushner, and Ray Builders already rely on us.

Worth a 10-minute call this week? Happy to send a free security snapshot for this exact site.

[Rep name]
Live Lion Security`;
}

const SYSTEM_PROMPT = `You write short, specific B2B outreach for Live Lion Security, a Brooklyn remote video-monitoring company (live overnight monitoring, horn deterrence, police escalation, works with existing cameras, $1M theft insurance, clients include Gilbane, Kushner, Ray Builders). Their brand voice: active security closes the window before a break-in, when intruders realize no one is watching. Reference the specific project and the real crime stats provided. 120 words max, no hype words, no em dashes, sound like a person.`;

async function liveOutreach(lead: Lead): Promise<string> {
  const client = new Anthropic();
  const theftCount = lead.crime ? lead.crime.burglary + lead.crime.larceny : null;
  const userPrompt = `Project: ${JOB_DESCRIPTION[lead.jobType]} at ${lead.address}, ${lead.borough}
Owner/business on filing: ${lead.ownerName}
Estimated cost: ${lead.estCost ? formatUsd(lead.estCost) : "not on file"}
Filed: ${lead.daysAgo} day(s) ago
Theft-related incidents within 500m in the past 12 months: ${theftCount ?? "unavailable"}

Write the outreach email.`;

  const response = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 400,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No text content in Claude response");
  return text.text;
}

const RATE_LIMIT_PER_HOUR = 10;
const rateLimitMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hourAgo = now - 60 * 60 * 1000;
  const timestamps = (rateLimitMap.get(ip) ?? []).filter((t) => t > hourAgo);
  if (timestamps.length >= RATE_LIMIT_PER_HOUR) {
    rateLimitMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return false;
}

function liveModeEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY) && process.env.MOCK_AI !== "true";
}

export async function generateOutreach(
  lead: Lead,
  clientIp: string
): Promise<{ email: string; mode: "live" | "mock"; rateLimited: boolean }> {
  if (!liveModeEnabled()) {
    return { email: mockOutreach(lead), mode: "mock", rateLimited: false };
  }
  if (isRateLimited(clientIp)) {
    return { email: mockOutreach(lead), mode: "mock", rateLimited: true };
  }
  try {
    const email = await liveOutreach(lead);
    return { email, mode: "live", rateLimited: false };
  } catch (err) {
    console.error("Live outreach generation failed, falling back to template:", err);
    return { email: mockOutreach(lead), mode: "mock", rateLimited: false };
  }
}
