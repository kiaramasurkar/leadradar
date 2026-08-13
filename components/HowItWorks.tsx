import { FileSearch, Gauge, Mail } from "lucide-react";

const steps = [
  {
    icon: FileSearch,
    number: "①",
    text: "NYC permit filings, refreshed automatically",
  },
  {
    icon: Gauge,
    number: "②",
    text: "Scored by project size, urgency & real NYPD crime data",
  },
  {
    icon: Mail,
    number: "③",
    text: "Outreach drafted, ready to send",
  },
];

export function HowItWorks() {
  return (
    <div className="rounded-lg border border-border bg-panel px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-text-dim">
      {steps.map((step, i) => (
        <div key={step.text} className="flex items-center gap-2">
          <span className="flex items-center gap-2">
            <step.icon className="h-4 w-4 text-gold shrink-0" />
            <span>
              <span className="text-text font-medium">{step.number} </span>
              {step.text}
            </span>
          </span>
          {i < steps.length - 1 && (
            <span className="text-border hidden sm:inline">→</span>
          )}
        </div>
      ))}
    </div>
  );
}
