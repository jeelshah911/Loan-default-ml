"""routes.py -- API endpoints. Business logic is kept out of app.py for clarity."""
from __future__ import annotations

import io

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, UploadFile, File

import model_loader
from preprocessing import apply_feature_engineering, get_processed_feature_names, prepare_raw_dataframe
from schemas import (
    LoanApplicationRequest, PredictionResponse, FeatureContribution,
    ModelInfoResponse, FeatureImportanceItem, HealthResponse, BatchPredictionRow,
)

router = APIRouter()

# Thresholds used to translate a raw probability into a human risk bucket.
LOW_RISK_MAX = 0.30
MEDIUM_RISK_MAX = 0.60


def _risk_level(probability: float) -> str:
    if probability < LOW_RISK_MAX:
        return "Low"
    if probability < MEDIUM_RISK_MAX:
        return "Medium"
    return "High"


def _build_explanation(top_factors: list[FeatureContribution], prediction_label: str) -> str:
    increasing = [f for f in top_factors if f.direction == "increases_risk"][:3]
    decreasing = [f for f in top_factors if f.direction == "decreases_risk"][:2]

    def _pretty(name: str) -> str:
        return (
            name.replace("_", " ")
            .replace("EmploymentType", "employment type")
            .replace("MaritalStatus", "marital status")
            .replace("CreditScoreBin", "credit score band")
        )

    if prediction_label == "Likely to Default":
        if not increasing:
            return "The model flagged this application as higher risk based on the overall combination of financial factors provided."
        factors_text = ", ".join(_pretty(f.feature) for f in increasing)
        sentence = f"This prediction is primarily influenced by {factors_text}."
        if decreasing:
            sentence += f" This was partially offset by {_pretty(decreasing[0].feature)}."
        return sentence
    else:
        if not decreasing:
            return "The model found this application to be low risk based on the overall combination of financial factors provided."
        factors_text = ", ".join(_pretty(f.feature) for f in decreasing)
        return f"This application looks financially stable, largely due to {factors_text}."


def _predict_single(df_raw: pd.DataFrame) -> PredictionResponse:
    pipeline = model_loader.get_pipeline()
    preprocessor = pipeline.named_steps["preprocessor"]
    model = pipeline.named_steps["model"]

    df_engineered = apply_feature_engineering(df_raw)

    probability = float(pipeline.predict_proba(df_engineered)[:, 1][0])
    prediction_value = int(probability >= 0.5)
    prediction_label = "Likely to Default" if prediction_value == 1 else "Loan is Likely Safe"
    confidence = round(abs(probability - 0.5) * 2, 4)
    risk_level = _risk_level(probability)

    # --- Linear explainability: for a logistic regression pipeline, each
    # processed feature's contribution to the log-odds is simply its
    # (scaled/encoded) value multiplied by its coefficient. This is
    # mathematically equivalent to a SHAP LinearExplainer for this model. ---
    transformed = preprocessor.transform(df_engineered)
    if hasattr(transformed, "toarray"):
        transformed = transformed.toarray()
    transformed_row = transformed[0]
    coefficients = model.coef_[0]
    feature_names = get_processed_feature_names(preprocessor)

    contributions = transformed_row * coefficients
    order = np.argsort(-np.abs(contributions))[:6]

    top_factors = [
        FeatureContribution(
            feature=feature_names[i],
            contribution=round(float(contributions[i]), 4),
            direction="increases_risk" if contributions[i] > 0 else "decreases_risk",
        )
        for i in order
    ]

    explanation = _build_explanation(top_factors, prediction_label)

    return PredictionResponse(
        prediction=prediction_label,
        prediction_value=prediction_value,
        probability=round(probability, 4),
        confidence=confidence,
        risk_level=risk_level,
        explanation=explanation,
        top_factors=top_factors,
    )


@router.get("/", response_model=HealthResponse, tags=["Health"])
def read_root() -> HealthResponse:
    """Returns API status."""
    return HealthResponse(
        status="ok",
        message="Loan Default Prediction API is running.",
        model_loaded=model_loader.is_loaded(),
    )


@router.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict(application: LoanApplicationRequest) -> PredictionResponse:
    """Runs a single loan application through the trained pipeline."""
    try:
        df_raw = prepare_raw_dataframe(application.model_dump())
        return _predict_single(df_raw)
    except model_loader.ModelNotLoadedError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=f"Prediction failed: {e}")


@router.post("/predict/batch", tags=["Prediction"])
async def predict_batch(file: UploadFile = File(...)) -> list[BatchPredictionRow]:
    """Accepts a CSV upload with one loan application per row and returns a
    prediction for each row. Expected columns match LoanApplicationRequest."""
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")

    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}")

    results: list[BatchPredictionRow] = []
    for idx, row in df.iterrows():
        try:
            record = LoanApplicationRequest(**row.dropna().to_dict())
            df_raw = prepare_raw_dataframe(record.model_dump())
            single = _predict_single(df_raw)
            results.append(BatchPredictionRow(row_index=int(idx), **single.model_dump()))
        except Exception as e:  # noqa: BLE001
            results.append(BatchPredictionRow(
                row_index=int(idx), prediction="Loan is Likely Safe", prediction_value=0,
                probability=0.0, confidence=0.0, risk_level="Low", explanation="",
                top_factors=[], error=str(e),
            ))
    return results


@router.get("/model/info", response_model=ModelInfoResponse, tags=["Model"])
def model_info() -> ModelInfoResponse:
    """Returns metadata about the currently loaded model (metrics, size, type)."""
    metadata = model_loader.get_metadata()
    return ModelInfoResponse(
        model_type=metadata.get("model_type", "unknown"),
        trained_on_rows=metadata.get("trained_on_rows", 0),
        metrics=metadata.get("metrics", {}),
        feature_count=len(metadata.get("feature_names", [])),
    )


@router.get("/model/feature-importance", response_model=list[FeatureImportanceItem], tags=["Model"])
def feature_importance() -> list[FeatureImportanceItem]:
    """Returns global feature importance derived from the logistic regression
    coefficients (magnitude = influence on default log-odds)."""
    metadata = model_loader.get_metadata()
    names = metadata.get("feature_names", [])
    coefs = metadata.get("coefficients", [])

    items = [
        FeatureImportanceItem(
            feature=name,
            importance=round(abs(coef), 4),
            direction="increases_risk" if coef > 0 else "decreases_risk",
        )
        for name, coef in zip(names, coefs)
    ]
    items.sort(key=lambda x: x.importance, reverse=True)
    return items
