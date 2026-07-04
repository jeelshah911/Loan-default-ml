import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { RiskBadge } from "../components/ui/badge";
import { clearHistory, getHistory } from "../lib/history";
import { formatCurrency, formatPercent } from "../lib/utils";
import type { HistoryEntry } from "../types";

export function History() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    setEntries(getHistory());
  }, []);

  const handleClear = () => {
    clearHistory();
    setEntries([]);
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">Assessment history</h1>
          <p className="text-ink-mute mt-1">Stored locally in this browser -- nothing leaves your device.</p>
        </div>
        {entries.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleClear}>
            <Trash2 className="h-3.5 w-3.5" /> Clear all
          </Button>
        )}
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-ink-mute">No assessments yet. Run one to see it appear here.</p>
            <Button className="mt-5" onClick={() => navigate("/predict")}>
              Start an assessment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Card
              key={entry.id}
              className="cursor-pointer hover:border-ledger/40 transition-colors"
              onClick={() => navigate("/result", { state: { entry } })}
            >
              <CardContent className="pt-5 pb-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {formatCurrency(entry.application.LoanAmount)} loan &middot; {entry.application.LoanPurpose}
                  </p>
                  <p className="text-xs text-ink-mute mt-0.5 font-mono">
                    {new Date(entry.timestamp).toLocaleString()} &middot; credit {entry.application.CreditScore} &middot;{" "}
                    {formatPercent(entry.result.probability)} probability
                  </p>
                </div>
                <RiskBadge level={entry.result.risk_level} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
