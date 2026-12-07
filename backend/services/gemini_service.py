"""Gemini AI educational explanation service with deterministic offline fallback."""

import json
import logging
import os
from typing import Dict, List, Tuple

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from schemas.lifestyle import (
    AIExplanation,
    AISource,
    LifestyleInput,
    ORGAN_IDS,
    OrganExplanations,
    OrganId,
)
from services.health_engine import EngineResult

logger = logging.getLogger("bodyverse.gemini")

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
GEMINI_TIMEOUT_MS = 12000

_SYSTEM_INSTRUCTION = (
    "You are an educational wellness communicator for BODYVERSE, a 3D lifestyle "
    "education app. Use simple, beginner-friendly language to explain why everyday "
    "habits may affect the human body. Avoid medical jargon, never diagnose diseases, "
    "never make unsupported medical claims, never prescribe medication, and never "
    "alter or contradict the provided rule-based scores or visualization states. "
    "Return strictly valid JSON matching the requested schema."
)

_DEFAULT_ORGAN_NOTES: Dict[OrganId, str] = {
    "brain": "Balanced rest, hydration, and moderate screen habits support focus and daily mental clarity.",
    "heart": "Regular movement, restful sleep, and balanced nutrition support everyday cardiovascular wellness.",
    "lungs": "Smoke-free air and regular physical activity support comfortable breathing.",
    "liver": "Balanced meals and limiting alcohol help the body process nutrients smoothly.",
    "kidneys": "Consistent water intake throughout the day supports normal fluid balance.",
    "stomach": "Whole foods, manageable stress, and mindful habits support comfortable digestion.",
}

_GENERAL_RECOMMENDATIONS: Tuple[str, ...] = (
    "Maintain a consistent sleep schedule with 7 to 9 hours of rest.",
    "Drink water regularly throughout the day to stay hydrated.",
    "Include at least 30 minutes of moderate physical activity most days.",
    "Choose balanced meals with whole foods, fruits, and vegetables.",
    "Take short breaks from screens and practice daily stress-relief habits.",
)


def _build_organ_fallback_explanation(
    organ: OrganId, status: str, reasons: List[str]
) -> str:
    """Create a simple deterministic educational explanation for one organ."""
    if not reasons:
        return (
            f"No {organ}-related lifestyle rules were triggered. "
            f"{_DEFAULT_ORGAN_NOTES[organ]}"
        )
    joined_reasons = ", ".join(reason.lower() for reason in reasons)
    if status == "critical":
        return (
            f"Multiple or high-intensity habits ({joined_reasons}) triggered this "
            f"visualization state. {_DEFAULT_ORGAN_NOTES[organ]}"
        )
    return (
        f"Triggered habits ({joined_reasons}) may influence how you feel day to day. "
        f"{_DEFAULT_ORGAN_NOTES[organ]}"
    )


def build_fallback_explanation(engine_result: EngineResult) -> AIExplanation:
    """Generate a deterministic, offline-safe educational explanation."""
    score = engine_result.overall_score
    if score >= 85:
        summary = (
            "Your self-reported habits look well balanced overall, with few or no "
            "lifestyle rules triggered."
        )
        motivational_message = (
            "Keep up your steady daily routines—consistency helps sustain long-term wellness."
        )
    elif score >= 60:
        summary = (
            "Your lifestyle shows a mix of supportive habits and a few areas where "
            "small adjustments could help."
        )
        motivational_message = (
            "Small daily improvements, like extra water or a short walk, can make a meaningful difference."
        )
    else:
        summary = (
            "Several everyday habits triggered lifestyle visualization alerts, "
            "highlighting opportunities to build healthier routines."
        )
        motivational_message = (
            "Every positive change counts—start with one manageable habit today and build from there."
        )

    organ_texts: Dict[str, str] = {}
    for organ in ORGAN_IDS:
        organ_id: OrganId = organ  # type: ignore[assignment]
        impact = engine_result.organs[organ_id]
        organ_texts[organ_id] = _build_organ_fallback_explanation(
            organ_id, impact.status, impact.reasons
        )

    recommendations = [rec.recommendation for rec in engine_result.recommendations]
    for general_tip in _GENERAL_RECOMMENDATIONS:
        if len(recommendations) >= 5:
            break
        if general_tip not in recommendations:
            recommendations.append(general_tip)
        if len(recommendations) >= 3 and len(engine_result.recommendations) >= 3:
            break

    # Ensure 3 to 5 recommendations to satisfy AIExplanation schema.
    while len(recommendations) < 3:
        for tip in _GENERAL_RECOMMENDATIONS:
            if tip not in recommendations:
                recommendations.append(tip)
            if len(recommendations) >= 3:
                break

    return AIExplanation(
        summary=summary,
        organ_explanations=OrganExplanations(**organ_texts),
        recommendations=recommendations[:5],
        motivational_message=motivational_message,
    )


