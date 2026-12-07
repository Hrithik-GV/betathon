# BODYVERSE Backend

## Project Overview

BODYVERSE is an interactive educational application that visualizes how everyday lifestyle and nutritional habits may influence the human body through a 3D anatomical model (`human.glb` / `human-body.glb`).

The backend provides:
- **AI Food Scanner** (`POST /api/nutrition/scan/meal`) — Gemini multimodal meal photo estimation requiring user review.
- **Packaged Food Scanner** (`POST /api/nutrition/scan/package`) — Gemini multimodal nutrition label transcription with deterministic kJ-to-kcal and salt-to-sodium conversions.
- **Deterministic Portion Calculator** (`POST /api/nutrition/calculate`) — Exact `Decimal`-based scaling for `per_100g`, `per_100ml`, `per_serving`, and `per_portion`.
- **Session-Scoped Daily Food Log** (`/api/nutrition/entries`, `/api/nutrition/daily`) — Thread-safe, bounded in-memory log with idempotency and revision conflict checks.
- **Physiological Simulation Engine** (`POST /api/lifestyle/analyze`) — Deterministic rule-based organ visualization states (`normal`, `warning`, `critical`) integrated with confirmed daily nutrition and backwards-compatible with legacy requests.

> **Educational Disclaimer:** BODYVERSE is an educational visualization tool and does not provide medical diagnoses or clinically validated health assessments. No voice assistant is implemented, and no machine learning models are trained.

---

## Exact Folder Structure

```text
backend/
├── main.py
├── routes/
│   └── lifestyle.py
├── services/
│   ├── health_engine.py
│   └── gemini_service.py
├── schemas/
│   └── lifestyle.py
├── .env
├── .gitignore
├── requirements.txt
└── README.md
```

---

## Installation & Setup (Windows)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Dependencies
- `fastapi`, `uvicorn`, `pydantic`, `python-dotenv`, `google-genai`
- `python-multipart` — Multipart image uploads
- `pillow` — Magic-byte/format validation, dimension/decompression-bomb checks, EXIF orientation & metadata stripping
- `httpx` — FastAPI `TestClient` endpoint testing

### Environment Variables (`backend/.env`)

```env
GEMINI_API_KEY=
GEMINI_MODEL=
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MAX_IMAGE_SIZE_MB=10
GEMINI_TIMEOUT_SECONDS=30
```

- `GEMINI_API_KEY`: Required for AI scanners; optional for `/api/lifestyle/analyze` (falls back to `rule_based_fallback`).
- `GEMINI_MODEL`: Defaults to `gemini-2.5-flash` when unset.
- `MAX_IMAGE_SIZE_MB`: Maximum upload size in MB (default `10`).
- `GEMINI_TIMEOUT_SECONDS`: Gemini API request timeout in seconds (default `30`).

---

## Running the Backend

From inside `backend/` (**single worker only** for in-memory MVP session storage):

```bash
python -m uvicorn main:app --reload --port 8000
```

- **Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

---

## API Endpoints

| Method | Path | Purpose | Headers |
|---|---|---|---|
| `GET` | `/` | API status & version | — |
| `GET` | `/api/health` | Health check | — |
| `POST` | `/api/lifestyle/analyze` | Physiological simulation | Optional `X-Session-Id` |
| `POST` | `/api/nutrition/session` | Create opaque MVP session | — |
| `POST` | `/api/nutrition/scan/meal` | AI Food Scanner (draft) | `X-Session-Id` |
| `POST` | `/api/nutrition/scan/package` | Packaged Label Scanner (draft) | `X-Session-Id` |
| `POST` | `/api/nutrition/calculate` | Portion calculation preview | — |
| `POST` | `/api/nutrition/entries` | Confirm & save food entry | `X-Session-Id`, optional `Idempotency-Key` |
| `GET` | `/api/nutrition/entries` | List entries (`?date=&meal_category=`) | `X-Session-Id` |
| `GET` | `/api/nutrition/entries/{entry_id}` | Get single entry | `X-Session-Id` |
| `PATCH` | `/api/nutrition/entries/{entry_id}` | Update & recalculate entry | `X-Session-Id` |
| `DELETE` | `/api/nutrition/entries/{entry_id}` | Delete entry | `X-Session-Id` |
| `GET` | `/api/nutrition/daily` | Daily & meal totals (`?date=YYYY-MM-DD`) | `X-Session-Id` |
| `PUT` | `/api/nutrition/daily/complete` | Toggle `day_complete` (`?date=&complete=`) | `X-Session-Id` |

---

## Nutritional Schemas, Units & Provenance

