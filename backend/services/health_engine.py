"""Deterministic rule-based lifestyle impact engine for BODYVERSE.

All thresholds and impact weights below are illustrative adult-oriented
educational constants used solely to drive 3D mascot visualization states.
They are not clinically validated and do not diagnose any medical condition.
"""

from dataclasses import dataclass
from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import os
import secrets
import threading
import time
from typing import Any, Dict, List, Optional, Tuple
import uuid

from pymongo import ASCENDING, DESCENDING, MongoClient, ReturnDocument
from pymongo.database import Database

from schemas.lifestyle import (
    AnimationId,
    CANONICAL_NUTRIENT_FIELDS,
    DailyLifestyleRecord,
    DailyLifestyleUpsert,
    DailyNutritionSummary,
    EducationalRecommendation,
    FoodEntry,
    FoodEntryCreate,
    FoodEntryUpdate,
    FoodQuantity,
    LifestyleInput,
    MealCategory,
    MealNutritionSummary,
    NutrientCoverage,
    NutrientProvenance,
    NutrientSource,
    NutrientValues,
    NutritionAssessment,
    NutritionBasis,
    NutritionCalculationRequest,
    NutritionCalculationResponse,
    NutritionValidationWarning,
    ORGAN_IDS,
    OrganId,
    OrganImpact,
    SimulationNutritionSummary,
    UserEnergyProfile,
    VisualizationState,
    check_nutrient_consistency,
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

# Illustrative general adult daily nutritional reference thresholds
# (Not personalized targets; not applicable to children or clinical populations)
ADULT_REF_HIGH_SODIUM_MG = 2300.0
ADULT_REF_HIGH_SATURATED_FAT_G = 22.0
ADULT_REF_HIGH_ADDED_SUGAR_G = 36.0
ADULT_REF_LOW_FIBRE_G = 20.0
ADULT_REF_HIGH_ENERGY_KCAL = 2800.0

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


def _evaluate_rules(
    data: LifestyleInput, use_legacy_diet: bool = True
) -> List[_RuleOutcome]:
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

    # 4. Legacy junk food frequency (only when structured nutrition is unavailable)
    if use_legacy_diet:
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

    # 9. Optional sleep quality & sitting duration
    if data.sleep_quality == "poor":
        outcomes.append(
            _RuleOutcome(
                factor="Poor sleep quality",
                reason="Poor self-reported sleep quality",
                recommendation="Create a dark, quiet sleep environment and keep a regular bedtime.",
                organ_impacts={"brain": 10, "heart": 8},
            )
        )

    if data.sitting_hours is not None and data.sitting_hours > 9.0:
        outcomes.append(
            _RuleOutcome(
                factor="Prolonged sitting",
                reason="Prolonged daily sitting duration",
                recommendation="Stand up and move briefly every 45 to 60 minutes during the day.",
                organ_impacts={"heart": 12},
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


def _evaluate_structured_nutrition_rules(
    daily: DailyNutritionSummary,
) -> Tuple[List[_RuleOutcome], NutritionAssessment, SimulationNutritionSummary]:
    """Evaluate confirmed daily nutrition totals using general adult reference thresholds."""
    outcomes: List[_RuleOutcome] = []
    triggered_rule_names: List[str] = []
    warnings: List[str] = list(daily.warnings)
    totals = daily.totals

    if totals.sodium_mg is not None and totals.sodium_mg > ADULT_REF_HIGH_SODIUM_MG:
        rule_name = "high_sodium_intake"
        triggered_rule_names.append(rule_name)
        outcomes.append(
            _RuleOutcome(
                factor="High sodium intake",
                reason="Elevated daily sodium intake (cardiovascular and fluid-balance education)",
                recommendation="Choose lower-sodium whole foods and compare sodium on packaged food labels.",
                organ_impacts={"heart": 15, "kidneys": 15},
            )
        )

    if (
        totals.saturated_fat_g is not None
        and totals.saturated_fat_g > ADULT_REF_HIGH_SATURATED_FAT_G
    ):
        rule_name = "high_saturated_fat_intake"
        triggered_rule_names.append(rule_name)
        outcomes.append(
            _RuleOutcome(
                factor="High saturated fat intake",
                reason="Elevated saturated fat intake (cardiovascular health education)",
                recommendation="Balance meals with unsaturated fats such as nuts, seeds, and olive oil.",
                organ_impacts={"heart": 15},
            )
        )

    # Never substitute total_sugar_g for added_sugar_g
    if (
        totals.added_sugar_g is not None
        and totals.added_sugar_g > ADULT_REF_HIGH_ADDED_SUGAR_G
    ):
        rule_name = "high_added_sugar_intake"
        triggered_rule_names.append(rule_name)
        outcomes.append(
            _RuleOutcome(
                factor="High added sugar intake",
                reason="Elevated added sugar intake (metabolic health education)",
                recommendation="Limit sweetened drinks and snacks high in added sugars.",
                organ_impacts={"liver": 15, "heart": 10},
            )
        )

    # Never infer inadequate fibre from an incomplete day
    if (
        daily.day_complete
        and totals.fibre_g is not None
        and totals.fibre_g < ADULT_REF_LOW_FIBRE_G
    ):
        rule_name = "low_fibre_intake"
        triggered_rule_names.append(rule_name)
        outcomes.append(
            _RuleOutcome(
                factor="Low fibre intake",
                reason="Low daily fibre intake on a completed log (digestive health education)",
                recommendation="Include fibre-rich foods such as vegetables, legumes, fruits, and whole grains.",
                organ_impacts={"stomach": 12},
            )
        )

    if (
        totals.calories_kcal is not None
        and totals.calories_kcal > ADULT_REF_HIGH_ENERGY_KCAL
    ):
        rule_name = "unbalanced_energy_intake"
        triggered_rule_names.append(rule_name)
        outcomes.append(
            _RuleOutcome(
                factor="Unbalanced energy intake",
                reason="Elevated daily energy intake (energy balance education)",
                recommendation="Pay attention to portion sizes and balance energy intake with daily activity.",
                organ_impacts={"liver": 10, "stomach": 10},
            )
        )

    if not daily.day_complete:
        warnings.append("Daily nutritional intake may be incomplete.")

    status_value = "available" if daily.day_complete and not daily.contains_estimates else "partial_data"
    assessment = NutritionAssessment(
        status=status_value,
        triggered_rules=triggered_rule_names,
        warnings=_deduplicate_preserve_order(warnings),
    )
    summary = SimulationNutritionSummary(
        date=daily.date,
        calories_kcal=totals.calories_kcal,
        protein_g=totals.protein_g,
        carbohydrates_g=totals.carbohydrates_g,
        fat_g=totals.fat_g,
        fibre_g=totals.fibre_g,
        total_sugar_g=totals.total_sugar_g,
        added_sugar_g=totals.added_sugar_g,
        sodium_mg=totals.sodium_mg,
        day_complete=daily.day_complete,
        contains_estimates=daily.contains_estimates,
    )
    return outcomes, assessment, summary


def evaluate_lifestyle_rules(
    data: LifestyleInput,
    daily_nutrition: Optional[DailyNutritionSummary] = None,
) -> Tuple[
    int,
    Dict[OrganId, int],
    Dict[OrganId, List[str]],
    List[str],
    List[EducationalRecommendation],
    Optional[NutritionAssessment],
    Optional[SimulationNutritionSummary],
]:
    """Run deterministic rule evaluation and return scores, reasons, and recommendations."""
    has_confirmed_nutrition = (
        daily_nutrition is not None and daily_nutrition.entry_count > 0
    )

    if has_confirmed_nutrition:
        # Structured nutrition replaces legacy junk_food_frequency / diet_quality rules
        outcomes = _evaluate_rules(data, use_legacy_diet=False)
        nut_outcomes, nut_assessment, nut_summary = _evaluate_structured_nutrition_rules(
            daily_nutrition  # type: ignore[arg-type]
        )
        outcomes.extend(nut_outcomes)
    elif data.junk_food_frequency is not None:
        outcomes = _evaluate_rules(data, use_legacy_diet=True)
        nut_assessment = NutritionAssessment(
            status="legacy_fallback",
            triggered_rules=[],
            warnings=[
                "No confirmed food log entries found; evaluated legacy diet input for backwards compatibility."
            ],
        )
        nut_summary = None
    else:
        outcomes = _evaluate_rules(data, use_legacy_diet=False)
        nut_assessment = NutritionAssessment(
            status="unavailable",
            triggered_rules=[],
            warnings=["No confirmed nutrition data available for the selected date."],
        )
        nut_summary = None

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
        nut_assessment,
        nut_summary,
    )


@dataclass(frozen=True)
class EngineResult:
    """Complete deterministic output from the rule-based health engine."""

    overall_score: int
    organs: Dict[OrganId, OrganImpact]
    triggered_factors: List[str]
    recommendations: List[EducationalRecommendation]
    nutrition_assessment: Optional[NutritionAssessment] = None
    nutrition_summary: Optional[SimulationNutritionSummary] = None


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


def analyze_lifestyle(
    data: LifestyleInput,
    daily_nutrition: Optional[DailyNutritionSummary] = None,
) -> EngineResult:
    """Run deterministic lifestyle rules and attach 3D visualization metadata."""
    (
        overall_score,
        organ_scores,
        organ_reasons,
        triggered_factors,
        recommendations,
        nutrition_assessment,
        nutrition_summary,
    ) = evaluate_lifestyle_rules(data, daily_nutrition=daily_nutrition)
    organs = build_organ_impacts(organ_scores, organ_reasons)
    return EngineResult(
        overall_score=overall_score,
        organs=organs,
        triggered_factors=triggered_factors,
        recommendations=recommendations,
        nutrition_assessment=nutrition_assessment,
        nutrition_summary=nutrition_summary,
    )


# ---------------------------------------------------------------------------
# Deterministic Nutrition Portion Calculation Engine (Stage 6)
# Rounding policy: exact Decimal arithmetic internally; round HALF_UP to
# 2 decimal places at the API presentation boundary.
# ---------------------------------------------------------------------------
_NUTRIENT_QUANTIZE = Decimal("0.01")


class NutritionCalculationError(Exception):
    """Structured error for invalid or incompatible nutrition calculations."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def _round_nutrient(value: Decimal) -> float:
    """Round a non-negative Decimal nutrient value for API presentation."""
    rounded = value.quantize(_NUTRIENT_QUANTIZE, rounding=ROUND_HALF_UP)
    return float(max(Decimal("0"), rounded))


def _resolve_consumed_amount(
    consumed_quantity: FoodQuantity,
    target_unit: str,
    serving_size: Optional[FoodQuantity],
    package_quantity: Optional[FoodQuantity],
    packages_consumed: Optional[float],
) -> Decimal:
    """Resolve consumed quantity in target_unit ('g' or 'ml') without guessing."""
    if packages_consumed is not None:
        if package_quantity is None:
            raise NutritionCalculationError(
                422,
                "MISSING_PACKAGE_QUANTITY",
                "Package quantity is required when calculating from packages_consumed.",
            )
        if package_quantity.unit != target_unit:
            raise NutritionCalculationError(
                422,
                "INCOMPATIBLE_UNITS",
                f"Cannot convert package unit '{package_quantity.unit}' to '{target_unit}'.",
            )
        return Decimal(str(packages_consumed)) * Decimal(str(package_quantity.value))

    if consumed_quantity.unit == target_unit:
        return Decimal(str(consumed_quantity.value))

    if consumed_quantity.unit == "serving":
        if serving_size is None:
            raise NutritionCalculationError(
                422,
                "MISSING_SERVING_SIZE",
                f"Serving size in '{target_unit}' is required to convert servings.",
            )
        if serving_size.unit != target_unit:
            raise NutritionCalculationError(
                422,
                "INCOMPATIBLE_UNITS",
                f"Serving size unit '{serving_size.unit}' is incompatible with '{target_unit}'.",
            )
        return Decimal(str(consumed_quantity.value)) * Decimal(str(serving_size.value))

    raise NutritionCalculationError(
        422,
        "INCOMPATIBLE_UNITS",
        f"Cannot convert '{consumed_quantity.unit}' to '{target_unit}' without an explicit conversion factor.",
    )


def _compute_scaling_factor(
    nutrition_basis: NutritionBasis,
    consumed_quantity: FoodQuantity,
    reference_quantity: Optional[FoodQuantity],
    serving_size: Optional[FoodQuantity],
    package_quantity: Optional[FoodQuantity],
    packages_consumed: Optional[float],
    composition_unchanged: bool,
) -> Decimal:
    """Compute exact Decimal scaling factor for deterministic portion math."""
    if not composition_unchanged:
        raise NutritionCalculationError(
            422,
            "COMPOSITION_CHANGED",
            "Food composition changed; provide revised nutritional values or perform a new scan.",
        )

    if nutrition_basis == "per_100g":
        grams = _resolve_consumed_amount(
            consumed_quantity, "g", serving_size, package_quantity, packages_consumed
        )
        return grams / Decimal("100")

    if nutrition_basis == "per_100ml":
        millilitres = _resolve_consumed_amount(
            consumed_quantity, "ml", serving_size, package_quantity, packages_consumed
        )
        return millilitres / Decimal("100")

    if nutrition_basis == "per_serving":
        if packages_consumed is not None:
            if package_quantity is None or serving_size is None:
                raise NutritionCalculationError(
                    422,
                    "MISSING_SERVING_OR_PACKAGE_SIZE",
                    "Package quantity and serving size are required when using packages_consumed.",
                )
            if package_quantity.unit != serving_size.unit:
                raise NutritionCalculationError(
                    422,
                    "INCOMPATIBLE_UNITS",
                    "Package quantity unit must match serving size unit.",
                )
            total_amount = Decimal(str(packages_consumed)) * Decimal(str(package_quantity.value))
            return total_amount / Decimal(str(serving_size.value))

        if consumed_quantity.unit == "serving":
            return Decimal(str(consumed_quantity.value))

        if serving_size is None:
            raise NutritionCalculationError(
                422,
                "MISSING_SERVING_SIZE",
                "Serving size is required to compute servings from grams or millilitres.",
            )
        if consumed_quantity.unit != serving_size.unit:
            raise NutritionCalculationError(
                422,
                "INCOMPATIBLE_UNITS",
                f"Consumed unit '{consumed_quantity.unit}' does not match serving size unit '{serving_size.unit}'.",
            )
        return Decimal(str(consumed_quantity.value)) / Decimal(str(serving_size.value))

    if nutrition_basis == "per_portion":
        if reference_quantity is None:
            raise NutritionCalculationError(
                422,
                "MISSING_REFERENCE_QUANTITY",
                "Reference quantity is required for per_portion scaling.",
            )
        if consumed_quantity.unit != reference_quantity.unit:
            raise NutritionCalculationError(
                422,
                "INCOMPATIBLE_UNITS",
                f"Consumed unit '{consumed_quantity.unit}' does not match reference unit '{reference_quantity.unit}'.",
            )
        return Decimal(str(consumed_quantity.value)) / Decimal(str(reference_quantity.value))

    # unknown basis
    if reference_quantity is not None and consumed_quantity.unit == reference_quantity.unit:
        return Decimal(str(consumed_quantity.value)) / Decimal(str(reference_quantity.value))
    if consumed_quantity.unit == "serving" and consumed_quantity.value == 1.0:
        return Decimal("1")
    raise NutritionCalculationError(
        422,
        "UNKNOWN_NUTRITION_BASIS",
        "Cannot scale nutrients with 'unknown' basis unless reference_quantity matches consumed_quantity unit.",
    )


def build_effective_provenance(
    nutrients: NutrientValues,
    default_source: NutrientSource,
    existing_provenance: Optional[NutrientProvenance] = None,
) -> NutrientProvenance:
    """Retain per-nutrient provenance while keeping null fields as null."""
    nutrient_dict = nutrients.model_dump()
    existing_dict = existing_provenance.model_dump() if existing_provenance else {}
    prov_out: Dict[str, Optional[NutrientSource]] = {}
    for field in CANONICAL_NUTRIENT_FIELDS:
        if nutrient_dict.get(field) is None:
            prov_out[field] = None
        else:
            prov_out[field] = existing_dict.get(field) or default_source
    return NutrientProvenance(**prov_out)


def calculate_consumed_nutrition(
    nutrition_basis: NutritionBasis,
    reference_nutrients: NutrientValues,
    consumed_quantity: FoodQuantity,
    reference_quantity: Optional[FoodQuantity] = None,
    serving_size: Optional[FoodQuantity] = None,
    package_quantity: Optional[FoodQuantity] = None,
    packages_consumed: Optional[float] = None,
    source: NutrientSource = "user_entered",
    nutrient_provenance: Optional[NutrientProvenance] = None,
    composition_unchanged: bool = True,
) -> Tuple[NutrientValues, NutrientProvenance, List[NutritionValidationWarning]]:
    """Deterministically scale reference nutrients to consumed quantity."""
    scale = _compute_scaling_factor(
        nutrition_basis=nutrition_basis,
        consumed_quantity=consumed_quantity,
        reference_quantity=reference_quantity,
        serving_size=serving_size,
        package_quantity=package_quantity,
        packages_consumed=packages_consumed,
        composition_unchanged=composition_unchanged,
    )

    ref_dict = reference_nutrients.model_dump()
    consumed_dict: Dict[str, Optional[float]] = {}
    for field in CANONICAL_NUTRIENT_FIELDS:
        raw_val = ref_dict.get(field)
        if raw_val is None:
            consumed_dict[field] = None
        else:
            scaled = Decimal(str(raw_val)) * scale
            consumed_dict[field] = _round_nutrient(scaled)

    consumed_nutrients = NutrientValues(**consumed_dict)
    effective_provenance = build_effective_provenance(
        nutrients=consumed_nutrients,
        default_source=source,
        existing_provenance=nutrient_provenance,
    )
    warnings = check_nutrient_consistency(reference_nutrients, reference_quantity)
    return consumed_nutrients, effective_provenance, warnings


def calculate_nutrition_preview(
    request: NutritionCalculationRequest,
) -> NutritionCalculationResponse:
    """Compute a non-persisted portion calculation preview."""
    consumed_nutrients, provenance, warnings = calculate_consumed_nutrition(
        nutrition_basis=request.nutrition_basis,
        reference_nutrients=request.reference_nutrients,
        consumed_quantity=request.consumed_quantity,
        reference_quantity=request.reference_quantity,
        serving_size=request.serving_size,
        package_quantity=request.package_quantity,
        packages_consumed=request.packages_consumed,
        source=request.source,
        nutrient_provenance=request.nutrient_provenance,
        composition_unchanged=request.composition_unchanged,
    )
    return NutritionCalculationResponse(
        success=True,
        nutrition_basis=request.nutrition_basis,
        consumed_quantity=request.consumed_quantity,
        consumed_nutrients=consumed_nutrients,
        reference_nutrients=request.reference_nutrients,
        nutrient_provenance=provenance,
        warnings=warnings,
    )


# ---------------------------------------------------------------------------
# MongoDB Atlas Persistence Layer (with mongomock fallback when URI is unset)
# Collections: food_logs, daily_lifestyle, simulation_history,
#              nutrition_sessions, scan_drafts, user_profiles, day_completions
# ---------------------------------------------------------------------------
SESSION_TTL_SECONDS = 24 * 60 * 60
DRAFT_TTL_SECONDS = 30 * 60
MAX_ENTRIES_PER_SESSION = 500


class FoodLogError(Exception):
    """Structured error for session, draft, conflict, and food log failures."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


_DB_LOCK = threading.RLock()
_MONGO_CLIENT: Any = None
_MONGO_DB: Optional[Database] = None
_STORAGE_MODE: str = "uninitialized"


def _ensure_indexes(db: Database) -> None:
    """Create required indexes idempotently across collections."""
    db["nutrition_sessions"].create_index([("session_id", ASCENDING)], unique=True)
    db["scan_drafts"].create_index(
        [("session_id", ASCENDING), ("scan_id", ASCENDING)], unique=True
    )
    db["food_logs"].create_index(
        [("session_id", ASCENDING), ("entry_id", ASCENDING)], unique=True
    )
    db["food_logs"].create_index(
        [("session_id", ASCENDING), ("consumption_date", ASCENDING)]
    )
    db["daily_lifestyle"].create_index(
        [("session_id", ASCENDING), ("date", ASCENDING)], unique=True
    )
    db["simulation_history"].create_index([("snapshot_id", ASCENDING)], unique=True)
    db["simulation_history"].create_index(
        [("session_id", ASCENDING), ("date", ASCENDING), ("created_at", DESCENDING)]
    )
    db["user_profiles"].create_index([("session_id", ASCENDING)], unique=True)
    db["day_completions"].create_index(
        [("session_id", ASCENDING), ("date", ASCENDING)], unique=True
    )


def _get_mongo_db() -> Database:
    """Return initialized MongoDB Atlas Database, or mongomock if MONGODB_URI is empty."""
    global _MONGO_CLIENT, _MONGO_DB, _STORAGE_MODE
    with _DB_LOCK:
        if _MONGO_DB is not None:
            return _MONGO_DB

        uri = os.getenv("MONGODB_URI", "").strip()
        db_name = os.getenv("MONGODB_DB_NAME", "bodyverse").strip() or "bodyverse"

        if uri:
            client: Any = MongoClient(uri, serverSelectionTimeoutMS=5000)
            client.admin.command("ping")
            _STORAGE_MODE = "mongodb_atlas"
        else:
            import mongomock

            client = mongomock.MongoClient()
            _STORAGE_MODE = "mongomock_in_memory"

        _MONGO_CLIENT = client
        _MONGO_DB = client[db_name]
        _ensure_indexes(_MONGO_DB)
        return _MONGO_DB


def get_storage_backend_info() -> str:
    """Return active persistence backend identifier without exposing secrets."""
    _get_mongo_db()
    return _STORAGE_MODE


def _now_utc_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).isoformat()


def create_nutrition_session() -> Tuple[str, str]:
    """Create a new opaque, unpredictable session identifier persisted in MongoDB."""
    db = _get_mongo_db()
    now_ts = time.time()
    expires_ts = now_ts + SESSION_TTL_SECONDS
    session_id = secrets.token_urlsafe(32)
    expires_iso = datetime.fromtimestamp(expires_ts, tz=timezone.utc).isoformat()

    db["nutrition_sessions"].insert_one(
        {
            "session_id": session_id,
            "created_at": now_ts,
            "expires_at": expires_ts,
            "expires_iso": expires_iso,
        }
    )
    return session_id, expires_iso


def _require_valid_session(session_id: Optional[str]) -> str:
    """Validate session_id against MongoDB and return cleaned session_id."""
    if not session_id or not session_id.strip():
        raise FoodLogError(
            401,
            "MISSING_SESSION",
            "X-Session-Id header is required for nutrition operations.",
        )
    clean_sid = session_id.strip()
    db = _get_mongo_db()
    now_ts = time.time()
    doc = db["nutrition_sessions"].find_one({"session_id": clean_sid})
    if doc is None or doc.get("expires_at", 0) <= now_ts:
        if doc is not None:
            db["nutrition_sessions"].delete_one({"session_id": clean_sid})
        raise FoodLogError(
            401,
            "INVALID_OR_EXPIRED_SESSION",
            "Session is invalid or has expired. Create a new session via POST /api/nutrition/session.",
        )
    return clean_sid


def register_scan_draft(
    session_id: str,
    scan_id: str,
    scan_type: str,
    item_ids: List[str],
) -> None:
    """Register a temporary scan draft in MongoDB without storing image bytes."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    now_ts = time.time()
    db["scan_drafts"].delete_many(
        {"session_id": clean_sid, "expires_at": {"$lte": now_ts}}
    )
    db["scan_drafts"].replace_one(
        {"session_id": clean_sid, "scan_id": scan_id},
        {
            "session_id": clean_sid,
            "scan_id": scan_id,
            "scan_type": scan_type,
            "item_ids": list(item_ids),
            "confirmed_item_ids": [],
            "expires_at": now_ts + DRAFT_TTL_SECONDS,
        },
        upsert=True,
    )


def _payload_hash(payload: FoodEntryCreate) -> str:
    """Return deterministic SHA-256 hash of a FoodEntryCreate payload."""
    return hashlib.sha256(payload.model_dump_json().encode("utf-8")).hexdigest()


def _doc_to_food_entry(doc: Dict[str, Any]) -> FoodEntry:
    """Convert a MongoDB food_logs document into a validated FoodEntry schema."""
    clean = {k: v for k, v in doc.items() if k not in ("_id", "session_id", "idempotency_key", "payload_hash")}
    return FoodEntry.model_validate(clean)


def create_food_entry(
    session_id: str,
    payload: FoodEntryCreate,
    idempotency_key: Optional[str] = None,
) -> FoodEntry:
    """Validate, calculate, and persist a confirmed food entry in food_logs."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    now_ts = time.time()
    req_hash = _payload_hash(payload)
    clean_key = idempotency_key.strip() if idempotency_key and idempotency_key.strip() else None

    with _DB_LOCK:
        if clean_key:
            existing_doc = db["food_logs"].find_one(
                {"session_id": clean_sid, "idempotency_key": clean_key}
            )
            if existing_doc is not None:
                if existing_doc.get("payload_hash") != req_hash:
                    raise FoodLogError(
                        409,
                        "IDEMPOTENCY_CONFLICT",
                        "Idempotency-Key was already used with a different request payload.",
                    )
                return _doc_to_food_entry(existing_doc)

        if payload.scan_id is not None:
            draft = db["scan_drafts"].find_one(
                {"session_id": clean_sid, "scan_id": payload.scan_id}
            )
            if draft is None or draft.get("expires_at", 0) <= now_ts:
                raise FoodLogError(
                    404,
                    "SCAN_DRAFT_NOT_FOUND_OR_EXPIRED",
                    "Scan draft not found or expired; please re-scan or submit as manual entry.",
                )
            item_key = payload.source_item_id or "__default__"
            if (
                item_key in draft.get("confirmed_item_ids", [])
                and payload.consumption_event_id is None
            ):
                raise FoodLogError(
                    409,
                    "DUPLICATE_SCAN_CONFIRMATION",
                    (
                        "This scan item has already been confirmed. Provide a new "
                        "consumption_event_id to intentionally log another serving."
                    ),
                )

        if db["food_logs"].count_documents({"session_id": clean_sid}) >= MAX_ENTRIES_PER_SESSION:
            raise FoodLogError(
                429,
                "FOOD_LOG_CAPACITY_REACHED",
                "Maximum number of food log entries reached for this session.",
            )

        consumed_nutrients, provenance, warnings = calculate_consumed_nutrition(
            nutrition_basis=payload.nutrition_basis,
            reference_nutrients=payload.reference_nutrients,
            consumed_quantity=payload.consumed_quantity,
            reference_quantity=payload.reference_quantity,
            serving_size=payload.serving_size,
            source=payload.source,
            nutrient_provenance=payload.nutrient_provenance,
            composition_unchanged=payload.composition_unchanged,
        )

        has_nulls = any(
            getattr(consumed_nutrients, field) is None
            for field in CANONICAL_NUTRIENT_FIELDS
        )
        if has_nulls and not payload.acknowledge_missing_nutrients:
            warnings.append(
                NutritionValidationWarning(
                    code="UNKNOWN_NUTRIENTS_PRESENT",
                    message="Some nutritional fields are unknown and preserved as null.",
                    fields=[
                        field
                        for field in CANONICAL_NUTRIENT_FIELDS
                        if getattr(consumed_nutrients, field) is None
                    ],
                )
            )

        now_iso = _now_utc_iso()
        entry = FoodEntry(
            entry_id=str(uuid.uuid4()),
            scan_id=payload.scan_id,
            source_item_id=payload.source_item_id,
            food_name=payload.food_name,
            meal_category=payload.meal_category,
            consumption_date=payload.consumption_date,
            consumed_quantity=payload.consumed_quantity.value,
            consumed_unit=payload.consumed_quantity.unit,
            nutrition_basis=payload.nutrition_basis,
            reference_quantity=payload.reference_quantity,
            original_reference_nutrients=payload.reference_nutrients,
            calculated_consumed_nutrients=consumed_nutrients,
            nutrient_provenance=provenance,
            confirmation_status="confirmed",
            warnings=warnings,
            created_at=now_iso,
            updated_at=now_iso,
            revision=1,
        )

        doc = entry.model_dump(mode="json")
        doc["session_id"] = clean_sid
        if clean_key:
            doc["idempotency_key"] = clean_key
            doc["payload_hash"] = req_hash

        db["food_logs"].insert_one(doc)

        if payload.scan_id is not None:
            item_key = payload.source_item_id or "__default__"
            db["scan_drafts"].update_one(
                {"session_id": clean_sid, "scan_id": payload.scan_id},
                {"$addToSet": {"confirmed_item_ids": item_key}},
            )

        return entry


def list_food_entries(
    session_id: str,
    consumption_date: Optional[date] = None,
    meal_category: Optional[MealCategory] = None,
) -> List[FoodEntry]:
    """List confirmed food entries from food_logs with optional date/meal filters."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    query: Dict[str, Any] = {"session_id": clean_sid}
    if consumption_date is not None:
        query["consumption_date"] = consumption_date.isoformat()
    if meal_category is not None:
        query["meal_category"] = meal_category

    cursor = db["food_logs"].find(query).sort("created_at", ASCENDING)
    return [_doc_to_food_entry(doc) for doc in cursor]


def get_food_entry(session_id: str, entry_id: str) -> FoodEntry:
    """Retrieve a single confirmed food entry from food_logs."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    doc = db["food_logs"].find_one({"session_id": clean_sid, "entry_id": entry_id})
    if doc is None:
        raise FoodLogError(404, "ENTRY_NOT_FOUND", "Food entry not found.")
    return _doc_to_food_entry(doc)


def update_food_entry(
    session_id: str,
    entry_id: str,
    payload: FoodEntryUpdate,
) -> FoodEntry:
    """Update an existing confirmed food entry in food_logs and recalculate."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()

    with _DB_LOCK:
        existing_doc = db["food_logs"].find_one(
            {"session_id": clean_sid, "entry_id": entry_id}
        )
        if existing_doc is None:
            raise FoodLogError(404, "ENTRY_NOT_FOUND", "Food entry not found.")
        existing = _doc_to_food_entry(existing_doc)

        if (
            payload.expected_revision is not None
            and payload.expected_revision != existing.revision
        ):
            raise FoodLogError(
                409,
                "REVISION_CONFLICT",
                (
                    f"Entry revision conflict: expected {payload.expected_revision}, "
                    f"current is {existing.revision}."
                ),
            )

        new_qty = payload.consumed_quantity or FoodQuantity(
            value=existing.consumed_quantity, unit=existing.consumed_unit
        )
        new_basis = payload.nutrition_basis or existing.nutrition_basis
        new_ref_qty = (
            payload.reference_quantity
            if payload.reference_quantity is not None
            else existing.reference_quantity
        )
        new_ref_nutrients = (
            payload.reference_nutrients
            if payload.reference_nutrients is not None
            else existing.original_reference_nutrients
        )
        new_prov_input = (
            payload.nutrient_provenance
            if payload.nutrient_provenance is not None
            else existing.nutrient_provenance
        )
        new_source: NutrientSource = payload.source or "user_corrected"

        consumed_nutrients, provenance, warnings = calculate_consumed_nutrition(
            nutrition_basis=new_basis,
            reference_nutrients=new_ref_nutrients,
            consumed_quantity=new_qty,
            reference_quantity=new_ref_qty,
            serving_size=payload.serving_size,
            source=new_source,
            nutrient_provenance=new_prov_input,
        )

        updated = existing.model_copy(
            update={
                "food_name": payload.food_name or existing.food_name,
                "meal_category": payload.meal_category or existing.meal_category,
                "consumption_date": payload.consumption_date or existing.consumption_date,
                "consumed_quantity": new_qty.value,
                "consumed_unit": new_qty.unit,
                "nutrition_basis": new_basis,
                "reference_quantity": new_ref_qty,
                "original_reference_nutrients": new_ref_nutrients,
                "calculated_consumed_nutrients": consumed_nutrients,
                "nutrient_provenance": provenance,
                "warnings": warnings,
                "updated_at": _now_utc_iso(),
                "revision": existing.revision + 1,
            }
        )

        updated_doc = updated.model_dump(mode="json")
        db["food_logs"].update_one(
            {"session_id": clean_sid, "entry_id": entry_id},
            {"$set": updated_doc},
        )
        return updated


def delete_food_entry(session_id: str, entry_id: str) -> None:
    """Delete a confirmed food entry from food_logs."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    result = db["food_logs"].delete_one(
        {"session_id": clean_sid, "entry_id": entry_id}
    )
    if result.deleted_count == 0:
        raise FoodLogError(404, "ENTRY_NOT_FOUND", "Food entry not found.")


