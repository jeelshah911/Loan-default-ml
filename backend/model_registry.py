"""Utilities for saving and loading versioned model artifacts."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
from sklearn.pipeline import Pipeline


def _default_models_dir() -> Path:
    return Path(__file__).resolve().parent / "models"


def _timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")


def save_model_artifact(
    pipeline: Pipeline,
    metadata: dict[str, Any],
    *,
    models_dir: str | Path | None = None,
    version_tag: str | None = None,
) -> dict[str, str]:
    """Persist the pipeline and metadata, while also keeping versioned copies."""
    models_dir = Path(models_dir) if models_dir is not None else _default_models_dir()
    models_dir.mkdir(parents=True, exist_ok=True)

    versions_dir = models_dir / "versions"
    versions_dir.mkdir(parents=True, exist_ok=True)

    version = version_tag or _timestamp()
    model_path = models_dir / "loan_model.pkl"
    metadata_path = models_dir / "model_metadata.json"
    active_config_path = models_dir / "active_model.json"

    joblib.dump(pipeline, model_path)

    enriched_metadata = dict(metadata)
    enriched_metadata.update({
        "version": version,
        "saved_at": datetime.now(timezone.utc).isoformat(),
    })

    with metadata_path.open("w", encoding="utf-8") as handle:
        json.dump(enriched_metadata, handle, indent=2)

    versioned_model_path = versions_dir / f"{version}_loan_model.pkl"
    versioned_metadata_path = versions_dir / f"{version}_model_metadata.json"
    joblib.dump(pipeline, versioned_model_path)
    with versioned_metadata_path.open("w", encoding="utf-8") as handle:
        json.dump(enriched_metadata, handle, indent=2)

    config = {
        "version": version,
        "model_path": str(model_path),
        "metadata_path": str(metadata_path),
        "versioned_model_path": str(versioned_model_path),
        "versioned_metadata_path": str(versioned_metadata_path),
    }
    with active_config_path.open("w", encoding="utf-8") as handle:
        json.dump(config, handle, indent=2)

    return config


def load_active_model_config(*, models_dir: str | Path | None = None) -> dict[str, str]:
    """Load the currently active model config, falling back to legacy paths."""
    models_dir = Path(models_dir) if models_dir is not None else _default_models_dir()
    active_config_path = models_dir / "active_model.json"

    if active_config_path.exists():
        with active_config_path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    legacy_model_path = models_dir / "loan_model.pkl"
    legacy_metadata_path = models_dir / "model_metadata.json"
    return {
        "version": "legacy",
        "model_path": str(legacy_model_path),
        "metadata_path": str(legacy_metadata_path),
        "versioned_model_path": "",
        "versioned_metadata_path": "",
    }
