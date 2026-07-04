"""
preprocessing.py
-----------------
Feature engineering and column transformation logic, ported directly from the
notebook (cells 57-61) so that training and inference use IDENTICAL logic.

Winning model from the notebook: Logistic Regression trained on engineered
features (ROC AUC 0.7587, Recall 0.69), chosen over tuned XGBoost/LightGBM/
Random Forest because it matched their performance while remaining
interpretable -- an important property for a lending decision.
"""
from __future__ import annotations

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder

# ---------------------------------------------------------------------------
# Feature lists (must match the notebook's cell 59 exactly)
# ---------------------------------------------------------------------------
NUMERIC_FEATURES = [
    "Age", "Income", "LoanAmount", "CreditScore", "InterestRate",
    "MonthsEmployed", "LoanToIncomeRatio", "AgeAtLoanTermEnd", "IncomeStability",
]

CATEGORICAL_FEATURES = [
    "Education", "EmploymentType", "MaritalStatus", "HasMortgage",
    "HasDependents", "HasCoSigner", "LoanPurpose", "CreditScoreBin",
]

# Raw columns the API accepts from the client (a subset of the full training
# schema -- DTIRatio/LoanTerm/NumCreditLines/LoanID are either engineered,
# defaulted, or unused by the transformer's `remainder='drop'` behaviour).
RAW_INPUT_COLUMNS = [
    "Age", "Income", "LoanAmount", "CreditScore", "InterestRate",
    "MonthsEmployed", "LoanTerm", "Education", "EmploymentType",
    "MaritalStatus", "HasMortgage", "HasDependents", "HasCoSigner", "LoanPurpose",
]

CREDIT_SCORE_BINS = [0, 580, 670, 740, 850]
CREDIT_SCORE_LABELS = ["Poor", "Fair", "Good", "Excellent"]

CATEGORY_OPTIONS = {
    "Education": ["High School", "Bachelor's", "Master's", "PhD"],
    "EmploymentType": ["Full-time", "Part-time", "Self-employed", "Unemployed"],
    "MaritalStatus": ["Single", "Married", "Divorced"],
    "HasMortgage": ["Yes", "No"],
    "HasDependents": ["Yes", "No"],
    "HasCoSigner": ["Yes", "No"],
    "LoanPurpose": ["Home", "Auto", "Education", "Business", "Other"],
}


def apply_feature_engineering(df: pd.DataFrame) -> pd.DataFrame:
    """Reproduces the notebook's `apply_feature_engineering` (cell 57) exactly.

    Must be applied AFTER any train/test split to avoid data leakage, per the
    notebook's own review notes (cell 83).
    """
    df = df.copy()

    # 1. Loan-to-Income Ratio
    df["LoanToIncomeRatio"] = df["LoanAmount"] / df["Income"]

    # 2. Credit Score Bins
    df["CreditScoreBin"] = pd.cut(
        df["CreditScore"], bins=CREDIT_SCORE_BINS, labels=CREDIT_SCORE_LABELS, right=False
    )
    # Guard against edge values (e.g. exactly 850) falling outside the bins
    df["CreditScoreBin"] = df["CreditScoreBin"].astype(object).fillna("Excellent")

    # 3. Age at Loan Term End
    df["AgeAtLoanTermEnd"] = df["Age"] + (df["LoanTerm"] / 12)

    # 4. Income Stability
    df["IncomeStability"] = df["Income"] * df["MonthsEmployed"]

    return df


def build_preprocessor() -> ColumnTransformer:
    """Reproduces the notebook's ColumnTransformer (cell 59) exactly."""
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore", drop="first"), CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def get_processed_feature_names(preprocessor: ColumnTransformer) -> list[str]:
    """Returns human-readable names for every column produced by the
    fitted ColumnTransformer (numeric features, followed by one-hot columns)."""
    names = NUMERIC_FEATURES.copy()
    onehot_encoder = preprocessor.named_transformers_["cat"]
    names.extend(onehot_encoder.get_feature_names_out(CATEGORICAL_FEATURES))
    return names


def prepare_raw_dataframe(record: dict) -> pd.DataFrame:
    """Builds a single-row DataFrame from an API request payload, filling in
    the notebook-schema columns the model needs (LoanTerm defaults to 36
    months -- the most common term -- since the frontend form does not
    collect it; HasCoSigner defaults to 'No' since it isn't in the
    front-end's requested field list)."""
    row = {
        "Age": record["Age"],
        "Income": record["Income"],
        "LoanAmount": record["LoanAmount"],
        "CreditScore": record["CreditScore"],
        "InterestRate": record["InterestRate"],
        "MonthsEmployed": record["MonthsEmployed"],
        "LoanTerm": record.get("LoanTerm", 36),
        "Education": record["Education"],
        "EmploymentType": record["EmploymentType"],
        "MaritalStatus": record["MaritalStatus"],
        "HasMortgage": record["HasMortgage"],
        "HasDependents": record["HasDependents"],
        "HasCoSigner": record.get("HasCoSigner", "No"),
        "LoanPurpose": record["LoanPurpose"],
    }
    return pd.DataFrame([row])
