"""Lifestyle analysis and intelligent nutrition tracking API routes."""

from datetime import date
import logging
from typing import Dict, List, Optional

from fastapi import APIRouter, File, Header, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse

from schemas.lifestyle import (
    DailyLifestyleRecord,
    DailyLifestyleUpsert,
    DailyNutritionSummary,
    FoodEntry,
    FoodEntryCreate,
    FoodEntryUpdate,
    LifestyleAnalysis,
    LifestyleInput,
    MealCategory,
    MealScanResponse,
    NutritionCalculationRequest,
    NutritionCalculationResponse,
    ORGAN_IDS,
    OrganId,
    OrganImpact,
    PackageScanResponse,
    UserEnergyProfile,
)
from services.gemini_service import (
    ImageValidationError,
    ScannerServiceError,
    analyze_meal_image,
    analyze_nutrition_label,
    generate_educational_explanation,
    read_and_validate_upload,
)
from services.health_engine import (
    FoodLogError,
    NutritionCalculationError,
    aggregate_daily_nutrition,
    analyze_lifestyle,
    calculate_nutrition_preview,
    create_food_entry,
    create_nutrition_session,
    delete_food_entry,
    get_daily_lifestyle,
    get_food_entry,
    get_user_energy_profile,
    list_food_entries,
    list_simulation_history,
    register_scan_draft,
    save_simulation_snapshot,
    set_day_completion_status,
    update_food_entry,
    upsert_daily_lifestyle,
    upsert_user_energy_profile,
)

logger = logging.getLogger("bodyverse.routes.lifestyle")

EDUCATIONAL_DISCLAIMER = (
    "BODYVERSE is an educational visualization tool and does not provide "
    "medical diagnoses or clinically validated health assessments."
)

router = APIRouter()
lifestyle_router = APIRouter(prefix="/api/lifestyle", tags=["Lifestyle Analysis"])
nutrition_router = APIRouter(prefix="/api/nutrition", tags=["Nutrition Tracking"])


def _handle_food_log_error(exc: FoodLogError) -> HTTPException:
    """Convert FoodLogError to FastAPI HTTPException."""
    return HTTPException(status_code=exc.status_code, detail=exc.message)


def _handle_calculation_error(exc: NutritionCalculationError) -> HTTPException:
    """Convert NutritionCalculationError to FastAPI HTTPException."""
    return HTTPException(status_code=exc.status_code, detail=exc.message)


# ---------------------------------------------------------------------------
# Lifestyle Simulation Endpoint
# ---------------------------------------------------------------------------
@lifestyle_router.post(
    "/analyze",
    response_model=LifestyleAnalysis,
    status_code=status.HTTP_200_OK,
    summary="Analyze self-reported lifestyle habits",
    description=(
        "Evaluates self-reported daily lifestyle habits and optional session-scoped "
        "confirmed daily nutrition using deterministic educational rules, maps organ "
        "visualization states for the 3D mascot, and attaches Gemini or offline "
        "fallback educational explanations."
    ),
)
def analyze_lifestyle_endpoint(
    payload: LifestyleInput,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> LifestyleAnalysis:
    """Run deterministic lifestyle analysis and attach educational explanations."""
    try:
        daily_nutrition: Optional[DailyNutritionSummary] = None
        if x_session_id and x_session_id.strip():
            target_date = payload.nutrition_date or date.today()
            try:
                daily_nutrition = aggregate_daily_nutrition(
                    session_id=x_session_id.strip(),
                    target_date=target_date,
                )
            except FoodLogError as exc:
                raise _handle_food_log_error(exc)

        engine_result = analyze_lifestyle(payload, daily_nutrition=daily_nutrition)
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

        if x_session_id and x_session_id.strip() and not payload.is_what_if:
            save_simulation_snapshot(
                session_id=x_session_id.strip(),
                target_date=payload.nutrition_date or date.today(),
                lifestyle_input=payload,
                engine_result=engine_result,
                ai_source=ai_source,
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
            nutrition_summary=engine_result.nutrition_summary,
            nutrition_assessment=engine_result.nutrition_assessment,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected internal error while analyzing lifestyle input.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal error occurred while analyzing lifestyle data.",
        )


# ---------------------------------------------------------------------------
# Nutrition Session & Scanners
# ---------------------------------------------------------------------------
@nutrition_router.post(
    "/session",
    status_code=status.HTTP_201_CREATED,
    summary="Create an isolated MVP nutrition session",
)
def create_session_endpoint() -> Dict[str, object]:
    """Generate an opaque session identifier for temporary in-memory food logs."""
    session_id, expires_at = create_nutrition_session()
    return {
        "success": True,
        "session_id": session_id,
        "expires_at": expires_at,
        "storage_mode": "in_memory_mvp",
    }


@nutrition_router.post(
    "/scan/meal",
    response_model=MealScanResponse,
    status_code=status.HTTP_200_OK,
    summary="Scan a meal photograph using Gemini multimodal",
)
async def scan_meal_endpoint(
    image: UploadFile = File(...),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
):
    """Validate an uploaded meal photo, analyze with Gemini, and return a review draft."""
    if not x_session_id or not x_session_id.strip():
        await image.close()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-Session-Id header is required for nutrition operations.",
        )

    try:
        clean_bytes, mime_type = await read_and_validate_upload(image)
        scan_result = await analyze_meal_image(clean_bytes, mime_type)
        register_scan_draft(
            session_id=x_session_id.strip(),
            scan_id=scan_result.scan_id,
            scan_type="meal",
            item_ids=[item.item_id for item in scan_result.items],
        )
        return scan_result
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)
    except ImageValidationError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "retryable": False,
                    "manual_entry_available": True,
                },
            },
        )
    except ScannerServiceError as exc:
        return JSONResponse(status_code=exc.status_code, content=exc.to_payload())


