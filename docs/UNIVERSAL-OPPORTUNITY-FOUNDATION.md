# Universal opportunity foundation — PR #172

## Product decision

Atlas is Universal Business Opportunity Intelligence for both freelancers and businesses. It is an intelligence and deal-conversion layer, not a proposal-bidding marketplace.

## Included in this milestone

- Provider-neutral customer profile model for freelancers, agencies, manufacturers, suppliers, distributors, consultants, startups, and established businesses.
- Explicit fields for offerings, industries, service areas, customer segments, portfolio links, pricing/currency, capacity, availability, ideal customer, and goals.
- Profile editor attached to the existing authenticated workspace.
- Deterministic opportunity taxonomy covering projects/contracts, procurement, outsourcing, supplier requests, distribution, partnerships, expansion signals, and emerging demand.
- Tests for profile normalization, explicit currency, validation, completeness, and conservative opportunity classification.

## Prototype persistence boundary

The existing workspace identity continues to persist through the existing Supabase businesses row. The extended opportunity profile is deliberately stored in browser localStorage, namespaced by workspace ID. It does not sync across devices or users and is not the production shared customer profile.

No production schema migration is included. Cloud profile persistence, shared opportunity pool storage, and cross-customer match records require a separately reviewed migration and RLS design in a later milestone.

## Data integrity rules

- Currency is stored only when explicitly entered as a three-letter code.
- Geography and service areas are stored only when explicitly supplied.
- Portfolio URLs must use HTTP or HTTPS.
- List fields are normalized, deduplicated, and bounded.
- Missing capacity, pricing, availability, and ideal-customer information remain unknown.
- Expansion and emerging-demand classifications are signals, not qualified buying requirements.
- Unclear opportunity text remains UNKNOWN.

## Cost and safety

- No paid APIs, keys, LLM calls, or new dependencies.
- No public-source discovery expansion in this PR.
- No scraping or source terms bypass.
- No outbound email, WhatsApp, SMS, or automated contact.
- No credits are charged or simulated.
- No Vercel deployment.
