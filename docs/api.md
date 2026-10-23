# Planova AI — API Specification

## 1. Overview

The Planova AI backend is built with FastAPI. All v1 routes are mounted under `/api/v1`.

- Interactive Swagger UI: `http://localhost:8000/docs`
- ReDoc documentation: `http://localhost:8000/redoc`
- OpenAPI JSON specification: `http://localhost:8000/openapi.json`

---

## 2. Authentication & AI Provider Security

Planova AI communicates with Hugging Face Inference Providers exclusively from the backend.

- Tokens (`HF_TOKEN`) are configured strictly in `backend/.env` and are never exposed to the frontend client.
- Authorization headers are stripped from error logs and diagnostic messages.
- If `HF_TOKEN` is unset, the service safely fails with HTTP 503 rather than attempting unauthenticated requests.

### Acquiring a Hugging Face Token:
1. Visit https://huggingface.co/settings/tokens.
2. Create a new User Access Token (read permissions or fine-grained with **Inference Providers** enabled).
3. Copy the token into `backend/.env`:
   ```bash
   HF_TOKEN=hf_yourTokenHerePlaceholder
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
Generates a structured, customized celebration or event plan using the configured Hugging Face model (`Qwen/Qwen2.5-7B-Instruct`).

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
- `event_date` (date, required): ISO-8601 `YYYY-MM-DD`.
- `location` (string, optional): Max 200 characters.
- `guest_count` (integer, required): Positive integer (`> 0`, `<= 10000`).
- `budget` (decimal, required): Non-negative monetary amount (`>= 0.00`).
- `currency` (string, optional): 3-letter ISO code (default `"USD"`).
- `theme_preferences` (string, optional): Max 500 characters.
- `additional_requirements` (string, optional): Max 1000 characters.

**Response Body (200 OK):**
```json
{
  "event_summary": "An enchanting autumnal vineyard wedding celebration...",
  "recommended_theme": "Rustic Vineyard & Golden Amber",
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
      "estimated_amount": 5500.00,
      "percentage_of_budget": 30.6,
      "notes": "Estimated at $45/head"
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
  "model_used": "Qwen/Qwen2.5-7B-Instruct",
  "generated_at": "2026-10-20T22:30:00Z"
}
```

---

## 4. Status Codes & Error Handling

| Status Code | Meaning | Cause |
| :--- | :--- | :--- |
| `200 OK` | Success | Valid plan generated and parsed. |
| `422 Unprocessable Entity` | Client Validation Error | Negative budget, invalid guest count, missing required fields. |
| `429 Too Many Requests` | Rate Limited | Upstream Hugging Face Inference Provider rate limit reached. |
| `502 Bad Gateway` | Upstream Output Error | Upstream model returned malformed output or failed response schema validation. |
| `503 Service Unavailable` | Service Not Ready | `HF_TOKEN` is not configured, credentials were rejected, or the model is overloaded. |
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
