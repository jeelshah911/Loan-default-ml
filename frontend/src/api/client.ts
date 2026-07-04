import type { FeatureImportanceItem, LoanApplication, ModelInfo, PredictionResponse } from "../types";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError(
      "Could not reach the prediction server. Make sure the FastAPI backend is running.",
      0
    );
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      detail = body.detail || detail;
    } catch {
      /* ignore parse errors */
    }
    throw new ApiError(detail, response.status);
  }

  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; message: string; model_loaded: boolean }>("/"),

  predict: (application: LoanApplication) =>
    request<PredictionResponse>("/predict", {
      method: "POST",
      body: JSON.stringify(application),
    }),

  modelInfo: () => request<ModelInfo>("/model/info"),

  featureImportance: () => request<FeatureImportanceItem[]>("/model/feature-importance"),

  predictBatch: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE_URL}/predict/batch`, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      throw new ApiError("Batch prediction failed.", response.status);
    }
    return response.json();
  },
};

export { ApiError };