def set_day_completion_status(
    session_id: str, consumption_date: date, complete: bool
) -> None:
    """Explicitly mark a local consumption date as complete or partial."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    date_str = consumption_date.isoformat()
    if complete:
        db["day_completions"].replace_one(
            {"session_id": clean_sid, "date": date_str},
            {"session_id": clean_sid, "date": date_str, "day_complete": True},
            upsert=True,
        )
    else:
        db["day_completions"].delete_one({"session_id": clean_sid, "date": date_str})


def is_day_marked_complete(session_id: str, consumption_date: date) -> bool:
    """Return whether a session explicitly marked the given date as complete."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    doc = db["day_completions"].find_one(
        {"session_id": clean_sid, "date": consumption_date.isoformat()}
    )
    return bool(doc and doc.get("day_complete"))


# ---------------------------------------------------------------------------
# User Energy Profile, Daily Lifestyle (daily_lifestyle) & History
# ---------------------------------------------------------------------------
def upsert_user_energy_profile(
    session_id: str, profile: UserEnergyProfile
) -> UserEnergyProfile:
    """Persist or update optional adult profile for energy expenditure estimation."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    doc = profile.model_dump(mode="json")
    doc["session_id"] = clean_sid
    doc["updated_at"] = _now_utc_iso()
    db["user_profiles"].replace_one({"session_id": clean_sid}, doc, upsert=True)
    return profile


def get_user_energy_profile(session_id: str) -> Optional[UserEnergyProfile]:
    """Retrieve optional adult energy profile for a session."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    doc = db["user_profiles"].find_one({"session_id": clean_sid})
    if doc is None:
        return None
    clean = {k: v for k, v in doc.items() if k not in ("_id", "session_id", "updated_at")}
    return UserEnergyProfile.model_validate(clean)


