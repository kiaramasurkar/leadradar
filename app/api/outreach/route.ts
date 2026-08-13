import { NextRequest, NextResponse } from "next/server";
import type { Lead } from "@/lib/types";
import { generateOutreach } from "@/lib/outreach";

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

export async function POST(req: NextRequest) {
  let lead: Lead | undefined;
  try {
    const body = await req.json();
    lead = body?.lead;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!lead || typeof lead.address !== "string") {
    return NextResponse.json({ error: "Missing lead" }, { status: 400 });
  }

  const result = await generateOutreach(lead, clientIp(req));
  return NextResponse.json(result);
}
