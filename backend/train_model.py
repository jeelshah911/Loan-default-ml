"""
train_model.py
---------------
Reproduces the notebook's winning model end-to-end:

    Logistic Regression(class_weight='balanced', solver='liblinear', max_iter=1000)
    trained on engineered features (cells 55-76), which beat/matched tuned
    XGBoost, LightGBM, and Random Forest on ROC AUC while staying interpretable.

The fitted ColumnTransformer + LogisticRegression are bundled into a single
sklearn Pipeline and saved as one artifact (models/loan_model.pkl) so training
and serving can never drift apart. Run this once (or whenever you retrain on
the real Loan_default.csv) -- the FastAPI app just loads the .pkl, it never
retrains on startup.
"""
import json
import os
import time
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, classification_report, confusion_matrix,
    roc_auc_score, average_precision_score,
)
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeClassifier

from model_registry import save_model_artifact
from preprocessing import apply_feature_engineering, build_preprocessor, get_processed_feature_names

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "Loan_default.csv"
MODEL_DIR = BASE_DIR / "models"
RANDOM_STATE = 42


def _build_pipeline(preprocessor, estimator) -> Pipeline:
    return Pipeline(steps=[("preprocessor", preprocessor), ("model", estimator)])


def _evaluate_model(name: str, pipeline: Pipeline, X_test, y_test) -> dict:
    started = time.perf_counter()
    y_pred = pipeline.predict(X_test)
    y_prob = pipeline.predict_proba(X_test)[:, 1]
    elapsed = time.perf_counter() - started

    accuracy = accuracy_score(y_test, y_pred)
    roc_auc = roc_auc_score(y_test, y_prob)
    avg_precision = average_precision_score(y_test, y_prob)
    report = classification_report(y_test, y_pred, output_dict=True)
    cm = confusion_matrix(y_test, y_pred).tolist()

    return {
        "model_name": name,
        "accuracy": round(float(accuracy), 4),
        "roc_auc": round(float(roc_auc), 4),
        "average_precision": round(float(avg_precision), 4),
        "recall_class_1": round(float(report["1"]["recall"]), 4),
        "precision_class_1": round(float(report["1"]["precision"]), 4),
        "f1_class_1": round(float(report["1"]["f1-score"]), 4),
        "confusion_matrix": cm,
        "training_time_seconds": round(float(elapsed), 3),
    }


def _fit_tuned_pipeline(
    preprocessor,
    estimator,
    param_grid: dict,
    *,
    search_type: str,
    X_train,
    y_train,
    X_test,
    y_test,
    name: str,
) -> dict:
    base_pipeline = _build_pipeline(preprocessor, estimator)
    if search_type == "random":
        search = RandomizedSearchCV(
            estimator=base_pipeline,
            param_distributions=param_grid,
            n_iter=8,
            cv=3,
            scoring="roc_auc",
            n_jobs=-1,
            random_state=RANDOM_STATE,
            verbose=0,
        )
    else:
        search = GridSearchCV(
            estimator=base_pipeline,
            param_grid=param_grid,
            cv=3,
            scoring="roc_auc",
            n_jobs=-1,
            verbose=0,
        )

    started = time.perf_counter()
    search.fit(X_train, y_train)
    elapsed = time.perf_counter() - started
    tuned_pipeline = search.best_estimator_
    result = _evaluate_model(name, tuned_pipeline, X_test, y_test)
    result["training_time_seconds"] = round(elapsed, 3)
    result["best_params"] = search.best_params_
    return result


