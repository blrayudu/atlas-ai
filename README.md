# Atlas AI

AI-powered lead conversion and customer automation platform.

## Project status

**Phase:** M0 Foundation
**Prototype policy:** Zero paid AI/API dependency.
**Production policy:** Multi-tenant, server-side secrets, database isolation, and explicit usage limits.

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

## Current milestone

M0 only. Do not skip ahead until the foundation is reviewed.
