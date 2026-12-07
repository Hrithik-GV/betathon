"""Pydantic schemas for BODYVERSE lifestyle inputs, nutrition tracking, and responses."""

from datetime import date
from typing import Dict, List, Literal, Optional, Tuple

from pydantic import BaseModel, ConfigDict, Field, field_validator

ORGAN_IDS: Tuple[str, ...] = (
    "brain",
    "heart",
    "lungs",
    "liver",
    "kidneys",
    "stomach",
)

CANONICAL_NUTRIENT_FIELDS: Tuple[str, ...] = (
    "calories_kcal",
    "protein_g",
    "carbohydrates_g",
    "fat_g",
    "saturated_fat_g",
    "trans_fat_g",
    "fibre_g",
    "total_sugar_g",
    "added_sugar_g",
    "sodium_mg",
)

OrganId = Literal["brain", "heart", "lungs", "liver", "kidneys", "stomach"]
VisualizationState = Literal["normal", "warning", "critical"]
AnimationId = Literal["idle", "pulse", "intense_pulse"]
FrequencyLevel = Literal["low", "moderate", "high"]
AlcoholLevel = Literal["none", "occasional", "frequent"]
AISource = Literal["gemini", "rule_based_fallback"]

NutritionBasis = Literal[
    "per_100g",
    "per_100ml",
    "per_serving",
    "per_portion",
    "unknown",
]
NutrientSource = Literal[
    "ai_estimated",
    "label_extracted",
    "user_entered",
    "user_corrected",
    "measured",
    "calculated",
]
QuantityUnit = Literal["g", "ml", "serving"]
MealCategory = Literal["breakfast", "lunch", "dinner", "snacks"]
UncertaintyLevel = Literal["low", "medium", "high"]


class NutrientValues(BaseModel):
    """Canonical nutritional fields with explicit null for unknown values."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    calories_kcal: Optional[float] = Field(default=None, ge=0.0, le=50000.0)
    protein_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    carbohydrates_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    fat_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    saturated_fat_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    trans_fat_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    fibre_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    total_sugar_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    added_sugar_g: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    sodium_mg: Optional[float] = Field(default=None, ge=0.0, le=100000.0)


class NutrientProvenance(BaseModel):
    """Per-nutrient provenance tracking data sources."""

    model_config = ConfigDict(extra="forbid")

    calories_kcal: Optional[NutrientSource] = None
    protein_g: Optional[NutrientSource] = None
    carbohydrates_g: Optional[NutrientSource] = None
    fat_g: Optional[NutrientSource] = None
    saturated_fat_g: Optional[NutrientSource] = None
    trans_fat_g: Optional[NutrientSource] = None
    fibre_g: Optional[NutrientSource] = None
    total_sugar_g: Optional[NutrientSource] = None
    added_sugar_g: Optional[NutrientSource] = None
    sodium_mg: Optional[NutrientSource] = None


class FoodQuantity(BaseModel):
    """Explicit quantity and unit for food portions or reference bases."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    value: float = Field(..., gt=0.0, le=100000.0)
    unit: QuantityUnit


class NutritionValidationWarning(BaseModel):
    """Non-mutating cross-field consistency warning for nutritional values."""

    model_config = ConfigDict(extra="forbid")

    code: str
    message: str
    fields: List[str] = Field(default_factory=list)


