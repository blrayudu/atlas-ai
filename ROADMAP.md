# Atlas AI Roadmap

## Completed foundation

M0–M10.5 established the current production foundation: marketing UI, receptionist demo, lead engine, dashboard, conversations, business settings, Supabase backend/auth/RLS, real AI adapter, calendar/email/WhatsApp/widget integrations, multi-tenancy, usage plans, rate limiting, Stripe billing, audit logging, health checks, security hardening, and deployment readiness.

## Revenue Engine Phase

The next phase is intentionally a new product track rather than an arbitrary numbered milestone. Each item must be completed and validated before the next begins.

### RE-0 — Revenue Engine Architecture Lock
- product repositioning
- opportunity vs lead domain boundary
- discovery/source adapter model
- intent and scoring model
- automation policy model
- attribution model
- privacy/contactability boundaries
- future database targets

### RE-1 — Opportunity Domain
- opportunity entity and lifecycle
- source metadata
- evidence/signals
- explainable scoring
- deduplication boundary
- opportunity-to-lead conversion rules
- tenant isolation

### RE-2 — Discovery Engine Foundation
- source adapter interface
- discovery run model
- source health/status
- bounded ingestion pipeline
- normalized opportunity creation
- deterministic/mock discovery source for development

No unrestricted web scraping is introduced in this milestone.

### RE-3 — Opportunity Inbox
- `/opportunities`
- opportunity feed
- filters/search
- score and intent explanation
- source visibility
- approve/reject/convert actions

### RE-4 — Intent & Qualification Engine
- configurable ideal-customer profile
- intent signals
- fit scoring
- qualification policies
- opportunity-to-lead conversion
- explainability

### RE-5 — Autonomous Follow-up Engine
- automation policies
- triggers and eligibility rules
- follow-up sequences
- channel-aware actions
- pause/stop controls
- audit events
- usage and rate-limit enforcement

### RE-6 — Revenue Attribution
- customer/outcome model
- appointment/customer linkage
- source attribution
- campaign/action attribution
- revenue recording
- ROI analytics foundation

### RE-7 — Discovery Source Adapters
- approved/official API integrations
- licensed/partner sources where commercially viable
- customer data imports
- permitted public-web sources
- source-specific compliance/usage constraints

### RE-8 — Growth Automation
- business goals
- target customer profiles
- campaign configuration
- controlled acquisition workflows
- conversion optimization
- human approval controls where appropriate

### RE-9 — Revenue Dashboard
- opportunities discovered
- qualified opportunities
- appointments
- customers
- conversion rates
- revenue influenced/attributed
- source performance
- ROI

### RE-10 — Scale & Intelligence
- distributed discovery jobs
- durable queues/retries
- distributed rate limiting
- external monitoring/tracing
- source quality optimization
- experimentation and optimization
- disaster recovery/operational maturity

### RE-100 — Launch Readiness
- repository launch-readiness gate
- production environment and deployment checklist
- authenticated tenant and lifecycle verification checklist
- billing/provider configuration verification checklist
- health, audit, usage, and rollback verification
- explicit human approval before production launch

## Product principle

Atlas should optimize for **qualified opportunities, customers, and revenue**, not raw lead volume.

## Rule
Complete and validate each milestone before starting the next. Do not combine unrelated milestones into one coding task. Existing production functionality must remain stable while the Revenue Engine is added incrementally.
