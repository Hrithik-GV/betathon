"""Deterministic rule-based lifestyle impact engine for BODYVERSE.

All thresholds and impact weights below are illustrative adult-oriented
educational constants used solely to drive 3D mascot visualization states.
They are not clinically validated and do not diagnose any medical condition.
"""

from dataclasses import dataclass
from typing import Dict, List, Tuple

from schemas.lifestyle import (
    AnimationId,
    EducationalRecommendation,
    LifestyleInput,
    ORGAN_IDS,
    OrganId,
    OrganImpact,
    VisualizationState,
)

# ---------------------------------------------------------------------------
# Illustrative educational thresholds (not clinically validated)
# ---------------------------------------------------------------------------
SLEEP_CRITICAL_BELOW_HOURS = 6.0
SLEEP_MODERATE_BELOW_HOURS = 7.0

WATER_LOW_BELOW_LITERS = 1.5
WATER_MODERATE_BELOW_LITERS = 2.0

EXERCISE_LOW_BELOW_MINUTES = 20
EXERCISE_MODERATE_BELOW_MINUTES = 30

SCREEN_TIME_HIGH_ABOVE_HOURS = 8.0
SCREEN_TIME_MODERATE_ABOVE_HOURS = 6.0

# Visualization state score boundaries (0-100 scale)
WARNING_THRESHOLD = 30
CRITICAL_THRESHOLD = 60
MAX_SCORE = 100
MIN_SCORE = 0

# Standardized educational visualization metadata per state.
# Note: Organ keys (brain, heart, lungs, liver, kidneys, stomach) are abstract
# identifiers; the frontend must map them to actual human.glb mesh names.
VISUALIZATION_METADATA: Dict[VisualizationState, Tuple[str, AnimationId]] = {
    "normal": ("#22C55E", "idle"),
    "warning": ("#F59E0B", "pulse"),
    "critical": ("#EF4444", "intense_pulse"),
}


@dataclass(frozen=True)
class _RuleOutcome:
    """Internal representation of a single triggered lifestyle rule."""

    factor: str
    reason: str
    recommendation: str
    organ_impacts: Dict[OrganId, int]


def _deduplicate_preserve_order(items: List[str]) -> List[str]:
    """Return unique strings while preserving first-seen order."""
    seen = set()
    result: List[str] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result


def classify_visualization_state(impact_score: int) -> VisualizationState:
    """Map an organ impact score (0-100) to an educational visualization state."""
    if impact_score >= CRITICAL_THRESHOLD:
        return "critical"
    if impact_score >= WARNING_THRESHOLD:
        return "warning"
    return "normal"


