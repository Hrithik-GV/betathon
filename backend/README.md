# BODYVERSE Backend

## Project Overview

BODYVERSE is an interactive lifestyle education application that visualizes how everyday habits may affect the human body through a 3D human mascot (`human.glb`).

This backend provides:
- Strict Pydantic validation for self-reported lifestyle inputs.
- A deterministic, offline-capable rule-based lifestyle impact engine.
- Standardized organ visualization metadata (`status`, `impact_score`, `color`, `animation`) for the 3D frontend.
- Optional Gemini AI integration using the official Google Gen AI Python SDK (`google-genai`) with automatic deterministic offline fallback.

> **Educational Disclaimer:** BODYVERSE is an educational visualization tool and does not provide medical diagnoses or clinically validated health assessments.

---

## Backend Architecture

The backend follows a clean, modular separation of concerns:
1. **Entry Point (`main.py`)**: Initializes FastAPI (`BODYVERSE API`, v1.0.0), loads `.env`, configures CORS for the React Vite dev server, exposes system health endpoints, and mounts the lifestyle router.
2. **Schemas (`schemas/lifestyle.py`)**: Defines and validates `LifestyleInput`, `OrganImpact`, `EducationalRecommendation`, `AIExplanation`, and `LifestyleAnalysis`.
3. **Rule-Based Engine (`services/health_engine.py`)**: Evaluates self-reported habits against configurable adult-oriented educational thresholds, computes organ impact scores (0–100), maps visualization states (`normal`, `warning`, `critical`), and computes the overall lifestyle score.
4. **AI Service (`services/gemini_service.py`)**: Sends validated inputs and deterministic engine outputs to Gemini for beginner-friendly educational explanations, with strict JSON schema validation and automatic `rule_based_fallback` if Gemini is unconfigured or unavailable.
5. **Routes (`routes/lifestyle.py`)**: Exposes `POST /api/lifestyle/analyze`, orchestrating validation, rule evaluation, and AI/fallback explanation generation.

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

## Technology Stack

- **Python** (3.10+ recommended)
- **FastAPI** — Web framework and automatic OpenAPI/Swagger documentation
- **Uvicorn** — ASGI server
- **Pydantic** — Request/response validation and serialization
- **Google Gen AI SDK (`google-genai`)** — Official Gemini API client
- **python-dotenv** — Environment variable loading from `.env`

---

## Installation & Setup (Windows)

### 1. Navigate to the backend directory

```powershell
cd backend
```

### 2. Create and activate a virtual environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

### 4. Configure environment variables

Edit `backend/.env`:

```env
GEMINI_API_KEY=
GEMINI_MODEL=
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

- `GEMINI_API_KEY`: Optional. Leave blank to run in deterministic offline fallback mode (`ai_source: "rule_based_fallback"`).
- `GEMINI_MODEL`: Optional. Defaults to `gemini-2.5-flash` when `GEMINI_API_KEY` is set.
- `FRONTEND_ORIGINS`: Comma-separated list of allowed CORS origins (defaults to Vite dev server origins).

### 5. Gemini API Setup (Optional)

1. Create an API key in Google AI Studio.
2. Paste it into `backend/.env` as `GEMINI_API_KEY=your_key_here`.
3. Optionally set `GEMINI_MODEL=gemini-2.5-flash`.
4. Never commit `.env` or share API keys in source control.

---

## Running the Server

From inside the `backend/` directory:

```bash
python -m uvicorn main:app --reload --port 8000
```

- **Base URL:** `http://localhost:8000`
- **Swagger UI:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

---

## API Endpoints

### `GET /`

Returns API status and version.

```json
{
  "message": "BODYVERSE API is running",
  "version": "1.0.0"
}
```

### `GET /api/health`

Returns service health status.

```json
{
  "status": "healthy",
  "service": "bodyverse-backend"
}
```

### `POST /api/lifestyle/analyze`

Evaluates self-reported lifestyle habits and returns organ visualization metadata and educational explanations.

#### Request Body

| Field | Type | Allowed Values / Range |
|---|---|---|
| `sleep_hours` | float | `0` – `24` |
| `water_intake_liters` | float | `0` – `10` |
| `exercise_minutes` | int | `0` – `1440` |
| `junk_food_frequency` | string | `"low"`, `"moderate"`, `"high"` |
| `stress_level` | string | `"low"`, `"moderate"`, `"high"` |
| `screen_time_hours` | float | `0` – `24` |
| `smoking` | boolean | `true` or `false` |
| `alcohol_consumption` | string | `"none"`, `"occasional"`, `"frequent"` |

#### Example Request

```json
{
  "sleep_hours": 5,
  "water_intake_liters": 1.2,
  "exercise_minutes": 15,
  "junk_food_frequency": "high",
  "stress_level": "high",
  "screen_time_hours": 9,
  "smoking": false,
  "alcohol_consumption": "none"
}
```

#### Example Response (`200 OK`)

