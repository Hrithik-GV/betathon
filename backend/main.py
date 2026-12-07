"""BODYVERSE FastAPI application entry point."""

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables from backend/.env if present.
_ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH, override=True)

APP_TITLE = "BODYVERSE API"
APP_VERSION = "1.0.0"
DEFAULT_FRONTEND_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"


def _parse_allowed_origins(raw_origins: str) -> List[str]:
    """Parse comma-separated CORS origins into a clean list."""
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    description=(
        "Educational lifestyle impact visualization backend for BODYVERSE. "
        "Provides deterministic rule-based organ visualization states and "
        "optional Gemini-powered educational explanations."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

allowed_origins = _parse_allowed_origins(
    os.getenv("FRONTEND_ORIGINS", DEFAULT_FRONTEND_ORIGINS)
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register lifestyle router when available.
try:
    from routes import lifestyle as lifestyle_routes

    lifestyle_router = getattr(lifestyle_routes, "router", None)
    if lifestyle_router is not None:
        app.include_router(lifestyle_router)
except ImportError:
    pass


@app.get("/", tags=["System"])
def read_root() -> dict[str, str]:
    """Return basic API status and version."""
    return {
        "message": "BODYVERSE API is running",
        "version": APP_VERSION,
    }


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {
        "status": "healthy",
        "service": "bodyverse-backend",
    }
