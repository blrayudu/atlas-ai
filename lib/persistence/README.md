# Production persistence boundary

RE-18 introduces the first production persistence boundary without silently creating or changing the database schema.

## Contract

`TenantRepository<T>` is the application-facing async persistence contract for business-owned records. Every record carries `business_id`, and repository instances are created with an explicit business scope.

## Supabase adapter

`createSupabaseTenantRepository()` provides a Supabase implementation for an existing table. Reads, updates, and deletes are always filtered by `business_id`; upserts reject a tenant mismatch before writing.

The adapter expects the target table and schema to already exist. It does not create migrations, tables, service-role clients, or browser-side secrets.

## Migration strategy

Existing prototype repositories remain unchanged in this slice. Later milestones can migrate individual domains from local/mock repositories to `TenantRepository` implementations one boundary at a time, without rewriting the domain logic or UI.

## Security boundary

Use a server-created Supabase client with normal authenticated/RLS behavior. Do not pass a service-role key to browser code and do not bypass RLS from application code.