def check_nutrient_consistency(
    nutrients: NutrientValues,
    reference_quantity: Optional[FoodQuantity] = None,
) -> List[NutritionValidationWarning]:
    """Return consistency warnings without modifying suspicious printed values.

    Includes a 0.5 g rounding tolerance for regional label rounding differences.
    """
    warnings: List[NutritionValidationWarning] = []
    tolerance = 0.5

    if (
        nutrients.added_sugar_g is not None
        and nutrients.total_sugar_g is not None
        and nutrients.added_sugar_g > nutrients.total_sugar_g + tolerance
    ):
        warnings.append(
            NutritionValidationWarning(
                code="ADDED_SUGAR_EXCEEDS_TOTAL",
                message="Added sugar exceeds total sugar; please verify against the label.",
                fields=["added_sugar_g", "total_sugar_g"],
            )
        )

    if (
        nutrients.saturated_fat_g is not None
        and nutrients.fat_g is not None
        and nutrients.saturated_fat_g > nutrients.fat_g + tolerance
    ):
        warnings.append(
            NutritionValidationWarning(
                code="SATURATED_FAT_EXCEEDS_TOTAL",
                message="Saturated fat exceeds total fat; please verify against the label.",
                fields=["saturated_fat_g", "fat_g"],
            )
        )

    if (
        nutrients.trans_fat_g is not None
        and nutrients.fat_g is not None
        and nutrients.trans_fat_g > nutrients.fat_g + tolerance
    ):
        warnings.append(
            NutritionValidationWarning(
                code="TRANS_FAT_EXCEEDS_TOTAL",
                message="Trans fat exceeds total fat; please verify against the label.",
                fields=["trans_fat_g", "fat_g"],
            )
        )

    if reference_quantity is not None and reference_quantity.unit in ("g", "ml"):
        macro_sum = sum(
            val
            for val in (
                nutrients.protein_g,
                nutrients.carbohydrates_g,
                nutrients.fat_g,
            )
            if val is not None
        )
        if macro_sum > (reference_quantity.value * 1.15) + tolerance:
            warnings.append(
                NutritionValidationWarning(
                    code="MACROS_EXCEED_REFERENCE_QUANTITY",
                    message=(
                        "Combined macronutrients exceed the stated reference quantity; "
                        "verify units and reference basis."
                    ),
                    fields=["protein_g", "carbohydrates_g", "fat_g"],
                )
            )

    return warnings


class FoodItem(BaseModel):
    """Detected or user-reviewed food item from an AI meal scan."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    item_id: str = Field(..., min_length=1, max_length=128)
    name: str = Field(..., min_length=1, max_length=200)
    quantity: FoodQuantity
    nutrition_basis: NutritionBasis = "per_portion"
    reference_quantity: Optional[FoodQuantity] = None
    nutrients: NutrientValues
    nutrient_provenance: Optional[NutrientProvenance] = None
    source: NutrientSource = "ai_estimated"
    uncertainty: UncertaintyLevel = "medium"
    assumptions: List[str] = Field(default_factory=list)
    missing_fields: List[str] = Field(default_factory=list)

    @field_validator("name")
    @classmethod
    def strip_non_empty_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Food name cannot be empty.")
        return cleaned


class MealScanResponse(BaseModel):
    """Structured AI Food Scanner response requiring user review."""

    model_config = ConfigDict(extra="forbid")

    scan_id: str
    scan_type: Literal["meal"] = "meal"
    status: Literal["review_required", "unclear_image"] = "review_required"
    requires_confirmation: bool = True
    items: List[FoodItem] = Field(default_factory=list)
    combined_totals: Optional[NutrientValues] = None
    warnings: List[str] = Field(default_factory=list)
    message: Optional[str] = None


class PackageNutritionColumn(BaseModel):
    """Single nutrition column extracted from a packaged food label."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    column_id: str = Field(..., min_length=1, max_length=64)
    basis: NutritionBasis
    reference_quantity: Optional[FoodQuantity] = None
    nutrients: NutrientValues
    source: NutrientSource = "label_extracted"
    original_energy_kj: Optional[float] = Field(default=None, ge=0.0, le=200000.0)
    original_salt_g: Optional[float] = Field(default=None, ge=0.0, le=1000.0)
    sodium_calculated_from_salt: bool = False
    uncertain_fields: List[str] = Field(default_factory=list)
    warnings: List[NutritionValidationWarning] = Field(default_factory=list)


