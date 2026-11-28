# MEN/O/LOGAMY - Skin analysis advisor for Men

AI-assisted skin-care advisor: a mobile-first web app that scans a user's skin
via their camera, matches it (plus an onboarding quiz) against a real product
catalog, and surfaces personalized routines and chat-based product advice.

## Screenshots

<img src="1.png" width="220" alt="Screenshot 1"><img src="2.png" width="220" alt="Screenshot 2"><img src="3.png" width="220" alt="Screenshot 3"><img src="4.png" width="220" alt="Screenshot 4"><img src="5.png" width="220" alt="Screenshot 5"><img src="6.png" width="220" alt="Screenshot 6">

## Monorepo layout

There's no root-level package manager or workspace tool — the web app and
each Python service are installed and run independently.

| Path | What it is |
|---|---|
| `apps/web` | Next.js (App Router) + Tailwind frontend. Auth, quiz, skin scan UI, shop, cart, chat, profile. |
| `services/skin-scanning` | Python/FastAPI service. Real face-landmark analysis (MediaPipe + OpenCV) from a captured photo → skin metrics. |
| `services/matching-service` | Python/FastAPI service. Quiz/scan results → routine & product matching (SQL + keyword dictionaries). |
| `services/ai-advisor` | Python/FastAPI service. Gemma (via Kaggle Models) LLM fallback for chat messages the deterministic rules can't resolve. |

## Stack (as currently built)

- **Frontend:** Next.js (App Router, React), Tailwind CSS, `next-intl` (EN/ID), Zustand
- **Backend services:** Python 3 FastAPI (skin-scanning requires Python 3.12 specifically, for MediaPipe)
- **Database:** Self-hosted PostgreSQL (`pgvector/pgvector:pg16` Docker image)
- **Cache:** Redis (session-validity lookups)
- **Auth:** Custom Google OAuth 2.0 flow with server-side session cookies
