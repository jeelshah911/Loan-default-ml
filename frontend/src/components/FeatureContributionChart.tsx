import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FeatureContribution } from "../types";

const prettyName = (name: string) =>
  name
    .replace(/_/g, " ")
    .replace("EmploymentType", "Employment: ")
    .replace("MaritalStatus", "Marital: ")
    .replace("CreditScoreBin", "Credit band: ")
    .replace("HasMortgage", "Mortgage: ")
    .replace("HasDependents", "Dependents: ")
    .replace("LoanPurpose", "Purpose: ");

export function FeatureContributionChart({ factors }: { factors: FeatureContribution[] }) {
  const data = [...factors]
    .sort((a, b) => Math.abs(a.contribution) - Math.abs(b.contribution))
    .map((f) => ({
      name: prettyName(f.feature),
      value: f.contribution,
      direction: f.direction,
    }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={150}
          tick={{ fontSize: 12, fill: "var(--color-ink-mute)" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => [Number(value).toFixed(3), "Contribution to log-odds"]}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid var(--color-line)",
            fontSize: 12,
            fontFamily: "var(--font-mono)",
          }}
        />
        <Bar dataKey="value" radius={4} barSize={16}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.direction === "increases_risk" ? "var(--color-brick)" : "var(--color-ledger)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
