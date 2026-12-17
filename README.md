# Atlas AI

AI-powered lead conversion and customer automation platform.

## Project status

**Phase:** Discovery-first working prototype.
**Current objective:** make the end-to-end discovery → opportunity review workflow work before adding production features.
**Deployment:** Vercel deployments are paused; changes are built and validated through GitHub pull requests.
**Prototype policy:** all active discovery paths must work without paid AI/API keys or paid API calls. External API sources are disabled in the zero-cost prototype.
**Demo data:** fixtures are synthetic test records, not real people, enquiries, or verified buying intent.

## Product vision

Atlas helps small businesses turn enquiries into qualified leads, booked appointments, and customers through an AI receptionist and automated follow-up system.

## Source of truth

GitHub is the canonical source of truth. Product requirements, architecture, database design, roadmap, and agent rules live in this repository.

## Development rules

1. Read `AGENTS.md` before changing code.
2. Read the relevant specification before implementing a feature.
3. Do not redesign architecture without an explicit architecture decision.
4. Keep `main` stable.
5. Build in small, reviewable milestones.
6. Never commit secrets, API keys, tokens, or `.env` files containing secrets.
7. Prototype flows should work without paid external APIs.
8. Every future external integration must be replaceable behind a clean interface.

## Milestones

- M0: Foundation
- M1: Landing page
- M2: AI receptionist demo
- M3: Lead engine
- M4: Dashboard and analytics
- M5: Conversations
- M6: Business settings and knowledge base
- M7: Supabase database/auth/RLS
- M8: Real LLM integration
- M9: WhatsApp/email/calendar integrations
- M10: Billing and production hardening

## Current prototype milestone

1. Import a user-owned CSV (up to 250 rows / 1 MB) or add the synthetic demo source.
2. Normalize and score rows with deterministic, explainable rules; no LLM or paid API is called.
3. Persist deduplicated opportunities in the current workspace.
4. Review source, evidence, signals, score, and unknown contact permission in the Opportunity Inbox.
5. Keep external API discovery, scraping, and autonomous outreach disabled in the zero-cost prototype.

No production database migration or Vercel deployment is required for this prototype milestone.

## Zero-cost CSV import

CSV imports accept `name` and at least one of `email` or `phone`. Optional columns are `location`, `serviceIntent`, and `summary` (headers are case-insensitive; spaces, underscores, and hyphens are ignored). Imports are limited to 250 valid rows and 1 MB. CSV content is stored in the source configuration for this prototype, scoped to the authenticated business. Scores are deterministic heuristics, not verified buying intent. Contact permission remains unknown unless separately verified. No outbound messages are sent.