def estimate_daily_energy_expenditure(
    profile: UserEnergyProfile,
    exercise_minutes: int = 0,
    sitting_hours: Optional[float] = None,
) -> float:
    """Estimate daily energy expenditure (kcal) using Mifflin-St Jeor + activity factor."""
    base = (
        Decimal("10") * Decimal(str(profile.weight_kg))
        + Decimal("6.25") * Decimal(str(profile.height_cm))
        - Decimal("5") * Decimal(str(profile.age_years))
    )
    bmr = base + (Decimal("5") if profile.biological_sex == "male" else Decimal("-161"))

    if exercise_minutes >= 60:
        multiplier = Decimal("1.55")
    elif exercise_minutes >= 30:
        multiplier = Decimal("1.375")
    elif sitting_hours is not None and sitting_hours >= 10.0 and exercise_minutes < 15:
        multiplier = Decimal("1.2")
    else:
        multiplier = Decimal("1.25")

    return _round_nutrient(bmr * multiplier)


def upsert_daily_lifestyle(
    session_id: str, payload: DailyLifestyleUpsert
) -> DailyLifestyleRecord:
    """Create or update the single daily_lifestyle document for (session_id, date)."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    date_str = payload.date.isoformat()
    now_iso = _now_utc_iso()

    set_fields = payload.model_dump(mode="json")
    set_fields["date"] = date_str
    set_fields["updated_at"] = now_iso

    doc = db["daily_lifestyle"].find_one_and_update(
        {"session_id": clean_sid, "date": date_str},
        {
            "$set": set_fields,
            "$setOnInsert": {
                "record_id": str(uuid.uuid4()),
                "session_id": clean_sid,
                "created_at": now_iso,
            },
            "$inc": {"revision": 1},
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    clean = {k: v for k, v in doc.items() if k not in ("_id", "session_id")}
    return DailyLifestyleRecord.model_validate(clean)


def get_daily_lifestyle(
    session_id: str, target_date: date
) -> Optional[DailyLifestyleRecord]:
    """Retrieve the persisted daily_lifestyle record for (session_id, target_date)."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    doc = db["daily_lifestyle"].find_one(
        {"session_id": clean_sid, "date": target_date.isoformat()}
    )
    if doc is None:
        return None
    clean = {k: v for k, v in doc.items() if k not in ("_id", "session_id")}
    return DailyLifestyleRecord.model_validate(clean)


