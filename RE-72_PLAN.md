# RE-72 — Customer Data Import

## Goal
Let a business bring an existing customer/lead list into Atlas through a controlled, tenant-scoped import path so the Revenue Engine can start from real customer data.

## Scope
- CSV import from the authenticated Leads surface.
- Maximum 250 rows and 512 KB per import.
- Require name plus email or phone for deterministic identity.
- Deduplicate against existing tenant leads by email or phone.
- Persist an import identity key for future repeat imports.
- Keep all writes behind the authenticated business boundary and existing RLS.
- Provide a visible import result summary.

## Safety
- No unrestricted web scraping.
- No outbound messaging or campaigns.
- No client-supplied business ID is trusted.
- Invalid/ambiguous rows are rejected rather than guessed.
- Import is bounded to protect the application and database.

## Acceptance criteria
- A signed-in business can upload a valid CSV from `/leads`.
- Existing matching leads are updated instead of duplicated.
- New leads are persisted to production Supabase.
- Import results report processed/created/updated/rejected counts.
- Vercel preview deployment builds this PR so the UI can be reviewed before merge.
