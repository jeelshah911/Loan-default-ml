import { type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
import type { RiskLevel } from "../../types";

const riskClasses: Record<RiskLevel, string> = {
  Low: "bg-ledger/10 text-ledger dark:bg-ledger/20 dark:text-ledger-soft border-ledger/30",
  Medium: "bg-brass/10 text-brass dark:bg-brass/20 border-brass/30",
  High: "bg-brick/10 text-brick dark:bg-brick/20 border-brick/30",
};

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider",
        riskClasses[level],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {level} risk
    </span>
  );
}

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-ink/15 dark:border-paper/15 px-2.5 py-0.5 text-xs font-medium text-ink-mute",
        className
      )}
      {...props}
    />
  );
}
