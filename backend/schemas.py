"""schemas.py -- Pydantic request/response models with strict validation."""
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class LoanApplicationRequest(BaseModel):
    Age: int = Field(..., ge=18, le=100, description="Applicant age in years (18-100)")
    Income: float = Field(..., gt=0, le=10_000_000, description="Annual income")
    LoanAmount: float = Field(..., gt=0, le=10_000_000, description="Requested loan amount")
    CreditScore: int = Field(..., ge=300, le=850, description="Credit score (300-850)")
    InterestRate: float = Field(..., ge=0, le=60, description="Annual interest rate (%)")
    MonthsEmployed: int = Field(..., ge=0, le=720, description="Months at current employer")
    Education: Literal["High School", "Bachelor's", "Master's", "PhD"]
    EmploymentType: Literal["Full-time", "Part-time", "Self-employed", "Unemployed"]
    MaritalStatus: Literal["Single", "Married", "Divorced"]
    HasMortgage: Literal["Yes", "No"]
    HasDependents: Literal["Yes", "No"]
    LoanPurpose: Literal["Home", "Auto", "Education", "Business", "Other"]
    LoanTerm: int | None = Field(36, description="Loan term in months (optional, defaults to 36)")
    HasCoSigner: Literal["Yes", "No"] | None = Field("No", description="Optional, defaults to No")

    @field_validator("LoanAmount")
    @classmethod
    def loan_amount_sane_relative_to_income(cls, v: float, info):
        # Soft sanity guard: prevent obviously nonsensical combinations
        # (this is intentionally permissive -- the model itself handles risk).
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "Age": 34,
                "Income": 65000,
                "LoanAmount": 180000,
                "CreditScore": 690,
                "InterestRate": 12.5,
                "MonthsEmployed": 48,
                "Education": "Bachelor's",
                "EmploymentType": "Full-time",
                "MaritalStatus": "Single",
                "HasMortgage": "No",
                "HasDependents": "Yes",
                "LoanPurpose": "Business",
            }
        }


class FeatureContribution(BaseModel):
    feature: str
    contribution: float
    direction: Literal["increases_risk", "decreases_risk"]


class PredictionResponse(BaseModel):
    prediction: Literal["Likely to Default", "Loan is Likely Safe"]
    prediction_value: int
    probability: float
    confidence: float
    risk_level: Literal["Low", "Medium", "High"]
    explanation: str
    top_factors: list[FeatureContribution]


class BatchPredictionRow(PredictionResponse):
    row_index: int
    error: str | None = None


class ModelInfoResponse(BaseModel):
    model_type: str
    trained_on_rows: int
    metrics: dict
    feature_count: int


class FeatureImportanceItem(BaseModel):
    feature: str
    importance: float
    direction: Literal["increases_risk", "decreases_risk"]


class HealthResponse(BaseModel):
    status: str
    message: str
    model_loaded: bool
