# RE-2 — Discovery Engine Foundation

## Purpose

RE-2 establishes the replaceable discovery boundary that turns source-specific discovery results into normalized Atlas opportunities.

## Flow

`Discovery Engine -> Source Adapter -> Source -> Normalized Opportunity`

The engine owns bounded execution, discovery-run tracking, and ingestion. Source adapters own provider-specific discovery behavior.

## Source adapter contract

Every adapter exposes:

- stable source id and display name
- capabilities
- source health
- bounded discovery

Capabilities describe supported operations, identity fields, freshness expectations, and source rate limits. Provider-specific authentication, API clients, usage constraints, and terms remain inside the adapter implementation.

## Discovery runs

Every execution creates a tenant-scoped discovery run with:

- source
- query
- lifecycle status
- start/completion timestamps
- candidate/created/duplicate/invalid/error counts
- failure information when available

The prototype stores runs locally. Production persistence can be introduced later without changing the adapter contract.

## Bounded ingestion

The prototype limits a discovery request to at most 25 candidates. Each candidate is normalized through the existing Opportunity domain and its duplicate boundary before becoming an Opportunity.

A run can complete as `PARTIAL` when individual candidates are invalid or fail ingestion.

## Mock source

`mockDiscoverySource` is deterministic and synthetic. It exists only for development and validation of the discovery pipeline. It does not access the internet and does not represent real people or real leads.

## Explicit exclusions

RE-2 does **not** introduce:

- unrestricted web scraping
- CAPTCHA/access-control bypasses
- platform-specific API integrations
- production discovery database migrations
- autonomous outbound messaging
- campaigns
- paid lead-data providers

Those concerns belong to later milestones and must respect source permissions, privacy/contactability rules, rate limits, and Atlas automation policies.