@nutrition_router.post(
    "/scan/package",
    response_model=PackageScanResponse,
    status_code=status.HTTP_200_OK,
    summary="Scan a packaged food nutrition label using Gemini multimodal",
)
async def scan_package_endpoint(
    image: UploadFile = File(...),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
):
    """Validate an uploaded nutrition label photo and extract printed nutrition columns."""
    if not x_session_id or not x_session_id.strip():
        await image.close()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-Session-Id header is required for nutrition operations.",
        )

    try:
        clean_bytes, mime_type = await read_and_validate_upload(image)
        scan_result = await analyze_nutrition_label(clean_bytes, mime_type)
        register_scan_draft(
            session_id=x_session_id.strip(),
            scan_id=scan_result.scan_id,
            scan_type="packaged",
            item_ids=[col.column_id for col in scan_result.nutrition_columns],
        )
        return scan_result
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)
    except ImageValidationError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "retryable": False,
                    "manual_entry_available": True,
                },
            },
        )
    except ScannerServiceError as exc:
        return JSONResponse(status_code=exc.status_code, content=exc.to_payload())


# ---------------------------------------------------------------------------
# Deterministic Portion Calculation & Food Log CRUD
# ---------------------------------------------------------------------------
@nutrition_router.post(
    "/calculate",
    response_model=NutritionCalculationResponse,
    status_code=status.HTTP_200_OK,
    summary="Preview deterministic portion nutrient calculations",
)
def calculate_nutrition_endpoint(
    payload: NutritionCalculationRequest,
) -> NutritionCalculationResponse:
    """Calculate consumed nutrients deterministically without saving to the food log."""
    try:
        return calculate_nutrition_preview(payload)
    except NutritionCalculationError as exc:
        raise _handle_calculation_error(exc)


@nutrition_router.post(
    "/entries",
    response_model=FoodEntry,
    status_code=status.HTTP_201_CREATED,
    summary="Confirm and save a food entry to the session food log",
)
def create_entry_endpoint(
    payload: FoodEntryCreate,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
    idempotency_key: Optional[str] = Header(default=None, alias="Idempotency-Key"),
) -> FoodEntry:
    """Create a confirmed food entry after review/correction."""
    try:
        return create_food_entry(
            session_id=x_session_id or "",
            payload=payload,
            idempotency_key=idempotency_key,
        )
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)
    except NutritionCalculationError as exc:
        raise _handle_calculation_error(exc)