def _build_prompt(
    lifestyle_input: LifestyleInput, engine_result: EngineResult
) -> str:
    """Build a structured educational prompt without logging sensitive data."""
    organ_summary = {
        organ: {
            "status": impact.status,
            "impact_score": impact.impact_score,
            "reasons": impact.reasons,
        }
        for organ, impact in engine_result.organs.items()
    }
    payload = {
        "self_reported_habits": lifestyle_input.model_dump(),
        "overall_lifestyle_score": engine_result.overall_score,
        "triggered_factors": engine_result.triggered_factors,
        "rule_based_recommendations": [
            rec.recommendation for rec in engine_result.recommendations
        ],
        "organ_visualizations": organ_summary,
    }
    return (
        "Generate an educational, beginner-friendly explanation for this BODYVERSE "
        "lifestyle visualization summary. Do not change any scores or statuses. "
        "Provide a short summary, one simple educational sentence per organ "
        "(brain, heart, lungs, liver, kidneys, stomach), 3 to 5 practical "
        "recommendations, and a short motivational message.\n\n"
        f"Context:\n{json.dumps(payload, indent=2)}"
    )


def _call_gemini_api(
    api_key: str,
    model_name: str,
    prompt: str,
) -> AIExplanation:
    """Call the official Google Gen AI SDK and validate structured JSON output."""
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=GEMINI_TIMEOUT_MS),
    )
    response = client.models.generate_content(
        model=model_name,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=_SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            response_schema=AIExplanation,
            temperature=0.4,
        ),
    )
    raw_text = (response.text or "").strip()
    if not raw_text:
        raise ValueError("Empty response received from Gemini.")
    return AIExplanation.model_validate_json(raw_text)


def generate_educational_explanation(
    lifestyle_input: LifestyleInput,
    engine_result: EngineResult,
) -> Tuple[AIExplanation, AISource]:
    """Return Gemini-generated educational explanations or deterministic fallback."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return build_fallback_explanation(engine_result), "rule_based_fallback"

    model_name = os.getenv("GEMINI_MODEL", "").strip() or DEFAULT_GEMINI_MODEL
    prompt = _build_prompt(lifestyle_input, engine_result)

    try:
        explanation = _call_gemini_api(
            api_key=api_key,
            model_name=model_name,
            prompt=prompt,
        )
        return explanation, "gemini"
    except genai_errors.APIError as exc:
        logger.warning("Gemini API error (status=%s); using fallback.", getattr(exc, "code", "unknown"))
    except (ValidationError, ValueError, json.JSONDecodeError):
        logger.warning("Gemini returned malformed or invalid structured output; using fallback.")
    except (TimeoutError, OSError):
        logger.warning("Gemini request timed out or encountered a network error; using fallback.")
    except Exception:
        logger.warning("Unexpected Gemini integration failure; using fallback.")

    return build_fallback_explanation(engine_result), "rule_based_fallback"