def _evaluate_rules(data: LifestyleInput) -> List[_RuleOutcome]:
    """Evaluate all deterministic lifestyle rules against validated input."""
    outcomes: List[_RuleOutcome] = []

    # 1. Sleep duration -> Brain, Heart
    if data.sleep_hours < SLEEP_CRITICAL_BELOW_HOURS:
        outcomes.append(
            _RuleOutcome(
                factor="Insufficient sleep",
                reason="Insufficient sleep",
                recommendation="Aim for 7 to 9 hours of consistent sleep each night.",
                organ_impacts={"brain": 30, "heart": 20},
            )
        )
    elif data.sleep_hours < SLEEP_MODERATE_BELOW_HOURS:
        outcomes.append(
            _RuleOutcome(
                factor="Slightly short sleep",
                reason="Slightly short sleep duration",
                recommendation="Aim for 7 to 9 hours of consistent sleep each night.",
                organ_impacts={"brain": 15, "heart": 10},
            )
        )

    # 2. Water intake -> Kidneys, Brain
    if data.water_intake_liters < WATER_LOW_BELOW_LITERS:
        outcomes.append(
            _RuleOutcome(
                factor="Low water intake",
                reason="Low water intake",
                recommendation="Keep a water bottle nearby and drink water regularly throughout the day.",
                organ_impacts={"kidneys": 35, "brain": 15},
            )
        )
    elif data.water_intake_liters < WATER_MODERATE_BELOW_LITERS:
        outcomes.append(
            _RuleOutcome(
                factor="Moderate water intake",
                reason="Below-target daily water intake",
                recommendation="Keep a water bottle nearby and drink water regularly throughout the day.",
                organ_impacts={"kidneys": 15, "brain": 10},
            )
        )

    # 3. Physical activity -> Heart
    if data.exercise_minutes < EXERCISE_LOW_BELOW_MINUTES:
        outcomes.append(
            _RuleOutcome(
                factor="Low physical activity",
                reason="Low physical activity",
                recommendation="Include at least 30 minutes of moderate physical activity most days.",
                organ_impacts={"heart": 30},
            )
        )
    elif data.exercise_minutes < EXERCISE_MODERATE_BELOW_MINUTES:
        outcomes.append(
            _RuleOutcome(
                factor="Moderate physical activity",
                reason="Below-target daily physical activity",
                recommendation="Include at least 30 minutes of moderate physical activity most days.",
                organ_impacts={"heart": 15},
            )
        )

    # 4. Junk food frequency -> Heart, Stomach, Liver
    if data.junk_food_frequency == "high":
        outcomes.append(
            _RuleOutcome(
                factor="Frequent junk food",
                reason="Frequent junk food",
                recommendation="Swap processed snacks for whole foods, fruits, and vegetables.",
                organ_impacts={"heart": 25, "stomach": 35, "liver": 30},
            )
        )
    elif data.junk_food_frequency == "moderate":
        outcomes.append(
            _RuleOutcome(
                factor="Moderate junk food",
                reason="Moderate junk food intake",
                recommendation="Swap processed snacks for whole foods, fruits, and vegetables.",
                organ_impacts={"heart": 10, "stomach": 15, "liver": 10},
            )
        )

    # 5. Stress level -> Brain, Heart, Stomach
    if data.stress_level == "high":
        outcomes.append(
            _RuleOutcome(
                factor="High stress",
                reason="High stress",
                recommendation="Practice daily stress-relief habits such as deep breathing or short walks.",
                organ_impacts={"brain": 30, "heart": 25, "stomach": 25},
            )
        )
    elif data.stress_level == "moderate":
        outcomes.append(
            _RuleOutcome(
                factor="Moderate stress",
                reason="Moderate stress level",
                recommendation="Practice daily stress-relief habits such as deep breathing or short walks.",
                organ_impacts={"brain": 15, "heart": 10, "stomach": 10},
            )
        )

    # 6. Screen time -> Brain
    if data.screen_time_hours > SCREEN_TIME_HIGH_ABOVE_HOURS:
        outcomes.append(
            _RuleOutcome(
                factor="Excessive screen time",
                reason="Excessive screen time",
                recommendation="Take regular screen breaks and limit bright screens before bedtime.",
                organ_impacts={"brain": 25},
            )
        )
    elif data.screen_time_hours > SCREEN_TIME_MODERATE_ABOVE_HOURS:
        outcomes.append(
            _RuleOutcome(
                factor="Elevated screen time",
                reason="Elevated daily screen time",
                recommendation="Take regular screen breaks and limit bright screens before bedtime.",
                organ_impacts={"brain": 10},
            )
        )

    # 7. Smoking -> Lungs, Heart
    if data.smoking:
        outcomes.append(
            _RuleOutcome(
                factor="Smoking",
                reason="Smoking",
                recommendation="Seek supportive resources to reduce or quit smoking.",
                organ_impacts={"lungs": 65, "heart": 35},
            )
        )

    # 8. Alcohol consumption -> Liver, Brain, Stomach
    if data.alcohol_consumption == "frequent":
        outcomes.append(
            _RuleOutcome(
                factor="Frequent alcohol consumption",
                reason="Frequent alcohol consumption",
                recommendation="Limit alcohol intake and include alcohol-free days each week.",
                organ_impacts={"liver": 45, "brain": 25, "stomach": 30},
            )
        )
    elif data.alcohol_consumption == "occasional":
        outcomes.append(
            _RuleOutcome(
                factor="Occasional alcohol consumption",
                reason="Occasional alcohol consumption",
                recommendation="Keep alcohol consumption moderate and stay hydrated.",
                organ_impacts={"liver": 15, "stomach": 10},
            )
        )

    return outcomes