```json
{
  "success": true,
  "overall_score": 46,
  "organs": {
    "brain": {
      "status": "critical",
      "impact_score": 100,
      "color": "#EF4444",
      "animation": "intense_pulse",
      "reasons": [
        "Insufficient sleep",
        "Low water intake",
        "High stress",
        "Excessive screen time"
      ],
      "explanation": "Multiple or high-intensity habits (insufficient sleep, low water intake, high stress, excessive screen time) triggered this visualization state. Balanced rest, hydration, and moderate screen habits support focus and daily mental clarity."
    },
    "heart": {
      "status": "critical",
      "impact_score": 100,
      "color": "#EF4444",
      "animation": "intense_pulse",
      "reasons": [
        "Insufficient sleep",
        "Low physical activity",
        "Frequent junk food",
        "High stress"
      ],
      "explanation": "Multiple or high-intensity habits (insufficient sleep, low physical activity, frequent junk food, high stress) triggered this visualization state. Regular movement, restful sleep, and balanced nutrition support everyday cardiovascular wellness."
    },
    "lungs": {
      "status": "normal",
      "impact_score": 0,
      "color": "#22C55E",
      "animation": "idle",
      "reasons": [],
      "explanation": "No lungs-related lifestyle rules were triggered. Smoke-free air and regular physical activity support comfortable breathing."
    },
    "liver": {
      "status": "warning",
      "impact_score": 30,
      "color": "#F59E0B",
      "animation": "pulse",
      "reasons": [
        "Frequent junk food"
      ],
      "explanation": "Triggered habits (frequent junk food) may influence how you feel day to day. Balanced meals and limiting alcohol help the body process nutrients smoothly."
    },
    "kidneys": {
      "status": "warning",
      "impact_score": 35,
      "color": "#F59E0B",
      "animation": "pulse",
      "reasons": [
        "Low water intake"
      ],
      "explanation": "Triggered habits (low water intake) may influence how you feel day to day. Consistent water intake throughout the day supports normal fluid balance."
    },
    "stomach": {
      "status": "critical",
      "impact_score": 60,
      "color": "#EF4444",
      "animation": "intense_pulse",
      "reasons": [
        "Frequent junk food",
        "High stress"
      ],
      "explanation": "Multiple or high-intensity habits (frequent junk food, high stress) triggered this visualization state. Whole foods, manageable stress, and mindful habits support comfortable digestion."
    }
  },
  "summary": "Several everyday habits triggered lifestyle visualization alerts, highlighting opportunities to build healthier routines.",
  "recommendations": [
    "Aim for 7 to 9 hours of consistent sleep each night.",
    "Keep a water bottle nearby and drink water regularly throughout the day.",
    "Include at least 30 minutes of moderate physical activity most days.",
    "Swap processed snacks for whole foods, fruits, and vegetables.",
    "Practice daily stress-relief habits such as deep breathing or short walks."
  ],
  "motivational_message": "Every positive change counts—start with one manageable habit today and build from there.",
  "ai_source": "rule_based_fallback",
  "disclaimer": "BODYVERSE is an educational visualization tool and does not provide medical diagnoses or clinically validated health assessments."
}
```

#### Status Codes

- `200 OK`: Analysis succeeded (using Gemini or `rule_based_fallback`).
- `422 Unprocessable Entity`: Invalid field values, unsupported categories, missing required fields, or unexpected extra fields.
- `500 Internal Server Error`: Unexpected server error.

---

## Frontend Integration Example

```javascript
async function analyzeLifestyle(lifestylePayload) {
  const response = await fetch("http://localhost:8000/api/lifestyle/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(lifestylePayload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}
```

### 3D Model (`human.glb`) Mapping Note

The backend always returns all six standardized organ identifiers:
`brain`, `heart`, `lungs`, `liver`, `kidneys`, `stomach`.

These identifiers are **not** guaranteed to match the raw mesh node names inside `human.glb`. The frontend developer should maintain a mapping table from these six standardized keys to the corresponding mesh names in `human.glb` and apply each organ's `color` and `animation`.

---

## Rule-Based Scoring Methodology

- Each triggered lifestyle rule adds an educational impact contribution to its associated organ(s), clamped between `0` and `100`.
- **Overall Lifestyle Score (`0`–`100`, higher is more favorable):**
  `overall_score = clamp(100 - round(mean(organ_impact_scores)), 0, 100)`
- Identical inputs always produce identical rule-based scores, states, and visualization metadata.

---

## Organ Visualization Mapping

| Impact Score | State | Color | Animation Identifier |
|---|---|---|---|
| `0` – `29` | `normal` | `#22C55E` | `idle` |
| `30` – `59` | `warning` | `#F59E0B` | `pulse` |
| `60` – `100` | `critical` | `#EF4444` | `intense_pulse` |

---

## Gemini Fallback Behavior

If `GEMINI_API_KEY` is missing, rate-limited, times out (12s limit), or returns invalid JSON, the backend automatically switches to `build_fallback_explanation()` and sets `"ai_source": "rule_based_fallback"`. The response structure remains identical so frontend integration never breaks.

---

## Educational Limitations

- Thresholds and weights in `services/health_engine.py` are illustrative educational values for adults.
- Visualization states (`normal`, `warning`, `critical`) indicate rule-trigger intensity, not medical severity or clinical risk.
- The application does not diagnose diseases, prescribe treatments, or replace professional healthcare advice.

---

## Troubleshooting

- **`ModuleNotFoundError: No module named 'routes'`**: Ensure you start Uvicorn from inside the `backend/` directory (`cd backend`, then `python -m uvicorn main:app --reload --port 8000`).
- **CORS error in browser**: Verify `FRONTEND_ORIGINS` in `backend/.env` includes your frontend URL (e.g., `http://localhost:5173`).
- **Always seeing `ai_source: "rule_based_fallback"`**: Check that `GEMINI_API_KEY` is set in `backend/.env` and restart the server.
