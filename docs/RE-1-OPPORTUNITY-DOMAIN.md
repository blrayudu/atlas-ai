# RE-1 — Opportunity Domain

## Scope

RE-1 establishes the domain boundary for opportunities before discovery integrations are introduced.

## Included

- tenant-scoped `Opportunity` entity
- explicit opportunity lifecycle
- source metadata
- evidence/signals
- explainable weighted scoring
- duplicate-key boundary and deterministic deduplication
- contactability state
- opportunity-to-lead conversion boundary
- browser-local repository for prototype behavior

## Not included

- production database migration
- external discovery integrations
- unrestricted web scraping
- autonomous outbound campaigns
- new messaging providers
- new UI surface

## Lifecycle

Primary lifecycle:

`DISCOVERED -> REVIEWED -> CONTACTABLE -> ENGAGED -> QUALIFYING -> QUALIFIED -> HOT -> BOOKED -> CONVERTED`

Terminal/exception states:

`DUPLICATE`, `INVALID`, `LOST`, `DO_NOT_CONTACT`

## Scoring

Opportunity score is explainable and based on independent signals:

- service relevance
- geographic fit
- customer fit
- buying intent
- recency
- source confidence
- identity confidence
- contactability

The scoring layer is deterministic and provider-independent so later AI enrichment can feed signals without coupling the domain to a model vendor.

## Tenant boundary

Every opportunity contains `businessId`. Repository queries require a business scope when reading tenant-owned opportunities. Production persistence will use Supabase RLS in a later milestone.

## Deduplication boundary

The domain derives a duplicate key from the strongest available stable identifier: email, normalized phone, or source reference. Duplicate detection happens before an opportunity is treated as a new business opportunity.

## Conversion boundary

An opportunity can become a lead only when it is not an invalid/duplicate/lost/do-not-contact record. Conversion assigns the lead ID and moves the opportunity into `QUALIFYING`.

## Future extension

RE-2 will connect discovery adapters to this domain. It must create normalized opportunities through these boundaries rather than bypassing the opportunity domain.
