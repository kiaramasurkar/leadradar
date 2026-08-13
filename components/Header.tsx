import { Shield, Radio } from "lucide-react";

export function Header({ lastRefreshed }: { lastRefreshed: Date }) {
  const timestamp = lastRefreshed.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/New_York",
  });

  return (
    <header className="border-b border-border">
      <div className="mx-auto max-w-7xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield className="h-7 w-7 text-gold shrink-0" strokeWidth={2} />
          <div>
            <h1 className="text-lg font-bold tracking-wide text-text">
              LEADRADAR
            </h1>
            <p className="text-xs text-text-dim">
              Permit-to-Prospect Engine — built for Live Lion Security
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-green/30 bg-green/10 px-3 py-1 text-xs font-medium text-green">
            <Radio className="h-3 w-3" />
            LIVE PUBLIC DATA — NYC Open Data
          </span>
          <span className="text-xs text-text-dim whitespace-nowrap">
            Refreshed {timestamp} ET
          </span>
        </div>
      </div>
    </header>
  );
}
