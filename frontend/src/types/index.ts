export type Education = "High School" | "Bachelor's" | "Master's" | "PhD";
export type EmploymentType = "Full-time" | "Part-time" | "Self-employed" | "Unemployed";
export type MaritalStatus = "Single" | "Married" | "Divorced";
export type YesNo = "Yes" | "No";
export type LoanPurpose = "Home" | "Auto" | "Education" | "Business" | "Other";

export interface LoanApplication {
  Age: number;
  Income: number;
  LoanAmount: number;
  CreditScore: number;
  InterestRate: number;
  MonthsEmployed: number;
  Education: Education;
  EmploymentType: EmploymentType;
  MaritalStatus: MaritalStatus;
  HasMortgage: YesNo;
  HasDependents: YesNo;
  LoanPurpose: LoanPurpose;
}

export interface FeatureContribution {
  feature: string;
  contribution: number;
  direction: "increases_risk" | "decreases_risk";
}

export type RiskLevel = "Low" | "Medium" | "High";

export interface PredictionResponse {
  prediction: "Likely to Default" | "Loan is Likely Safe";
  prediction_value: number;
  probability: number;
  confidence: number;
  risk_level: RiskLevel;
  explanation: string;
  top_factors: FeatureContribution[];
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  application: LoanApplication;
  result: PredictionResponse;
}

export interface ModelInfo {
  model_type: string;
  trained_on_rows: number;
  metrics: Record<string, number>;
  feature_count: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
  direction: "increases_risk" | "decreases_risk";
}
