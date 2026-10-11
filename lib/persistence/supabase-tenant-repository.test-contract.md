# Tenant persistence contract checks

The Supabase adapter must preserve these invariants:

1. Every repository is created with a non-empty `businessId`.
2. `list`, `get`, and `remove` filter by that business ID.
3. `upsert` rejects records whose `business_id` differs from the repository scope.
4. No service-role credential is required by the adapter.
5. The adapter does not create or mutate database schema.

These checks are intended to become executable integration tests once the production Supabase schema and test environment are introduced.
