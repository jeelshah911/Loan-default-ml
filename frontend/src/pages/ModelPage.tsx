import { useEffect, useState } from "react";
import { BarChart3, Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardTitle } from "../components/ui/card";
import { api, ApiError } from "../api/client";
import type { FeatureImportanceItem, ModelInfo } from "../types";

const METRIC_LABELS: Record<string, string> = {
  accuracy: "Accuracy",
  roc_auc: "ROC AUC",
  average_precision: "Average precision",
  recall_class_1: "Recall (defaulters)",
  precision_class_1: "Precision (defaulters)",
  f1_class_1: "F1 (defaulters)",
};

export function ModelPage() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [importance, setImportance] = useState<FeatureImportanceItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.modelInfo(), api.featureImportance()])
      .then(([infoRes, importanceRes]) => {
        setInfo(infoRes);
        setImportance(importanceRes.slice(0, 12));
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load model information."));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="font-display text-3xl font-medium tracking-tight mb-2">About the model</h1>
      <p className="text-ink-mute mb-8 max-w-2xl">
        A logistic regression pipeline, chosen over tuned Random Forest, XGBoost, and
        LightGBM candidates because it matched their ROC AUC while staying fully
        interpretable -- important for a lending decision that should be explainable.
      </p>

      {error && (
        <Card className="mb-6 border-brick/30">
          <CardContent className="pt-6 flex items-start gap-3">
            <Info className="h-4 w-4 text-brick mt-0.5" />
            <p className="text-sm text-brick">{error}</p>
          </CardContent>
        </Card>
      )}

      {info && (
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {Object.entries(info.metrics).map(([key, value]) => (
            <Card key={key}>
              <CardContent className="pt-6">
                <p className="text-xs uppercase tracking-wider text-ink-mute">{METRIC_LABELS[key] || key}</p>
                <p className="font-display text-3xl font-medium mt-1 font-tabular">
                  {(value * 100).toFixed(1)}%
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="h-4 w-4 text-ledger" />
            <CardTitle className="text-base">Global feature importance</CardTitle>
          </div>
          <CardDescription className="mb-5">
            Ranked by the absolute size of each feature's logistic regression coefficient
            -- how much it shifts default log-odds on average, across all applications.
          </CardDescription>
          <div className="space-y-2.5">
            {importance.map((item) => {
              const max = importance[0]?.importance || 1;
              const width = Math.max(4, (item.importance / max) * 100);
              return (
                <div key={item.feature} className="flex items-center gap-3 text-sm">
                  <span className="w-40 shrink-0 truncate text-ink-mute">{item.feature.replace(/_/g, " ")}</span>
                  <div className="flex-1 h-2 rounded-full bg-ink/5 dark:bg-paper/10 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${width}%`,
                        backgroundColor:
                          item.direction === "increases_risk" ? "var(--color-brick)" : "var(--color-ledger)",
                      }}
                    />
                  </div>
                  <span className="font-tabular text-xs text-ink-mute w-14 text-right">
                    {item.importance.toFixed(3)}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