def save_simulation_snapshot(
    session_id: str,
    target_date: date,
    lifestyle_input: LifestyleInput,
    engine_result: EngineResult,
    ai_source: str,
) -> Dict[str, Any]:
    """Persist a confirmed actual-lifestyle simulation snapshot in simulation_history."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    snapshot_id = str(uuid.uuid4())
    now_iso = _now_utc_iso()

    doc: Dict[str, Any] = {
        "snapshot_id": snapshot_id,
        "session_id": clean_sid,
        "date": target_date.isoformat(),
        "overall_score": engine_result.overall_score,
        "organs": {
            organ: impact.model_dump(mode="json")
            for organ, impact in engine_result.organs.items()
        },
        "lifestyle_input": lifestyle_input.model_dump(mode="json"),
        "nutrition_summary": (
            engine_result.nutrition_summary.model_dump(mode="json")
            if engine_result.nutrition_summary
            else None
        ),
        "nutrition_assessment": (
            engine_result.nutrition_assessment.model_dump(mode="json")
            if engine_result.nutrition_assessment
            else None
        ),
        "ai_source": ai_source,
        "created_at": now_iso,
    }
    db["simulation_history"].insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id" and k != "session_id"}


def list_simulation_history(
    session_id: str, target_date: Optional[date] = None
) -> List[Dict[str, Any]]:
    """List saved actual-lifestyle simulation snapshots for a session."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    query: Dict[str, Any] = {"session_id": clean_sid}
    if target_date is not None:
        query["date"] = target_date.isoformat()
    cursor = db["simulation_history"].find(query).sort("created_at", DESCENDING).limit(50)
    return [
        {k: v for k, v in doc.items() if k not in ("_id", "session_id")}
        for doc in cursor
    ]


