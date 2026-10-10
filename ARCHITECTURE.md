# Atlas AI Architecture

## Product architecture

Atlas is an AI revenue engine composed of independent capabilities:

1. Discovery — find potential opportunities through source adapters.
2. Intent — normalize, deduplicate, classify, and score opportunities.
3. Qualification — determine fit, intent, contactability, and lead readiness.
4. Engagement — conversational AI across approved channels.
5. Follow-up — policy-controlled automated sequences.
6. Conversion — booking, handoff, and sales workflows.
7. Attribution — connect sources and actions to customers and revenue.

The AI receptionist is the primary engagement capability, not the overall product boundary.

## Core domain flow

`Opportunity -> Lead -> Conversation -> Qualification -> Appointment -> Customer -> Revenue`

The domain must distinguish an opportunity from a lead. Discovery signals may exist without becoming contactable leads.

## Layered architecture

1. **UI** — pages, dashboards, configuration, discovery inbox, conversations, analytics.
2. **Application** — use cases such as discover opportunities, score opportunity, create lead, qualify lead, send message, schedule follow-up, book appointment, record outcome, attribute revenue.
3. **Domain** — entities, value objects, statuses, scoring rules, policies, lifecycle transitions, domain events.
4. **Infrastructure** — Supabase repositories plus adapters for AI, discovery sources, messaging, email, calendar, billing, analytics/monitoring providers.

## Source adapter architecture

Discovery must be provider-agnostic:

`Discovery Engine -> Source Adapter -> Source -> Normalized Opportunity`

Each adapter defines its source capabilities, terms/usage constraints, identity fields, freshness, rate limits, and allowed operations.

Atlas must not bypass authentication, CAPTCHAs, robots/access controls, platform restrictions, or terms of service. Public visibility does not automatically imply unrestricted marketing use.

## Automation architecture

Autonomous behavior is policy-driven:

`Trigger -> Eligibility -> Policy -> Action -> Audit Event`

Every automated action must be tenant-scoped, permission-aware, rate-limited, auditable, cancellable, and subject to usage/plan limits.

No autonomous system may silently create broad unsolicited campaigns.

## AI architecture

The application must not import a specific LLM provider throughout the codebase. Use provider interfaces such as:

- `generateResponse(input)`
- `classifyIntent(input)`
- `extractLead(input)`
- `scoreOpportunity(input)`

Provider-specific implementations remain in infrastructure.

## Integration architecture

Use adapters/interfaces for:
- AI providers
- discovery sources
- messaging providers
- email providers
- calendar providers
- billing providers

## Data architecture

All business-owned records remain tenant-scoped with `business_id` directly or through a parent relation. Production authorization uses Supabase RLS.

Future revenue-engine entities should include, at minimum, conceptual records for:
- opportunities
- opportunity signals/evidence
- sources
- source runs
- campaigns or automation policies
- customers
- revenue/outcomes
- attribution links

These are architecture targets only until their individual milestones are approved. Do not modify production migrations as part of this strategy document update.

## Security and trust

- Secrets stay server-side.
- Tenant ownership is enforced server-side.
- Never trust client-supplied business IDs for authorization.
- Validate all external input at system boundaries.
- Rate-limit discovery, AI, messaging, and webhook boundaries.
- Record important autonomous actions in audit logs.
- Preserve an explicit contactability/consent state where applicable.
- Provide explainability for important opportunity and lead scores.

## Existing foundation

The existing receptionist, lead engine, conversations, appointments, integrations, authentication, billing, usage metering, rate limiting, audit logging, health checks, security headers, and deployment hardening remain valid and should be extended rather than replaced.
