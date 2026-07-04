"""
generate_training_data.py
--------------------------
The original notebook was trained on `Loan_default.csv` (255,347 rows), which was
NOT included with the notebook upload. To keep this backend fully functional out
of the box, this script synthesizes a dataset with the same columns, categories,
and realistic statistical relationships described in the notebook's EDA
(defaulters skew younger, lower income, higher loan amount, higher interest rate,
fewer months employed).

>>> IMPORTANT <<<
To reproduce the notebook's exact reported metrics (ROC AUC 0.7587), replace the
generated CSV at data/Loan_default.csv with the real Kaggle dataset and re-run
`python train_model.py`. Everything downstream (preprocessing, feature
engineering, model architecture) is already wired to match the notebook exactly.
"""
from pathlib import Path

import numpy as np
import pandas as pd

RANDOM_STATE = 42
N_ROWS = 255_347
DEFAULT_RATE_TARGET = 0.116


def generate_loan_dataset(n_rows: int = N_ROWS, random_state: int = RANDOM_STATE) -> pd.DataFrame:
    rng = np.random.default_rng(random_state)

    education = rng.choice(
        ["High School", "Bachelor's", "Master's", "PhD"],
        size=n_rows, p=[0.35, 0.35, 0.22, 0.08]
    )
    employment_type = rng.choice(
        ["Full-time", "Part-time", "Self-employed", "Unemployed"],
        size=n_rows, p=[0.55, 0.18, 0.20, 0.07]
    )
    marital_status = rng.choice(
        ["Single", "Married", "Divorced"], size=n_rows, p=[0.40, 0.45, 0.15]
    )
    has_mortgage = rng.choice(["Yes", "No"], size=n_rows, p=[0.45, 0.55])
    has_dependents = rng.choice(["Yes", "No"], size=n_rows, p=[0.48, 0.52])
    has_cosigner = rng.choice(["Yes", "No"], size=n_rows, p=[0.30, 0.70])
    loan_purpose = rng.choice(
        ["Home", "Auto", "Education", "Business", "Other"],
        size=n_rows, p=[0.25, 0.20, 0.15, 0.20, 0.20]
    )

    age = rng.integers(18, 70, size=n_rows)
    income = np.clip(rng.lognormal(mean=10.9, sigma=0.45, size=n_rows), 15000, 400000).round(2)
    credit_score = np.clip(rng.normal(650, 90, size=n_rows), 300, 850).round().astype(int)
    months_employed = np.clip(rng.exponential(scale=48, size=n_rows), 0, 480).round().astype(int)
    loan_term = rng.choice([12, 24, 36, 48, 60], size=n_rows, p=[0.15, 0.2, 0.3, 0.2, 0.15])

    # Loan amount tends to scale with income but with heavy variance
    loan_amount = np.clip(
        income * rng.uniform(0.5, 4.0, size=n_rows) * rng.normal(1.0, 0.25, size=n_rows),
        1000, 1_000_000
    ).round(2)

    # Interest rate: worse credit score / higher employment risk -> higher rate
    base_rate = 18 - (credit_score - 300) / 550 * 14
    employment_penalty = np.where(employment_type == "Unemployed", 3.5,
                          np.where(employment_type == "Part-time", 1.2, 0))
    interest_rate = np.clip(
        base_rate + employment_penalty + rng.normal(0, 1.8, size=n_rows), 3.0, 30.0
    ).round(2)

    dti_ratio = np.clip(rng.normal(0.35, 0.13, size=n_rows), 0.02, 0.95).round(3)
    num_credit_lines = rng.integers(1, 15, size=n_rows)
    loan_id = [f"LN{100000 + i}" for i in range(n_rows)]

    # ---- Construct a realistic default probability using a logistic function ----
    # Coefficients chosen to mirror the EDA findings in the notebook: lower income,
    # larger loan amount, higher interest rate, younger age, and less employment
    # history are all associated with higher default risk.
    z = (
        -3.6
        + 2.6 * (interest_rate / 30)
        + 1.8 * (loan_amount / income).clip(0, 6) / 6
        - 1.4 * ((credit_score - 300) / 550)
        - 0.9 * ((age - 18) / 52)
        - 0.8 * (months_employed / 480)
        + 1.1 * dti_ratio
        + np.where(employment_type == "Unemployed", 0.9, 0)
        + np.where(has_cosigner == "No", 0.15, -0.15)
        + rng.normal(0, 0.55, size=n_rows)
    )
    prob_default = 1 / (1 + np.exp(-z))
    current_rate = prob_default.mean()
    calibration_shift = np.log(DEFAULT_RATE_TARGET / (1 - DEFAULT_RATE_TARGET)) - np.log(current_rate / (1 - current_rate))
    prob_default = 1 / (1 + np.exp(-(z + calibration_shift)))
    default = (rng.uniform(0, 1, size=n_rows) < prob_default).astype(int)

    df = pd.DataFrame({
        "LoanID": loan_id,
        "Age": age,
        "Income": income,
        "LoanAmount": loan_amount,
        "CreditScore": credit_score,
        "MonthsEmployed": months_employed,
        "NumCreditLines": num_credit_lines,
        "InterestRate": interest_rate,
        "LoanTerm": loan_term,
        "DTIRatio": dti_ratio,
        "Education": education,
        "EmploymentType": employment_type,
        "MaritalStatus": marital_status,
        "HasMortgage": has_mortgage,
        "HasDependents": has_dependents,
        "LoanPurpose": loan_purpose,
        "HasCoSigner": has_cosigner,
        "Default": default,
    })
    return df


if __name__ == "__main__":
    output_dir = Path(__file__).resolve().parent / "data"
    output_dir.mkdir(parents=True, exist_ok=True)
    df = generate_loan_dataset()
    df.to_csv(output_dir / "Loan_default.csv", index=False)
    print(f"Generated synthetic dataset: {output_dir / 'Loan_default.csv'} ({len(df)} rows)")
    print(f"Default rate: {df['Default'].mean():.3%}")