# ---------------------------------------------------------------------------
# Deterministic Daily & Meal-Wise Nutrition Aggregation (Stage 9)
# ---------------------------------------------------------------------------
_MEAL_CATEGORIES: Tuple[MealCategory, ...] = ("breakfast", "lunch", "dinner", "snacks")


def _aggregate_entry_group(
    entries: List[FoodEntry],
) -> Tuple[NutrientValues, Dict[str, NutrientCoverage]]:
    """Sum nutrients deterministically from confirmed entries without fabricating zeros."""
    totals_dict: Dict[str, Optional[float]] = {}
    coverage_dict: Dict[str, NutrientCoverage] = {}
    total_entries = len(entries)

    for field in CANONICAL_NUTRIENT_FIELDS:
        known_vals: List[Decimal] = []
        for entry in entries:
            val = getattr(entry.calculated_consumed_nutrients, field)
            if val is not None:
                known_vals.append(Decimal(str(val)))

        known_count = len(known_vals)
        unknown_count = total_entries - known_count

        if known_count == 0:
            totals_dict[field] = None
        else:
            totals_dict[field] = _round_nutrient(sum(known_vals, Decimal("0")))

        coverage_dict[field] = NutrientCoverage(
            known_entries=known_count,
            unknown_entries=unknown_count,
            complete=(total_entries > 0 and unknown_count == 0),
        )

    return NutrientValues(**totals_dict), coverage_dict