def calculate_overall_score(organ_scores: Dict[OrganId, int]) -> int:
    """Compute overall lifestyle score (0-100, higher is more favorable).

    Formula:
        overall_score = clamp(100 - round(mean(organ_impact_scores)), 0, 100)
    """
    if not organ_scores:
        return MAX_SCORE
    average_impact = sum(organ_scores.values()) / len(organ_scores)
    raw_score = MAX_SCORE - round(average_impact)
    return max(MIN_SCORE, min(MAX_SCORE, raw_score))


def evaluate_lifestyle_rules(
    data: LifestyleInput,
) -> Tuple[
    int,
    Dict[OrganId, int],
    Dict[OrganId, List[str]],
    List[str],
    List[EducationalRecommendation],
]:
    """Run deterministic rule evaluation and return scores, reasons, and recommendations."""
    outcomes = _evaluate_rules(data)

    organ_scores: Dict[OrganId, int] = {organ: 0 for organ in ORGAN_IDS}  # type: ignore[misc]
    organ_reasons: Dict[OrganId, List[str]] = {organ: [] for organ in ORGAN_IDS}  # type: ignore[misc]
    triggered_factors: List[str] = []
    structured_recommendations: List[EducationalRecommendation] = []
    seen_recommendations = set()

    for outcome in outcomes:
        triggered_factors.append(outcome.factor)
        for organ, contribution in outcome.organ_impacts.items():
            organ_scores[organ] = min(MAX_SCORE, organ_scores[organ] + contribution)
            organ_reasons[organ].append(outcome.reason)

        if outcome.recommendation not in seen_recommendations:
            seen_recommendations.add(outcome.recommendation)
            structured_recommendations.append(
                EducationalRecommendation(
                    factor=outcome.factor,
                    recommendation=outcome.recommendation,
                    related_organs=list(outcome.organ_impacts.keys()),
                )
            )

    for organ in ORGAN_IDS:
        organ_reasons[organ] = _deduplicate_preserve_order(organ_reasons[organ])  # type: ignore[index]

    overall_score = calculate_overall_score(organ_scores)
    return (
        overall_score,
        organ_scores,
        organ_reasons,
        _deduplicate_preserve_order(triggered_factors),
        structured_recommendations,
    )


@dataclass(frozen=True)
class EngineResult:
    """Complete deterministic output from the rule-based health engine."""

    overall_score: int
    organs: Dict[OrganId, OrganImpact]
    triggered_factors: List[str]
    recommendations: List[EducationalRecommendation]


def get_visualization_metadata(state: VisualizationState) -> Tuple[str, AnimationId]:
    """Return (hex_color, animation_id) for a given visualization state."""
    return VISUALIZATION_METADATA[state]


def build_organ_impacts(
    organ_scores: Dict[OrganId, int],
    organ_reasons: Dict[OrganId, List[str]],
) -> Dict[OrganId, OrganImpact]:
    """Build standardized OrganImpact objects with color and animation metadata."""
    organs: Dict[OrganId, OrganImpact] = {}  # type: ignore[assignment]
    for organ in ORGAN_IDS:
        organ_id: OrganId = organ  # type: ignore[assignment]
        score = organ_scores[organ_id]
        state = classify_visualization_state(score)
        color, animation = get_visualization_metadata(state)
        organs[organ_id] = OrganImpact(
            status=state,
            impact_score=score,
            color=color,
            animation=animation,
            reasons=organ_reasons[organ_id],
        )
    return organs


def analyze_lifestyle(data: LifestyleInput) -> EngineResult:
    """Run deterministic lifestyle rules and attach 3D visualization metadata."""
    (
        overall_score,
        organ_scores,
        organ_reasons,
        triggered_factors,
        recommendations,
    ) = evaluate_lifestyle_rules(data)
    organs = build_organ_impacts(organ_scores, organ_reasons)
    return EngineResult(
        overall_score=overall_score,
        organs=organs,
        triggered_factors=triggered_factors,
        recommendations=recommendations,
    )

