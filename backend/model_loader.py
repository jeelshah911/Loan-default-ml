"""
model_loader.py
----------------
Loads the trained pipeline exactly once (module-level singleton) so the
FastAPI app never retrains or re-reads the pickle on every request.
"""
from __future__ import annotations

import json
import os
import threading
from pathlib import Path

import joblib
from sklearn.pipeline import Pipeline

from model_registry import load_active_model_config

MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = str(MODEL_DIR / "loan_model.pkl")
METADATA_PATH = str(MODEL_DIR / "model_metadata.json")

_lock = threading.Lock()
_pipeline: Pipeline | None = None
_metadata: dict | None = None


class ModelNotLoadedError(RuntimeError):
    pass


def load_model() -> None:
    """Loads the pipeline + metadata into module-level globals. Safe to call
    multiple times; only loads from disk once."""
    global _pipeline, _metadata
    with _lock:
        if _pipeline is not None:
            return
        config = load_active_model_config(models_dir=MODEL_DIR)
        model_path = config.get("model_path", MODEL_PATH)
        metadata_path = config.get("metadata_path", METADATA_PATH)

        if not os.path.exists(model_path):
            raise ModelNotLoadedError(
                f"No trained model found at {model_path}. Run `python train_model.py` first."
            )
        _pipeline = joblib.load(model_path)
        if os.path.exists(metadata_path):
            with open(metadata_path) as f:
                _metadata = json.load(f)
        else:
            _metadata = {}


def get_pipeline() -> Pipeline:
    if _pipeline is None:
        load_model()
    return _pipeline


def get_metadata() -> dict:
    if _metadata is None:
        load_model()
    return _metadata


def is_loaded() -> bool:
    return _pipeline is not None
