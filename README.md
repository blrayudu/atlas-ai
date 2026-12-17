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


## Opportunity intelligence foundation (RE-1)

The deterministic opportunity-intelligence module is provider-neutral and runs without paid APIs or AI calls. It provides:

- conservative B2B / consumer / unknown classification; ambiguous or conflicting evidence remains unknown
- explicit request-intent categories for procurement, quotes, bookings, service requests, and product interest
- evidence-quality labels that distinguish first-party inbound events, user-provided records, and linked public sources that remain unverified
- explainable 0–100 triage scoring with fixed component weights for intent, recency, evidence, identity, and request detail
- conservative duplicate identity keys using normalized email, phone, and source-scoped references

The score is a triage aid, not proof of buying intent. A public URL does not establish source accuracy, reuse rights, or permission to contact. Location, country, and currency are not inferred from names or language. This PR adds a tested domain foundation; it does not activate external discovery sources, change persistence schemas, or send messages.

Run the focused checks with `npm run test:intelligence` and `npm run test:csv`.
\n\n## Discovery intelligence pipeline (RE-2 foundation)\n\nEvery adapter result is now normalized through the deterministic opportunity-intelligence layer before quality gates, deduplication, and persistence. The pipeline adds consistent demand/intent explanations and derived buying-intent, recency, source-confidence, identity-confidence, and service-specificity signals. Import timestamps are not treated as publication timestamps. Synthetic demo fixtures retain their fixture score only for demonstration and are explicitly labeled synthetic; their evidence confidence remains low. Contactability is preserved from the source and is never inferred from the presence of contact details.\n\nRun `npm run test:discovery-normalization` for focused pipeline tests. This milestone does not add public-source scraping, external API calls, paid services, schema migrations, or outbound communication.\n