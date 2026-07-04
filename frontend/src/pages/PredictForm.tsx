import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, Landmark, User, Loader2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "../components/ui/card";
import { Input, Label, Select } from "../components/ui/form-controls";
import { useToast } from "../components/ui/toast";
import { api, ApiError } from "../api/client";
import type { HistoryEntry, LoanApplication } from "../types";
import { saveHistoryEntry } from "../lib/history";

type FormState = {
  Age: string;
  Income: string;
  LoanAmount: string;
  CreditScore: string;
  InterestRate: string;
  MonthsEmployed: string;
  Education: string;
  EmploymentType: string;
  MaritalStatus: string;
  HasMortgage: string;
  HasDependents: string;
  LoanPurpose: string;
};

const INITIAL_STATE: FormState = {
  Age: "",
  Income: "",
  LoanAmount: "",
  CreditScore: "",
  InterestRate: "",
  MonthsEmployed: "",
  Education: "Bachelor's",
  EmploymentType: "Full-time",
  MaritalStatus: "Single",
  HasMortgage: "No",
  HasDependents: "No",
  LoanPurpose: "Home",
};

type Errors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): Errors {
  const errors: Errors = {};
  const age = Number(form.Age);
  const income = Number(form.Income);
  const loanAmount = Number(form.LoanAmount);
  const creditScore = Number(form.CreditScore);
  const interestRate = Number(form.InterestRate);
  const monthsEmployed = Number(form.MonthsEmployed);

  if (!form.Age || Number.isNaN(age) || age < 18 || age > 100) {
    errors.Age = "Age must be between 18 and 100.";
  }
  if (!form.Income || Number.isNaN(income) || income <= 0) {
    errors.Income = "Income must be a positive number.";
  }
  if (!form.LoanAmount || Number.isNaN(loanAmount) || loanAmount <= 0) {
    errors.LoanAmount = "Loan amount must be a positive number.";
  }
  if (!form.CreditScore || Number.isNaN(creditScore) || creditScore < 300 || creditScore > 850) {
    errors.CreditScore = "Credit score must be between 300 and 850.";
  }
  if (!form.InterestRate || Number.isNaN(interestRate) || interestRate < 0 || interestRate > 60) {
    errors.InterestRate = "Interest rate must be between 0 and 60%.";
  }
  if (form.MonthsEmployed === "" || Number.isNaN(monthsEmployed) || monthsEmployed < 0) {
    errors.MonthsEmployed = "Months employed can't be negative.";
  }
  return errors;
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof User;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2.5 mb-1">
          <Icon className="h-4.5 w-4.5 text-ledger" />
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        <CardDescription className="mb-5">{description}</CardDescription>
        <div className="grid sm:grid-cols-2 gap-4">{children}</div>
      </CardContent>
    </Card>
  );
}

export function PredictForm() {
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { push } = useToast();

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      push({ kind: "error", title: "Check the highlighted fields", description: "A few values look invalid or out of range." });
      return;
    }

    const application: LoanApplication = {
      Age: Number(form.Age),
      Income: Number(form.Income),
      LoanAmount: Number(form.LoanAmount),
      CreditScore: Number(form.CreditScore),
      InterestRate: Number(form.InterestRate),
      MonthsEmployed: Number(form.MonthsEmployed),
      Education: form.Education as LoanApplication["Education"],
      EmploymentType: form.EmploymentType as LoanApplication["EmploymentType"],
      MaritalStatus: form.MaritalStatus as LoanApplication["MaritalStatus"],
      HasMortgage: form.HasMortgage as LoanApplication["HasMortgage"],
      HasDependents: form.HasDependents as LoanApplication["HasDependents"],
      LoanPurpose: form.LoanPurpose as LoanApplication["LoanPurpose"],
    };

    setSubmitting(true);
    try {
      const result = await api.predict(application);
      const entry: HistoryEntry = {
        id: Math.random().toString(36).slice(2),
        timestamp: new Date().toISOString(),
        application,
        result,
      };
      saveHistoryEntry(entry);
      push({ kind: "success", title: "Assessment complete", description: result.prediction });
      navigate("/result", { state: { entry } });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      push({ kind: "error", title: "Prediction failed", description: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="font-display text-3xl font-medium tracking-tight mb-2">New loan assessment</h1>
      <p className="text-ink-mute mb-8">
        Fill in the applicant's details below. All fields are required unless noted.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Section icon={User} title="Personal information" description="Who is applying for this loan.">
          <div>
            <Label htmlFor="age">Age</Label>
            <Input id="age" type="number" placeholder="e.g. 34" value={form.Age} onChange={set("Age")} error={errors.Age} />
          </div>
          <div>
            <Label htmlFor="education">Education</Label>
            <Select id="education" options={["High School", "Bachelor's", "Master's", "PhD"]} value={form.Education} onChange={set("Education")} />
          </div>
          <div>
            <Label htmlFor="marital">Marital status</Label>
            <Select id="marital" options={["Single", "Married", "Divorced"]} value={form.MaritalStatus} onChange={set("MaritalStatus")} />
          </div>
          <div>
            <Label htmlFor="dependents">Dependents</Label>
            <Select id="dependents" options={["No", "Yes"]} value={form.HasDependents} onChange={set("HasDependents")} />
          </div>
        </Section>

        <Section icon={Briefcase} title="Employment" description="Work history and stability.">
          <div>
            <Label htmlFor="employment">Employment type</Label>
            <Select id="employment" options={["Full-time", "Part-time", "Self-employed", "Unemployed"]} value={form.EmploymentType} onChange={set("EmploymentType")} />
          </div>
          <div>
            <Label htmlFor="months">Months employed</Label>
            <Input id="months" type="number" placeholder="e.g. 48" value={form.MonthsEmployed} onChange={set("MonthsEmployed")} error={errors.MonthsEmployed} />
          </div>
        </Section>

        <Section icon={Landmark} title="Financial profile" description="Income, credit, and the requested loan.">
          <div>
            <Label htmlFor="income">Annual income ($)</Label>
            <Input id="income" type="number" placeholder="e.g. 65000" value={form.Income} onChange={set("Income")} error={errors.Income} />
          </div>
          <div>
            <Label htmlFor="loanAmount">Loan amount ($)</Label>
            <Input id="loanAmount" type="number" placeholder="e.g. 180000" value={form.LoanAmount} onChange={set("LoanAmount")} error={errors.LoanAmount} />
          </div>
          <div>
            <Label htmlFor="interestRate">Interest rate (%)</Label>
            <Input id="interestRate" type="number" step="0.01" placeholder="e.g. 12.5" value={form.InterestRate} onChange={set("InterestRate")} error={errors.InterestRate} />
          </div>
          <div>
            <Label htmlFor="creditScore">Credit score</Label>
            <Input id="creditScore" type="number" placeholder="300 - 850" value={form.CreditScore} onChange={set("CreditScore")} error={errors.CreditScore} />
          </div>
        </Section>

        <Section icon={Landmark} title="Loan details" description="Purpose of the loan and existing obligations.">
          <div>
            <Label htmlFor="purpose">Loan purpose</Label>
            <Select id="purpose" options={["Home", "Auto", "Education", "Business", "Other"]} value={form.LoanPurpose} onChange={set("LoanPurpose")} />
          </div>
          <div>
            <Label htmlFor="mortgage">Has existing mortgage</Label>
            <Select id="mortgage" options={["No", "Yes"]} value={form.HasMortgage} onChange={set("HasMortgage")} />
          </div>
        </Section>

        <div className="flex justify-end pt-2">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Assessing...
              </>
            ) : (
              <>
                Run assessment <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