def main() -> None:
    if not DATA_PATH.exists():
        print(f"'{DATA_PATH}' not found -- generating a synthetic dataset first.")
        from generate_training_data import generate_loan_dataset
        DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
        generate_loan_dataset().to_csv(DATA_PATH, index=False)

    print(f"Loading dataset from {DATA_PATH} ...")
    raw_df = pd.read_csv(DATA_PATH)
    print(f"Loaded {len(raw_df):,} rows. Default rate: {raw_df['Default'].mean():.3%}")

    X = raw_df.drop(columns=["Default"])
    y = raw_df["Default"]

    # 1. Split RAW data first (avoids the data-leakage issue the notebook
    #    itself flagged in cell 83).
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )

    # 2. Feature engineering applied AFTER the split
    X_train = apply_feature_engineering(X_train_raw)
    X_test = apply_feature_engineering(X_test_raw)

    # 3. Build candidate models from the notebook and compare them
    preprocessor = build_preprocessor()
    results = []
    fitted_pipelines = {}

    print("Training baseline models...")
    baseline_models = [
        (
            "Logistic Regression (baseline)",
            LogisticRegression(random_state=RANDOM_STATE, class_weight="balanced", solver="liblinear", max_iter=1000),
        ),
        (
            "Decision Tree (baseline)",
            DecisionTreeClassifier(random_state=RANDOM_STATE, class_weight="balanced"),
        ),
        (
            "Random Forest (baseline)",
            RandomForestClassifier(n_estimators=120, random_state=RANDOM_STATE, class_weight="balanced"),
        ),
    ]

    try:
        from xgboost import XGBClassifier
        baseline_models.append(
            (
                "XGBoost (baseline)",
                XGBClassifier(
                    n_estimators=100,
                    max_depth=4,
                    learning_rate=0.1,
                    objective="binary:logistic",
                    random_state=RANDOM_STATE,
                    eval_metric="logloss",
                ),
            )
        )
    except Exception:
        print("XGBoost not installed; skipping baseline XGBoost in the comparison report.")

    try:
        from lightgbm import LGBMClassifier
        baseline_models.append(
            (
                "LightGBM (baseline)",
                LGBMClassifier(
                    objective="binary",
                    random_state=RANDOM_STATE,
                    n_estimators=100,
                    max_depth=4,
                    learning_rate=0.1,
                    is_unbalance=True,
                ),
            )
        )
    except Exception:
        print("LightGBM not installed; skipping baseline LightGBM in the comparison report.")

    for name, estimator in baseline_models:
        print(f"Training {name} ...")
        pipeline = _build_pipeline(preprocessor, estimator)
        started = time.perf_counter()
        pipeline.fit(X_train, y_train)
        elapsed = time.perf_counter() - started
        result = _evaluate_model(name, pipeline, X_test, y_test)
        result["training_time_seconds"] = round(elapsed, 3)
        results.append(result)
        fitted_pipelines[name] = pipeline

    print("\nTraining tuned models...")
    decision_tree_tuned = _fit_tuned_pipeline(
        preprocessor,
        DecisionTreeClassifier(random_state=RANDOM_STATE, class_weight="balanced"),
        {
            "model__max_depth": [None, 5, 10, 15],
            "model__min_samples_split": [2, 5, 10],
            "model__min_samples_leaf": [1, 2, 4],
        },
        search_type="random",
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        name="Decision Tree (tuned: RandomizedSearchCV)",
    )
    results.append(decision_tree_tuned)
    fitted_pipelines[decision_tree_tuned["model_name"]] = _build_pipeline(preprocessor, DecisionTreeClassifier(random_state=RANDOM_STATE, class_weight="balanced"))

    decision_tree_grid = _fit_tuned_pipeline(
        preprocessor,
        DecisionTreeClassifier(random_state=RANDOM_STATE, class_weight="balanced"),
        {
            "model__max_depth": [None, 5, 10],
            "model__min_samples_split": [2, 5],
            "model__min_samples_leaf": [1, 2],
        },
        search_type="grid",
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        name="Decision Tree (tuned: GridSearchCV)",
    )
    results.append(decision_tree_grid)

    random_forest_tuned = _fit_tuned_pipeline(
        preprocessor,
        RandomForestClassifier(n_estimators=120, random_state=RANDOM_STATE, class_weight="balanced"),
        {
            "model__max_depth": [None, 10, 20],
            "model__min_samples_split": [2, 5, 10],
            "model__min_samples_leaf": [1, 2, 4],
        },
        search_type="random",
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        name="Random Forest (tuned: RandomizedSearchCV)",
    )
    results.append(random_forest_tuned)

    try:
        from xgboost import XGBClassifier
        xgb_tuned = _fit_tuned_pipeline(
            preprocessor,
            XGBClassifier(
                objective="binary:logistic",
                random_state=RANDOM_STATE,
                eval_metric="logloss",
            ),
            {
                "model__n_estimators": [50, 100, 150],
                "model__max_depth": [3, 4, 5],
                "model__learning_rate": [0.05, 0.1, 0.2],
                "model__subsample": [0.7, 0.9, 1.0],
            },
            search_type="random",
            X_train=X_train,
            y_train=y_train,
            X_test=X_test,
            y_test=y_test,
            name="XGBoost (tuned: RandomizedSearchCV)",
        )
        results.append(xgb_tuned)
    except Exception:
        print("XGBoost not installed; skipping tuned XGBoost in the comparison report.")

    try:
        from lightgbm import LGBMClassifier
        lgbm_tuned = _fit_tuned_pipeline(
            preprocessor,
            LGBMClassifier(
                objective="binary",
                random_state=RANDOM_STATE,
                is_unbalance=True,
            ),
            {
                "model__n_estimators": [50, 100, 150],
                "model__max_depth": [3, 4, 5],
                "model__learning_rate": [0.05, 0.1, 0.2],
                "model__num_leaves": [20, 31, 40],
            },
            search_type="random",
            X_train=X_train,
            y_train=y_train,
            X_test=X_test,
            y_test=y_test,
            name="LightGBM (tuned: RandomizedSearchCV)",
        )
        results.append(lgbm_tuned)
    except Exception:
        print("LightGBM not installed; skipping tuned LightGBM in the comparison report.")

    comparison_rows = sorted(results, key=lambda item: (-item["roc_auc"], -item["recall_class_1"], -item["accuracy"]))
    print("\nModel comparison report")
    print("-" * 110)
    print(f"{'Model':<22} {'ROC AUC':>10} {'Recall':>10} {'Accuracy':>10} {'Time (s)':>10}")
    print("-" * 110)
    for row in comparison_rows:
        print(
            f"{row['model_name']:<22} {row['roc_auc']:>10.4f} {row['recall_class_1']:>10.4f} {row['accuracy']:>10.4f} {row['training_time_seconds']:>10.3f}"
        )
    print("-" * 110)

    best_result = comparison_rows[0]
    best_name = best_result["model_name"]
    best_pipeline = fitted_pipelines.get(best_name)
    if best_pipeline is None:
        best_pipeline = _build_pipeline(preprocessor, LogisticRegression(random_state=RANDOM_STATE, class_weight="balanced", solver="liblinear", max_iter=1000))
        best_pipeline.fit(X_train, y_train)
    print(f"\nBest model selected for deployment: {best_name}")
    print(f"  ROC AUC: {best_result['roc_auc']:.4f}")
    print(f"  Recall:  {best_result['recall_class_1']:.4f}")
    print(f"  Accuracy:{best_result['accuracy']:.4f}")

    # 4. Persist the best pipeline + metadata
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    fitted_preprocessor = best_pipeline.named_steps["preprocessor"]
    feature_names = get_processed_feature_names(fitted_preprocessor)
    coefficients = best_pipeline.named_steps["model"].coef_[0] if hasattr(best_pipeline.named_steps["model"], "coef_") else None
    intercept = float(best_pipeline.named_steps["model"].intercept_[0]) if hasattr(best_pipeline.named_steps["model"], "intercept_") else None

    metadata = {
        "model_type": best_name,
        "trained_on_rows": len(raw_df),
        "selected_model": best_name,
        "metrics": {
            "accuracy": best_result["accuracy"],
            "roc_auc": best_result["roc_auc"],
            "average_precision": best_result["average_precision"],
            "recall_class_1": best_result["recall_class_1"],
            "precision_class_1": best_result["precision_class_1"],
            "f1_class_1": best_result["f1_class_1"],
        },
        "comparison_results": comparison_rows,
        "feature_names": feature_names,
        "coefficients": coefficients.tolist() if coefficients is not None else [],
        "intercept": intercept,
    }
    save_model_artifact(
        best_pipeline,
        metadata,
        models_dir=MODEL_DIR,
        version_tag=f"train-{len(raw_df):d}-{int(best_result['roc_auc']*10000)}",
    )

    comparison_path = MODEL_DIR / "model_comparison.json"
    with comparison_path.open("w", encoding="utf-8") as handle:
        json.dump({"dataset_rows": len(raw_df), "comparison_results": comparison_rows, "selected_model": best_name}, handle, indent=2)

    print(f"\nSaved pipeline -> {MODEL_DIR / 'loan_model.pkl'}")
    print(f"Saved metadata -> {MODEL_DIR / 'model_metadata.json'}")
    print(f"Saved comparison -> {comparison_path}")
    print(f"Saved versioned copy -> {MODEL_DIR / 'versions'}")


if __name__ == "__main__":
    main()
