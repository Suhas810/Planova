# Planova AI — API Specification

## 1. Overview

The Planova AI backend is built with FastAPI. All v1 routes are mounted under `/api/v1`.

- Interactive Swagger UI: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`
- OpenAPI JSON specification: `http://localhost:8000/openapi.json`

---

## 2. Authentication & AI Provider Security

Planova AI communicates with OpenRouter exclusively from the backend.

- Credentials (`OPENROUTER_API_KEY`) are configured strictly in the backend environment and are never exposed to the frontend client.
- Authorization headers are stripped from error logs and diagnostic messages.
- If `OPENROUTER_API_KEY` is unset, the service safely fails with HTTP 503 rather than attempting unauthenticated requests.

### Acquiring an OpenRouter API key:
1. Visit https://openrouter.ai/settings/keys.
2. Create an API key.
3. Configure it in `backend/.env`:
   ```bash
   OPENROUTER_API_KEY=your_openrouter_api_key
   ```

---

## 3. Endpoints

### 3.1 Health Check

#### `GET /health` or `GET /api/v1/health`
Checks API server status and external connectivity states.

**Response (200 OK):**
```json
{
  "status": "healthy",
  "product": "Planova AI",
  "version": "0.1.0",
  "environment": "development",
  "database": "not_configured"
}
```

---

### 3.2 AI Event Planning

#### `POST /api/v1/ai/plan` (also available as `POST /api/v1/planner/plan`)
Generates a structured, customized celebration or event plan using the configured OpenRouter model (`google/gemma-4-31b-it:free` by default).
If live inference fails, the endpoint returns an error; the explicit `/api/v1/ai/plan/sample` endpoint remains available for offline planning.

**Request Body (`application/json`):**
```json
{
  "event_name": "Elena & Marcus Autumn Wedding",
  "event_type": "wedding",
  "event_date": "2026-11-14",
  "location": "Napa Valley, CA",
  "guest_count": 120,
  "budget": 18000.00,
  "currency": "USD",
  "theme_preferences": "Rustic elegance with golden accents and candlelit winery pavilion",
  "additional_requirements": "Outdoor ceremony, gluten-free dessert options, acoustic ceremony music"
}
```

**Field Rules:**
- `event_name` (string, required): 3 to 150 characters, non-blank.
- `event_type` (string, required): One of `wedding`, `birthday`, `anniversary`, `corporate`, `dinner_party`, `baby_shower`, `gala`, `other`.
- `event_date` (date, optional): ISO-8601 `YYYY-MM-DD` when provided; otherwise `null`.
- `location` (string, optional): Max 200 characters.
- `guest_count` (integer, required): Positive integer (`> 0`, `<= 10000`).
- `budget` (decimal, required): Non-negative monetary amount (`>= 0.00`).
- `currency` (string, optional): 3-letter ISO code (default `"USD"`).
- `theme_preferences` (string, optional): Max 500 characters. Aesthetic styling, mood, colors, or concept notes.
- `style_preferences`, `color_palette`, `atmosphere_preferences`, `venue_preferences`, `catering_preferences` (strings, optional): Additional event-specific preferences.
- `special_requirements` (string, optional): Max 1000 characters. Dietary accommodations, technical AV constraints, or accessibility requirements.
- `additional_requirements` (string, optional): Max 1000 characters (legacy alias for special_requirements).
- `prompt` (string, optional): Max 2000 characters. Free-form narrative prompt, vision description, or detailed creative instructions.

Task priorities in generated plans are limited to `low`, `medium`, `high`, or `urgent`. A supplied deadline hint must be non-blank.

**Response Body (200 OK):**
```json
{
  "event_summary": "An enchanting autumnal vineyard wedding celebration...",
  "recommended_theme": "Rustic Vineyard & Golden Amber",
  "event_name": "Elena & Marcus Autumn Wedding",
  "event_type": "wedding",
  "guest_count":  120,
  "event_date": "2026-11-14",
  "location": "Napa Valley, CA",
  "total_estimated_budget": 18000.00,
  "currency": "USD",
  "budget_breakdown": [
    {
      "category": "Venue",
      "item_name": "Pavilion & Vineyard Lawn Rental",
      "estimated_amount": 6500.00,
      "percentage_of_budget": 36.1,
      "notes": "Covers 8 hours of access"
    },
    {
      "category": "Catering",
      "item_name": "3-Course Plated Dinner & Local Wine",
      "estimated_amount": 11500.00,
      "percentage_of_budget": 63.9,
      "notes": "Dinner service, beverages, and staffing"
    }
  ],
  "preparation_timeline": [
    {
      "phase_name": "6-9 Months Out",
      "timeframe": "March - May 2026",
      "milestones": [
        "Confirm venue deposit",
        "Hire lead photographer"
      ]
    }
  ],
  "task_checklist": [
    {
      "title": "Select tasting menu with caterer",
      "priority": "high",
      "category": "Catering",
      "deadline_hint": "4 months prior"
    }
  ],
  "venue_suggestions": [
    {
      "name": "Willow Creek Vineyards",
      "venue_type": "Winery",
      "suitability_notes": "Scenic outdoor pavilion suited for 120 guests",
      "estimated_cost_tier": "$$$"
    }
  ],
  "vendor_recommendations": [
    {
      "category": "Photography",
      "service_description": "Full-day documentary style coverage",
      "estimated_cost": 2500.00,
      "selection_tips": "Review golden hour natural lighting work"
    }
  ],
  "food_and_decoration_ideas": [
    "Artisan cheese grazing table with seasonal figs",
    "Eucalyptus garlands with warm amber taper candles"
  ],
  "guest_experience_ideas": [
    "Welcome sparkling cider on arrival",
    "Acoustic guitar duo for twilight ceremony"
  ],
  "assumptions": [
    "Estimates reflect Saturday peak season rates",
    "Staffing fees included in catering allocation"
  ],
  "disclaimer": "AI-generated recommendations and cost estimates are indicative guidelines, not binding vendor quotes or reservations.",
  "model_used": "google/gemma-4-31b-it:free",
  "is_sample": false,
  "generation_status": "live",
  "notice": null,
  "generated_at": "2026-10-20T22:30:00Z"
}
```

---

## 4. Status Codes & Error Handling

| Status Code | Meaning | Cause |
| :--- | :--- | :--- |
| `200 OK` | Success | Valid plan generated and parsed. |
| `422 Unprocessable Entity` | Client Validation Error | Negative budget, invalid guest count, missing required fields. |
| `429 Too Many Requests` | Rate Limited | OpenRouter rate limit or free-model quota reached. |
| `502 Bad Gateway` | Upstream Output Error | Upstream model returned malformed output or failed response schema validation. |
| `503 Service Unavailable` | Service Not Ready | `OPENROUTER_API_KEY` is missing or rejected, or the configured free model is unavailable. |
| `504 Gateway Timeout` | Timeout | Upstream inference request exceeded timeout duration (default: 45.0s). |

---

## 5. Testing with Windows PowerShell

```powershell
$body = @{
    event_name = "Tech Startup Launch Party"
    event_type = "corporate"
    event_date = "2026-12-05"
    location = "San Francisco, CA"
    guest_count = 150
    budget = 10000.00
    currency = "USD"
    theme_preferences = "Cyberpunk minimalism with ambient neon and electronic soundtrack"
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
    -Uri "http://localhost:8000/api/v1/ai/plan" `
    -Headers @{ "Content-Type" = "application/json" } `
    -Body $body
```