class PackageScanResponse(BaseModel):
    """Structured Packaged Food Scanner response requiring user confirmation."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    scan_id: str
    scan_type: Literal["packaged"] = "packaged"
    status: Literal["review_required", "unclear_image"] = "review_required"
    requires_confirmation: bool = True
    product_name: Optional[str] = None
    brand: Optional[str] = None
    package_quantity: Optional[FoodQuantity] = None
    serving_size: Optional[FoodQuantity] = None
    servings_per_package: Optional[float] = Field(default=None, gt=0.0, le=1000.0)
    nutrition_columns: List[PackageNutritionColumn] = Field(default_factory=list)
    missing_fields: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    message: Optional[str] = None


class NutritionCalculationRequest(BaseModel):
    """Preview request for deterministic portion nutrient calculation."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    nutrition_basis: NutritionBasis
    reference_quantity: Optional[FoodQuantity] = None
    reference_nutrients: NutrientValues
    consumed_quantity: FoodQuantity
    serving_size: Optional[FoodQuantity] = None
    package_quantity: Optional[FoodQuantity] = None
    packages_consumed: Optional[float] = Field(default=None, gt=0.0, le=100.0)
    source: NutrientSource = "user_entered"
    nutrient_provenance: Optional[NutrientProvenance] = None
    composition_unchanged: bool = True


class NutritionCalculationResponse(BaseModel):
    """Deterministic portion calculation preview response."""

    model_config = ConfigDict(extra="forbid")

    success: bool = True
    nutrition_basis: NutritionBasis
    consumed_quantity: FoodQuantity
    consumed_nutrients: NutrientValues
    reference_nutrients: NutrientValues
    nutrient_provenance: NutrientProvenance
    warnings: List[NutritionValidationWarning] = Field(default_factory=list)


class FoodEntryCreate(BaseModel):
    """Validated payload to confirm and save a food log entry."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    scan_id: Optional[str] = Field(default=None, min_length=1, max_length=128)
    source_item_id: Optional[str] = Field(default=None, min_length=1, max_length=128)
    consumption_event_id: Optional[str] = Field(default=None, min_length=1, max_length=128)
    food_name: str = Field(..., min_length=1, max_length=200)
    meal_category: MealCategory
    consumption_date: date
    consumed_quantity: FoodQuantity
    nutrition_basis: NutritionBasis
    reference_quantity: Optional[FoodQuantity] = None
    reference_nutrients: NutrientValues
    serving_size: Optional[FoodQuantity] = None
    source: NutrientSource = "user_entered"
    nutrient_provenance: Optional[NutrientProvenance] = None
    acknowledge_missing_nutrients: bool = False
    composition_unchanged: bool = True

    @field_validator("food_name")
    @classmethod
    def strip_food_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Food name cannot be empty.")
        return cleaned


class FoodEntryUpdate(BaseModel):
    """Partial update payload for an existing confirmed food entry."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    food_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    meal_category: Optional[MealCategory] = None
    consumption_date: Optional[date] = None
    consumed_quantity: Optional[FoodQuantity] = None
    nutrition_basis: Optional[NutritionBasis] = None
    reference_quantity: Optional[FoodQuantity] = None
    reference_nutrients: Optional[NutrientValues] = None
    serving_size: Optional[FoodQuantity] = None
    source: Optional[NutrientSource] = None
    nutrient_provenance: Optional[NutrientProvenance] = None
    expected_revision: Optional[int] = Field(default=None, ge=1)

    @field_validator("food_name")
    @classmethod
    def strip_optional_food_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Food name cannot be empty.")
        return cleaned


class FoodEntry(BaseModel):
    """Confirmed session-scoped food log entry."""

    model_config = ConfigDict(extra="forbid")

    entry_id: str
    scan_id: Optional[str] = None
    source_item_id: Optional[str] = None
    food_name: str
    meal_category: MealCategory
    consumption_date: date
    consumed_quantity: float
    consumed_unit: QuantityUnit
    nutrition_basis: NutritionBasis
    reference_quantity: Optional[FoodQuantity] = None
    original_reference_nutrients: NutrientValues
    calculated_consumed_nutrients: NutrientValues
    nutrient_provenance: NutrientProvenance
    confirmation_status: Literal["confirmed"] = "confirmed"
    warnings: List[NutritionValidationWarning] = Field(default_factory=list)
    created_at: str
    updated_at: str
    revision: int = Field(..., ge=1)


class NutrientCoverage(BaseModel):
    """Completeness tracking for a single nutrient across a day's entries."""

    model_config = ConfigDict(extra="forbid")

    known_entries: int = Field(..., ge=0)
    unknown_entries: int = Field(..., ge=0)
    complete: bool


class MealNutritionSummary(BaseModel):
    """Meal-wise entry count and nutrient totals."""

    model_config = ConfigDict(extra="forbid")

    entry_count: int = Field(..., ge=0)
    calories_kcal: Optional[float] = None
    totals: NutrientValues