@nutrition_router.get(
    "/entries",
    response_model=List[FoodEntry],
    status_code=status.HTTP_200_OK,
    summary="List confirmed food entries for the current session",
)
def list_entries_endpoint(
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
    consumption_date: Optional[date] = Query(default=None, alias="date"),
    meal_category: Optional[MealCategory] = Query(default=None),
) -> List[FoodEntry]:
    """List confirmed food entries filtered by optional local date and meal category."""
    try:
        return list_food_entries(
            session_id=x_session_id or "",
            consumption_date=consumption_date,
            meal_category=meal_category,
        )
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.get(
    "/entries/{entry_id}",
    response_model=FoodEntry,
    status_code=status.HTTP_200_OK,
    summary="Get a single confirmed food entry",
)
def get_entry_endpoint(
    entry_id: str,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> FoodEntry:
    """Retrieve a confirmed food entry belonging to the current session."""
    try:
        return get_food_entry(session_id=x_session_id or "", entry_id=entry_id)
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.patch(
    "/entries/{entry_id}",
    response_model=FoodEntry,
    status_code=status.HTTP_200_OK,
    summary="Update a confirmed food entry and recalculate nutrients",
)
def update_entry_endpoint(
    entry_id: str,
    payload: FoodEntryUpdate,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> FoodEntry:
    """Update an existing food entry and recalculate consumed nutrition."""
    try:
        return update_food_entry(
            session_id=x_session_id or "",
            entry_id=entry_id,
            payload=payload,
        )
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)
    except NutritionCalculationError as exc:
        raise _handle_calculation_error(exc)


@nutrition_router.delete(
    "/entries/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a confirmed food entry",
)
def delete_entry_endpoint(
    entry_id: str,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> None:
    """Remove a confirmed food entry from the session food log."""
    try:
        delete_food_entry(session_id=x_session_id or "", entry_id=entry_id)
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.get(
    "/daily",
    response_model=DailyNutritionSummary,
    status_code=status.HTTP_200_OK,
    summary="Get aggregated daily nutrition totals for a local date",
)
def get_daily_nutrition_endpoint(
    consumption_date: date = Query(..., alias="date"),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> DailyNutritionSummary:
    """Aggregate confirmed food log entries for the session and local YYYY-MM-DD date."""
    try:
        return aggregate_daily_nutrition(
            session_id=x_session_id or "",
            target_date=consumption_date,
        )
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.put(
    "/daily/complete",
    status_code=status.HTTP_200_OK,
    summary="Mark a local consumption date as complete or partial",
)
def set_daily_complete_endpoint(
    consumption_date: date = Query(..., alias="date"),
    complete: bool = Query(default=True),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> Dict[str, object]:
    """Explicitly mark a local date's food log as complete or partial."""
    try:
        set_day_completion_status(
            session_id=x_session_id or "",
            consumption_date=consumption_date,
            complete=complete,
        )
        return {
            "success": True,
            "date": consumption_date.isoformat(),
            "day_complete": complete,
        }
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@lifestyle_router.put(
    "/daily",
    response_model=DailyLifestyleRecord,
    status_code=status.HTTP_200_OK,
    summary="Save or update the single daily lifestyle record for a date",
)
def upsert_daily_lifestyle_endpoint(
    payload: DailyLifestyleUpsert,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> DailyLifestyleRecord:
    """Create or update the single daily_lifestyle document for session and date."""
    try:
        return upsert_daily_lifestyle(session_id=x_session_id or "", payload=payload)
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@lifestyle_router.get(
    "/daily",
    response_model=Optional[DailyLifestyleRecord],
    status_code=status.HTTP_200_OK,
    summary="Get the persisted daily lifestyle record for a date",
)
def get_daily_lifestyle_endpoint(
    target_date: date = Query(..., alias="date"),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> Optional[DailyLifestyleRecord]:
    """Retrieve the persisted daily_lifestyle record for session and local date."""
    try:
        return get_daily_lifestyle(session_id=x_session_id or "", target_date=target_date)
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@lifestyle_router.get(
    "/history",
    status_code=status.HTTP_200_OK,
    summary="Get saved actual-lifestyle simulation snapshots",
)
def list_simulation_history_endpoint(
    target_date: Optional[date] = Query(default=None, alias="date"),
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> List[Dict[str, object]]:
    """List confirmed simulation_history snapshots (excluding What-If simulations)."""
    try:
        return list_simulation_history(
            session_id=x_session_id or "", target_date=target_date
        )
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.put(
    "/profile",
    response_model=UserEnergyProfile,
    status_code=status.HTTP_200_OK,
    summary="Save user profile for estimated energy expenditure",
)
def upsert_energy_profile_endpoint(
    payload: UserEnergyProfile,
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> UserEnergyProfile:
    """Persist optional adult profile used for energy expenditure & balance."""
    try:
        return upsert_user_energy_profile(session_id=x_session_id or "", profile=payload)
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


@nutrition_router.get(
    "/profile",
    response_model=Optional[UserEnergyProfile],
    status_code=status.HTTP_200_OK,
    summary="Get user profile for estimated energy expenditure",
)
def get_energy_profile_endpoint(
    x_session_id: Optional[str] = Header(default=None, alias="X-Session-Id"),
) -> Optional[UserEnergyProfile]:
    """Retrieve optional adult profile for energy expenditure & balance."""
    try:
        return get_user_energy_profile(session_id=x_session_id or "")
    except FoodLogError as exc:
        raise _handle_food_log_error(exc)


router.include_router(lifestyle_router)
router.include_router(nutrition_router)