### Canonical Nutrient Fields
`calories_kcal` (kcal), `protein_g` (g), `carbohydrates_g` (g), `fat_g` (g), `saturated_fat_g` (g), `trans_fat_g` (g), `fibre_g` (g), `total_sugar_g` (g), `added_sugar_g` (g), `sodium_mg` (mg).

- Unknown values remain `null` (never converted to `0`).
- `0` means explicitly established as zero.

### Data Provenance (`NutrientSource`)
- `ai_estimated`: Estimated from a meal photo (user confirmation does not change this to `measured`).
- `label_extracted`: Transcribed from a packaged nutrition label.
- `user_entered` / `user_corrected`: Manually entered or edited by the user.
- `measured`: Explicitly identified by the user as measured.
- `calculated`: Derived deterministically (e.g., salt-to-sodium equivalent).

---

## Deterministic Portion Calculations

All arithmetic uses Python `Decimal` internally and rounds with `ROUND_HALF_UP` to 2 decimal places at the API boundary:
- **Per 100 g:** `nutrient_per_100g * consumed_grams / 100`
- **Per 100 ml:** `nutrient_per_100ml * consumed_ml / 100`
- **Per serving:** `nutrient_per_serving * servings_consumed` (or `consumed_grams / serving_weight_grams` when `serving_size` is provided)
- **Per portion:** `original_nutrient * corrected_quantity / original_quantity` (when `composition_unchanged` is `true`)
- **Label normalizations:** `kcal = kJ / 4.184`; `sodium_mg = salt_g * 400` (flagged with `sodium_calculated_from_salt: true`).

---

## Frontend Integration Examples

### Create Session & Scan Meal
```javascript
const sessionRes = await fetch("http://localhost:8000/api/nutrition/session", { method: "POST" });
const { session_id } = await sessionRes.json();

const formData = new FormData();
formData.append("image", fileInput.files[0]);

const scanRes = await fetch("http://localhost:8000/api/nutrition/scan/meal", {
  method: "POST",
  headers: { "X-Session-Id": session_id },
  body: formData,
});
const draft = await scanRes.json();
```

### Confirm Food Entry (with Idempotency)
```javascript
const entryRes = await fetch("http://localhost:8000/api/nutrition/entries", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Session-Id": session_id,
    "Idempotency-Key": crypto.randomUUID(),
  },
  body: JSON.stringify({
    scan_id: draft.scan_id,
    source_item_id: draft.items[0].item_id,
    food_name: draft.items[0].name,
    meal_category: "lunch",
    consumption_date: "2026-12-07",
    consumed_quantity: draft.items[0].quantity,
    nutrition_basis: "per_portion",
    reference_quantity: draft.items[0].quantity,
    reference_nutrients: draft.items[0].nutrients,
    source: "ai_estimated",
    acknowledge_missing_nutrients: true,
  }),
});
```

### Run Physiological Simulation with Confirmed Nutrition
```javascript
const simRes = await fetch("http://localhost:8000/api/lifestyle/analyze", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Session-Id": session_id,
  },
  body: JSON.stringify({
    sleep_hours: 7.5,
    water_intake_liters: 2.2,
    exercise_minutes: 35,
    stress_level: "low",
    screen_time_hours: 4,
    smoking: false,
    alcohol_consumption: "none",
    nutrition_date: "2026-12-07",
  }),
});
```

### Error Format (Scanners & Validation)
```json
{
  "success": false,
  "error": {
    "code": "SCANNER_UNAVAILABLE",
    "message": "The scanner is temporarily unavailable.",
    "retryable": true,
    "manual_entry_available": true
  }
}
```

---

## Physiological Simulation & Legacy Compatibility

- Confirmed food log entries for `X-Session-Id` + `nutrition_date` replace legacy `junk_food_frequency` / `diet_quality` rules (never double-counted).
- Legacy requests without `X-Session-Id` continue to work identically for backwards compatibility.
- Organ states (`normal`, `warning`, `critical`) represent educational visualization intensity, not medical severity.

---

## Image Privacy & Known Limitations

- Uploaded images (JPEG/PNG/WEBP, max 10 MB, max 8000×8000 / 25 MP) are validated in memory, stripped of EXIF metadata, and transmitted to Gemini for analysis (governed by Google Gemini API terms). Images are never saved to disk or logged.
- Meal photograph nutrition is estimated; printed label extraction may contain OCR errors; users must review and confirm all scanner results.
- In-memory food logs and sessions are temporary MVP storage: data is lost when the server restarts, and Uvicorn must run with a single worker.
- No voice assistant or ML model training is implemented.