class DailyNutritionSummary(BaseModel):
    """Aggregated daily nutrition summary for a session and local date."""

    model_config = ConfigDict(extra="forbid")

    date: date
    entry_count: int = Field(..., ge=0)
    totals: NutrientValues
    meals: Dict[MealCategory, MealNutritionSummary]
    nutrient_coverage: Dict[str, NutrientCoverage]
    estimated_entry_count: int = Field(..., ge=0)
    label_derived_entry_count: int = Field(..., ge=0)
    day_complete: bool
    contains_estimates: bool
    estimated_energy_expenditure_kcal: Optional[float] = None
    estimated_energy_balance_kcal: Optional[float] = None
    warnings: List[str] = Field(default_factory=list)


SleepQuality = Literal["poor", "fair", "good", "excellent"]
BiologicalSex = Literal["male", "female"]


class UserEnergyProfile(BaseModel):
    """Optional adult profile used for illustrative energy expenditure estimates."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    weight_kg: float = Field(..., ge=20.0, le=300.0)
    height_cm: float = Field(..., ge=80.0, le=250.0)
    age_years: int = Field(..., ge=13, le=120)
    biological_sex: BiologicalSex


class DailyLifestyleUpsert(BaseModel):
    """Daily lifestyle record persisted once per session and local date."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    date: date
    sleep_hours: float = Field(..., ge=0.0, le=24.0)
    sleep_quality: Optional[SleepQuality] = None
    water_intake_liters: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    exercise_minutes: int = Field(..., ge=0, le=1440)
    stress_level: FrequencyLevel
    sitting_hours: Optional[float] = Field(default=None, ge=0.0, le=24.0)
    screen_time_hours: Optional[float] = Field(default=None, ge=0.0, le=24.0)
    smoking: Optional[bool] = None
    alcohol_consumption: Optional[AlcoholLevel] = None


class DailyLifestyleRecord(BaseModel):
    """Persisted daily lifestyle document from daily_lifestyle collection."""

    model_config = ConfigDict(extra="forbid")

    record_id: str
    date: date
    sleep_hours: float
    sleep_quality: Optional[SleepQuality] = None
    water_intake_liters: Optional[float] = None
    exercise_minutes: int
    stress_level: FrequencyLevel
    sitting_hours: Optional[float] = None
    screen_time_hours: Optional[float] = None
    smoking: Optional[bool] = None
    alcohol_consumption: Optional[AlcoholLevel] = None
    created_at: str
    updated_at: str
    revision: int = Field(..., ge=1)


class SimulationNutritionSummary(BaseModel):
    """Optional daily nutrition snapshot attached to LifestyleAnalysis."""

    model_config = ConfigDict(extra="forbid")

    date: date
    calories_kcal: Optional[float] = None
    protein_g: Optional[float] = None
    carbohydrates_g: Optional[float] = None
    fat_g: Optional[float] = None
    fibre_g: Optional[float] = None
    total_sugar_g: Optional[float] = None
    added_sugar_g: Optional[float] = None
    sodium_mg: Optional[float] = None
    day_complete: bool = False
    contains_estimates: bool = False


