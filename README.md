# Atlas AI

Universal Business Opportunity Intelligence for freelancers and businesses.

## Project status

**Phase:** Discovery-first working prototype.
**Current objective:** make the end-to-end discovery → opportunity review workflow work before adding production features.
**Deployment:** Vercel deployments are paused; changes are built and validated through GitHub pull requests.
**Prototype policy:** all active discovery paths must work without paid AI/API keys or paid API calls. Paid third-party API integrations are disabled. Official UK and EU public-procurement discovery adapters are supported without credentials.
**Demo data:** fixtures are synthetic test records, not real people, enquiries, or verified buying intent.

## Product vision

Atlas discovers commercial opportunities, understands buyer requirements, matches them with capable freelancers and businesses, and helps customers convert qualified opportunities into revenue. It is an intelligence and deal-conversion layer, not a proposal-bidding marketplace.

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

## Discovery intelligence pipeline (RE-2 foundation)

Every adapter result is now normalized through the deterministic opportunity-intelligence layer before quality gates, deduplication, and persistence. The pipeline adds consistent demand/intent explanations and derived buying-intent, recency, source-confidence, identity-confidence, and service-specificity signals. Import timestamps are not treated as publication timestamps. Synthetic demo fixtures retain their fixture score only for demonstration and are explicitly labeled synthetic; their evidence confidence remains low. Contactability is preserved from the source and is never inferred from the presence of contact details.

Run `npm run test:discovery-normalization` for focused pipeline tests. This milestone does not add public-source scraping, external API calls, paid services, schema migrations, or outbound communication.


## First live public discovery source: UK Find a Tender

Atlas can explicitly connect to the UK government's Find a Tender OCDS release-package API as a free, read-only public procurement source. It retrieves a bounded recent update window (1–30 days), requests at most 100 notices per page and at most three pages per run, follows pagination only on the exact official API host/path, and does not follow redirects. Rate-limit responses are surfaced for manual retry; the adapter does not hammer the source.

The adapter converts tender notices into business/procurement opportunities with buyer, tender title, publication date, deadline/value/classification when published, and a link to the original notice. Buyer identity is allowed without an email or phone because public tender notices do not necessarily publish a contact person. Contactability remains UNKNOWN. Publication time feeds recency scoring; capture time is stored separately. Keyword and CPV-prefix filters are optional.

The source is a UK-only B2B procurement pilot, not a global consumer-demand source. It does not scrape websites, infer consumer intent, send messages, or contact buyers. Public notice content must be reviewed at the source before any downstream reuse. Attribute Find a Tender / Cabinet Office and the Open Government Licence v3.0; personal data in notices requires separate handling. No paid APIs, keys, new dependencies, schema migrations, or deployment are introduced.

Run `npm run test:uk-procurement` for parser, query, filtering, and pagination-safety tests.


## EU TED public procurement discovery

Atlas can explicitly connect to the Publications Office of the European Union's TED Search API v3 for published competition notices. The Search API supports anonymous read-only access and does not require an API key. The adapter searches a bounded 1–30 day publication window (default 7 days), requests 100 notices per page, and caps each run at three pages. It uses TED's expert query syntax, requests documented fields, accepts only the official HTTPS API endpoint, does not follow redirects, rejects timed-out/oversized/malformed responses, and surfaces rate limits for manual retry.

The adapter maps the multilingual notice title and buyer, publication number/version/date, buyer country code, CPV classifications, submission deadline, and estimated value/currency when present. It links to the original TED notice where the API provides a safe TED URL, otherwise to an official TED search result. Buyer country codes are retained as source evidence; Atlas does not infer a country name. Contactability remains UNKNOWN. Only active competition notices are requested; this does not represent all EU business demand. Notice-specific third-party content and reuse conditions must be reviewed before downstream use. No paid APIs, keys, new dependencies, database migrations, scraping, outbound communication, or deployment are introduced.

Run `npm run test:ted-procurement` for request, parser, filter, timeout, rate-limit, redirect, and pagination-safety tests.

## Source coverage and rollout status

Atlas keeps source eligibility separate from a live integration. The source catalog distinguishes workspace-provided CSV records, the active UK Find a Tender adapter, the active anonymous EU TED Search API adapter, and external consumer-demand sources (not yet connected). The product goal is global B2B and consumer opportunity discovery, but current external discovery is UK and EU B2B public procurement only. Consumer records can currently enter only through workspace-provided data. Each future source requires an individual access, terms, reuse, jurisdiction, and contact-permission review before activation. A public endpoint is not a blanket permission to reuse personal data or contact people.

Run `npm run test:source-catalog` to validate coverage labels and prevent unsupported global/consumer claims.


## Buyer contact intelligence (RE-3 foundation)

The Opportunity Inbox now shows contact routes already present in an opportunity record: source-published email/phone details, a buyer website URL when the notice provides one, and the original source notice or record link. The UK Find a Tender adapter reads the buyer party's OCDS `contactPoint` fields; the EU TED adapter requests documented buyer email, buyer contact-point, buyer website, and buyer touchpoint fields. Each route displays its provenance and keeps contact permission UNKNOWN. When a notice does not include direct details, Atlas directs the owner to review the original notice and follow its published procurement-portal/contact instructions. It does not guess email addresses, scrape buyer websites, enrich from paid services, verify consent, or send messages. Opening an email or phone app is a user-initiated handoff only; Atlas does not send anything.

This is a transparent first contact-intelligence layer, not an automated contact finder. UK Find a Tender and EU TED records currently provide buyer identity and notice links, not guaranteed direct email/phone details. No paid APIs, new dependencies, database migrations, or deployment are introduced.

Run `npm run test:buyer-contact-intelligence` for provenance, safe-link, direct-channel, and unknown-permission checks.

## Freelancer remote-job discovery (PR2 slice 1)

Two permitted, zero-cost public job sources are connected for freelancer-relevant remote roles:

- **Remotive** (`REMOTIVE`): public API, no key. Listings are delayed 24 hours by Remotive; Atlas caches responses for 6 hours to respect Remotive's guidance of at most ~4 requests/day. Every opportunity names Remotive as the source and links back to the original Remotive listing. Jobs must not be resubmitted to third-party job sites.
- **Remote OK** (`REMOTE_OK`): public API, no key. Atlas caches responses for 1 hour. Every opportunity names Remote OK as the source and links back to the original Remote OK listing (followed link, per Remote OK's terms); the Remote OK logo is not used.

Both adapters accept optional `keywords` in the source config to filter roles (for example `video editor`, `motion`, `designer`), preserve the source URL as evidence, dedupe by source reference, and leave contactability `UNKNOWN` — applying happens on the source site. Scores come from the existing deterministic opportunity-intelligence normalization.

**Arbeitnow was evaluated and deferred**: its documentation states commercial use requires contacting Arbeitnow to agree a fee, so it is catalogued as not connected rather than fetched.
