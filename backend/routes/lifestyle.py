"""Lifestyle analysis API routes for BODYVERSE."""

import logging
from typing import Dict

from fastapi import APIRouter, HTTPException, status

from schemas.lifestyle import (
    LifestyleAnalysis,
    LifestyleInput,
    ORGAN_IDS,
    OrganId,
    OrganImpact,
)
from services.gemini_service import generate_educational_explanation
from services.health_engine import analyze_lifestyle

logger = logging.getLogger("bodyverse.routes.lifestyle")

EDUCATIONAL_DISCLAIMER = (
    "BODYVERSE is an educational visualization tool and does not provide "
    "medical diagnoses or clinically validated health assessments."
)

router = APIRouter(prefix="/api/lifestyle", tags=["Lifestyle Analysis"])


@router.post(
    "/analyze",
    response_model=LifestyleAnalysis,
    status_code=status.HTTP_200_OK,
    summary="Analyze self-reported lifestyle habits",
    description=(
        "Evaluates self-reported daily lifestyle habits using deterministic "
        "educational rules, maps organ visualization states for the 3D mascot, "
        "and attaches Gemini or offline fallback educational explanations."
    ),
)
def analyze_lifestyle_endpoint(payload: LifestyleInput) -> LifestyleAnalysis:
    """Run deterministic lifestyle analysis and attach educational explanations."""
    try:
        engine_result = analyze_lifestyle(payload)
        ai_explanation, ai_source = generate_educational_explanation(
            lifestyle_input=payload,
            engine_result=engine_result,
        )

        organ_explanations_map = ai_explanation.organ_explanations.model_dump()
        merged_organs: Dict[OrganId, OrganImpact] = {}  # type: ignore[assignment]

        for organ in ORGAN_IDS:
            organ_id: OrganId = organ  # type: ignore[assignment]
            base_impact = engine_result.organs[organ_id]
            merged_organs[organ_id] = base_impact.model_copy(
                update={"explanation": organ_explanations_map[organ_id]}
            )

        return LifestyleAnalysis(
            success=True,
            overall_score=engine_result.overall_score,
            organs=merged_organs,
            summary=ai_explanation.summary,
            recommendations=ai_explanation.recommendations,
            motivational_message=ai_explanation.motivational_message,
            ai_source=ai_source,
            disclaimer=EDUCATIONAL_DISCLAIMER,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected internal error while analyzing lifestyle input.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal error occurred while analyzing lifestyle data.",
        )