class NutritionAssessment(BaseModel):
    """Assessment metadata describing how structured nutrition informed simulation."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["available", "partial_data", "unavailable", "legacy_fallback"]
    triggered_rules: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class LifestyleInput(BaseModel):
    """Self-reported daily lifestyle habits (not clinical measurements)."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    sleep_hours: float = Field(
        ...,
        ge=0.0,
        le=24.0,
        description="Self-reported average sleep duration in hours per day (0-24).",
    )
    water_intake_liters: float = Field(
        ...,
        ge=0.0,
        le=10.0,
        description="Self-reported daily water intake in liters (0-10).",
    )
    exercise_minutes: int = Field(
        ...,
        ge=0,
        le=1440,
        description="Self-reported daily physical activity in minutes (0-1440).",
    )
    junk_food_frequency: Optional[FrequencyLevel] = Field(
        default=None,
        description=(
            "Legacy/optional self-reported junk food frequency (low, moderate, high). "
            "Ignored when confirmed structured nutrition is available."
        ),
    )
    diet_quality: Optional[FrequencyLevel] = Field(
        default=None,
        description="Deprecated optional diet quality field preserved for legacy compatibility.",
    )
    stress_level: FrequencyLevel = Field(
        ...,
        description="Self-reported stress level: low, moderate, or high.",
    )
    screen_time_hours: float = Field(
        ...,
        ge=0.0,
        le=24.0,
        description="Self-reported daily recreational/work screen time in hours (0-24).",
    )
    smoking: bool = Field(
        ...,
        description="Self-reported smoking status (true or false).",
    )
    alcohol_consumption: AlcoholLevel = Field(
        ...,
        description="Self-reported alcohol consumption: none, occasional, or frequent.",
    )
    nutrition_date: Optional[date] = Field(
        default=None,
        description="Optional local consumption date (YYYY-MM-DD) for confirmed food log lookup.",
    )
    sleep_quality: Optional[SleepQuality] = Field(
        default=None,
        description="Optional self-reported sleep quality (poor, fair, good, excellent).",
    )
    sitting_hours: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=24.0,
        description="Optional self-reported daily sitting duration in hours (0-24).",
    )
    is_what_if: bool = Field(
        default=False,
        description="When true, runs a hypothetical simulation without saving to simulation_history.",
    )


class OrganImpact(BaseModel):
    """Educational visualization state and impact metadata for a single organ."""

    model_config = ConfigDict(extra="forbid")

    status: VisualizationState = Field(
        ...,
        description="Educational visualization intensity state (not medical severity).",
    )
    impact_score: int = Field(
        ...,
        ge=0,
        le=100,
        description="Rule-based visualization intensity score between 0 and 100.",
    )
    color: str = Field(
        ...,
        description="Hex color code corresponding to the visualization state.",
    )
    animation: AnimationId = Field(
        ...,
        description="Animation identifier for the 3D mascot organ.",
    )
    reasons: List[str] = Field(
        default_factory=list,
        description="Human-readable lifestyle factors contributing to this organ's state.",
    )
    explanation: str = Field(
        default="",
        description="Simple educational explanation for this organ.",
    )


class EducationalRecommendation(BaseModel):
    """Structured practical lifestyle recommendation linked to a triggered factor."""

    model_config = ConfigDict(extra="forbid")

    factor: str = Field(..., description="Triggered lifestyle factor name.")
    recommendation: str = Field(..., description="Practical everyday lifestyle suggestion.")
    related_organs: List[OrganId] = Field(
        default_factory=list,
        description="Standardized organ identifiers associated with this factor.",
    )


class OrganExplanations(BaseModel):
    """Educational explanations keyed by all six standardized organ identifiers."""

    model_config = ConfigDict(extra="forbid")

    brain: str
    heart: str
    lungs: str
    liver: str
    kidneys: str
    stomach: str


class AIExplanation(BaseModel):
    """Validated educational narrative generated by Gemini or offline fallback."""

    model_config = ConfigDict(extra="forbid")

    summary: str = Field(..., min_length=1)
    organ_explanations: OrganExplanations
    recommendations: List[str] = Field(..., min_length=3, max_length=5)
    motivational_message: str = Field(..., min_length=1)


class LifestyleAnalysis(BaseModel):
    """Complete lifestyle analysis API response consumed by the frontend."""

    model_config = ConfigDict(extra="forbid")

    success: bool = True
    overall_score: int = Field(..., ge=0, le=100)
    organs: Dict[OrganId, OrganImpact]
    summary: str
    recommendations: List[str]
    motivational_message: str
    ai_source: AISource
    disclaimer: str
    nutrition_summary: Optional[SimulationNutritionSummary] = None
    nutrition_assessment: Optional[NutritionAssessment] = None

    @field_validator("organs")
    @classmethod
    def validate_all_organs_present(
        cls, value: Dict[OrganId, OrganImpact]
    ) -> Dict[OrganId, OrganImpact]:
        """Ensure all six standardized organ identifiers are present."""
        missing = [organ for organ in ORGAN_IDS if organ not in value]
        if missing:
            raise ValueError(f"Missing standardized organ entries: {', '.join(missing)}")
        return value
