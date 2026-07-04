import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Printer, RefreshCcw } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "../components/ui/card";
import { RiskBadge } from "../components/ui/badge";
import { RiskDial } from "../components/RiskDial";
import { FeatureContributionChart } from "../components/FeatureContributionChart";
import { formatCurrency, formatPercent } from "../lib/utils";
import type { HistoryEntry } from "../types";

function downloadCsv(entry: HistoryEntry) {
  const rows: [string, string][] = [
    ["Field", "Value"],
    ...Object.entries(entry.application).map(([k, v]) => [k, String(v)] as [string, string]),
    ["Prediction", entry.result.prediction],
    ["Probability", formatPercent(entry.result.probability)],
    ["Confidence", formatPercent(entry.result.confidence)],
    ["Risk level", entry.result.risk_level],
  ];
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `loan-assessment-${entry.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function Result() {
  const location = useLocation();
  const navigate = useNavigate();
  const entry = (location.state as { entry?: HistoryEntry } | null)?.entry;

  useEffect(() => {
    if (!entry) navigate("/predict", { replace: true });
  }, [entry, navigate]);

  if (!entry) return null;
  const { application, result } = entry;
  const isDefault = result.prediction_value === 1;

  return (
    <div className="mx-auto max-w-4xl px-6 py-14 print:py-4">
      <Link to="/predict" className="inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-ink dark:hover:text-paper mb-6 print:hidden">
        <ArrowLeft className="h-3.5 w-3.5" /> New assessment
      </Link>

      <div className="grid md:grid-cols-[0.9fr_1.1fr] gap-6 items-start">
        <Card className="p-2">
          <CardContent className="pt-6 flex flex-col items-center text-center">
            <RiskBadge level={result.risk_level} className="mb-5" />
            <RiskDial probability={result.probability} riskLevel={result.risk_level} />
            <h2
              className={`font-display text-2xl font-medium mt-2 ${
                isDefault ? "text-brick" : "text-ledger"
              }`}
            >
              {result.prediction}
            </h2>
            <p className="text-sm text-ink-mute mt-2 font-mono">
              confidence {formatPercent(result.confidence)}
            </p>

            <div className="flex gap-2 mt-6 print:hidden">
              <Button variant="outline" size="sm" onClick={() => downloadCsv(entry)}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Save as PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardContent className="pt-6">
              <CardTitle className="text-base mb-1">Why this result</CardTitle>
              <CardDescription className="text-sm leading-relaxed text-ink dark:text-paper/90 !text-[15px]">
                {result.explanation}
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <CardTitle className="text-base mb-4">What moved the needle</CardTitle>
              <FeatureContributionChart factors={result.top_factors} />
              <div className="flex items-center gap-4 mt-3 text-xs text-ink-mute">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brick inline-block" /> increases risk
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ledger inline-block" /> decreases risk
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <CardTitle className="text-base mb-4">Application summary</CardTitle>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                <SummaryRow label="Age" value={`${application.Age}`} />
                <SummaryRow label="Income" value={formatCurrency(application.Income)} />
                <SummaryRow label="Loan amount" value={formatCurrency(application.LoanAmount)} />
                <SummaryRow label="Credit score" value={`${application.CreditScore}`} />
                <SummaryRow label="Interest rate" value={`${application.InterestRate}%`} />
                <SummaryRow label="Months employed" value={`${application.MonthsEmployed}`} />
                <SummaryRow label="Employment" value={application.EmploymentType} />
                <SummaryRow label="Marital status" value={application.MaritalStatus} />
                <SummaryRow label="Purpose" value={application.LoanPurpose} />
                <SummaryRow label="Mortgage" value={application.HasMortgage} />
              </dl>
            </CardContent>
          </Card>

          <Link to="/predict" className="print:hidden">
            <Button variant="secondary">
              <RefreshCcw className="h-4 w-4" /> Run another assessment
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-ink-mute">{label}</dt>
      <dd className="font-tabular text-right">{value}</dd>
    </>
  );
}