def aggregate_daily_nutrition(
    session_id: str,
    target_date: date,
) -> DailyNutritionSummary:
    """Aggregate confirmed daily and meal-wise nutrition from food_logs in MongoDB."""
    clean_sid = _require_valid_session(session_id)
    db = _get_mongo_db()
    date_str = target_date.isoformat()

    # Use MongoDB aggregation pipeline to gather confirmed entries for session & local date
    pipeline = [
        {"$match": {"session_id": clean_sid, "consumption_date": date_str}},
        {"$sort": {"created_at": ASCENDING}},
    ]
    day_docs = list(db["food_logs"].aggregate(pipeline))
    day_entries = [_doc_to_food_entry(doc) for doc in day_docs]
    day_complete = is_day_marked_complete(clean_sid, target_date)

    totals, coverage = _aggregate_entry_group(day_entries)

    meals: Dict[MealCategory, MealNutritionSummary] = {}  # type: ignore[assignment]
    for category in _MEAL_CATEGORIES:
        cat_entries = [e for e in day_entries if e.meal_category == category]
        cat_totals, _ = _aggregate_entry_group(cat_entries)
        meals[category] = MealNutritionSummary(
            entry_count=len(cat_entries),
            calories_kcal=cat_totals.calories_kcal,
            totals=cat_totals,
        )

    estimated_count = 0
    label_count = 0
    for entry in day_entries:
        sources = set(entry.nutrient_provenance.model_dump().values())
        if "ai_estimated" in sources:
            estimated_count += 1
        if "label_extracted" in sources:
            label_count += 1

    contains_estimates = estimated_count > 0
    warnings: List[str] = []
    if not day_entries:
        warnings.append("No confirmed food entries logged for this date.")
    elif contains_estimates or any(not cov.complete for cov in coverage.values()):
        warnings.append("Some nutritional values are estimated or unavailable.")

    # Optional energy expenditure & energy balance from user profile + daily lifestyle
    estimated_expenditure: Optional[float] = None
    estimated_balance: Optional[float] = None
    profile = get_user_energy_profile(clean_sid)
    if profile is not None:
        lifestyle_rec = get_daily_lifestyle(clean_sid, target_date)
        ex_min = lifestyle_rec.exercise_minutes if lifestyle_rec else 0
        sit_hrs = lifestyle_rec.sitting_hours if lifestyle_rec else None
        estimated_expenditure = estimate_daily_energy_expenditure(
            profile, exercise_minutes=ex_min, sitting_hours=sit_hrs
        )
        if totals.calories_kcal is not None:
            balance_dec = Decimal(str(totals.calories_kcal)) - Decimal(str(estimated_expenditure))
            estimated_balance = float(
                balance_dec.quantize(_NUTRIENT_QUANTIZE, rounding=ROUND_HALF_UP)
            )

    return DailyNutritionSummary(
        date=target_date,
        entry_count=len(day_entries),
        totals=totals,
        meals=meals,
        nutrient_coverage=coverage,
        estimated_entry_count=estimated_count,
        label_derived_entry_count=label_count,
        day_complete=day_complete,
        contains_estimates=contains_estimates,
        estimated_energy_expenditure_kcal=estimated_expenditure,
        estimated_energy_balance_kcal=estimated_balance,
        warnings=warnings,
    )


