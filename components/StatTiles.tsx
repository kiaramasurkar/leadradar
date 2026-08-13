import { FileText, Flame, DollarSign, MapPinned } from "lucide-react";
import { formatUsdCompact } from "@/lib/format";

interface StatTilesProps {
  newPermits: number;
  hotLeadCount: number;
  hotLeadValue: number;
  topCrimeArea: { label: string; count: number } | null;
}

function Tile({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-panel p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2 text-text-dim">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <div className="text-2xl font-bold text-text">{value}</div>
      {sub && <div className="text-xs text-text-dim">{sub}</div>}
    </div>
  );
}

export function StatTiles({
  newPermits,
  hotLeadCount,
  hotLeadValue,
  topCrimeArea,
}: StatTilesProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Tile
        icon={<FileText className="h-4 w-4" />}
        label="New qualifying permits"
        value={String(newPermits)}
        sub="Last 30 days"
      />
      <Tile
        icon={<Flame className="h-4 w-4 text-gold" />}
        label="Hot leads right now"
        value={String(hotLeadCount)}
        sub="Score 80+"
      />
      <Tile
        icon={<DollarSign className="h-4 w-4" />}
        label="Combined value, hot leads"
        value={hotLeadValue > 0 ? formatUsdCompact(hotLeadValue) : "—"}
        sub="Estimated project cost"
      />
      <Tile
        icon={<MapPinned className="h-4 w-4 text-red" />}
        label="Highest-crime lead area"
        value={topCrimeArea ? topCrimeArea.label : "Pending"}
        sub={
          topCrimeArea
            ? `${topCrimeArea.count} incidents/500m`
            : "Crime enrichment not run yet"
        }
      />
    </div>
  );
}
