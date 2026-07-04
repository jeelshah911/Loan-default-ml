"""app.py -- FastAPI application entrypoint."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import model_loader
from routes import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the trained pipeline ONCE at startup -- never retrain per-request.
    try:
        model_loader.load_model()
        print("Model loaded successfully.")
    except model_loader.ModelNotLoadedError as e:
        print(f"WARNING: {e}")
    yield


app = FastAPI(
    title="Loan Default Prediction API",
    description="Predicts the probability that a loan applicant will default, "
                "using a logistic regression pipeline ported from the original "
                "research notebook.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this to your frontend's origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(model_loader.ModelNotLoadedError)
async def model_not_loaded_handler(request: Request, exc: model_loader.ModelNotLoadedError):
    return JSONResponse(status_code=503, content={"detail": str(exc)})


app.include_router(router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
