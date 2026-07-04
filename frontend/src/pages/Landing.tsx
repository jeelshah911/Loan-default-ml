import { Link } from "react-router-dom";
import { ArrowRight, FileSearch, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "../components/ui/card";
import { RiskDial } from "../components/RiskDial";

export function Landing() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ledger-rules border-b border-ink/10 dark:border-paper/10">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28 grid md:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <span className="inline-block font-mono text-xs tracking-widest uppercase text-ledger border border-ledger/30 rounded-full px-3 py-1 mb-6">
              Underwriting assistant
            </span>
            <h1 className="font-display text-5xl md:text-6xl font-medium leading-[1.05] tracking-tight text-ink dark:text-paper">
              Read the risk before you sign the loan.
            </h1>
            <p className="mt-6 text-lg text-ink-mute max-w-lg leading-relaxed">
              Enter an applicant's financials and get an instant, explainable default
              probability — built on a logistic regression model trained to weigh income,
              credit history, and employment stability the way an underwriter would.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to="/predict">
                <Button size="lg">
                  Start assessment <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/model" className="text-sm font-medium text-ink-mute hover:text-ink dark:hover:text-paper underline underline-offset-4">
                See how the model works
              </Link>
            </div>
          </div>

          <div className="justify-self-center">
            <Card className="p-6 shadow-xl">
              <div className="flex flex-col items-center">
                <RiskDial probability={0.34} riskLevel="Medium" />
                <p className="mt-2 text-xs text-ink-mute font-mono">sample reading — not a live case</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-3xl font-medium tracking-tight mb-2">What you get per application</h2>
        <p className="text-ink-mute mb-10 max-w-xl">
          Every assessment returns a decision, a probability, and the reasoning behind it —
          not just a black-box score.
        </p>
        <div className="grid md:grid-cols-3 gap-5">
          <Card>
            <CardContent className="pt-6">
              <TrendingUp className="h-6 w-6 text-ledger mb-4" />
              <CardTitle>Calibrated probability</CardTitle>
              <CardDescription>
                A default probability and confidence score, not just a yes/no — so you can
                set your own risk tolerance.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <FileSearch className="h-6 w-6 text-ledger mb-4" />
              <CardTitle>Plain-language reasoning</CardTitle>
              <CardDescription>
                See exactly which factors pushed the assessment up or down, ranked by how
                much they mattered.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <ShieldCheck className="h-6 w-6 text-ledger mb-4" />
              <CardTitle>Consistent, auditable logic</CardTitle>
              <CardDescription>
                Same preprocessing pipeline every time — no drift between how the model was
                trained and how it scores live applications.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
