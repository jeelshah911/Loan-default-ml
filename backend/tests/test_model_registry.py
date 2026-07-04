import json
import sys
import tempfile
import unittest
from pathlib import Path

from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from model_registry import load_active_model_config, save_model_artifact


class ModelRegistryTests(unittest.TestCase):
    def test_save_model_artifact_creates_versioned_artifacts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            models_dir = Path(tmp_dir)
            model = Pipeline([
                ("scaler", StandardScaler()),
                ("clf", LogisticRegression(max_iter=1000)),
            ])
            metadata = {"model_type": "LogisticRegression", "metrics": {"roc_auc": 0.75}}

            save_model_artifact(model, metadata, models_dir=models_dir)

            self.assertTrue((models_dir / "loan_model.pkl").exists())
            self.assertTrue((models_dir / "model_metadata.json").exists())
            self.assertTrue((models_dir / "active_model.json").exists())
            self.assertTrue((models_dir / "versions").exists())

            config = load_active_model_config(models_dir=models_dir)
            self.assertEqual(config["model_path"], str(models_dir / "loan_model.pkl"))
            self.assertEqual(config["metadata_path"], str(models_dir / "model_metadata.json"))

            saved_metadata = json.loads((models_dir / "model_metadata.json").read_text())
            self.assertEqual(saved_metadata["model_type"], "LogisticRegression")


if __name__ == "__main__":
    unittest.main()
