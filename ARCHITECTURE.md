# Atlas AI Architecture

## Current prototype architecture

Frontend and application layer: Next.js + TypeScript + Tailwind CSS.

Prototype data layer: local deterministic demo store behind repository-style interfaces.

Future database: Supabase PostgreSQL.

Future authentication: Supabase Auth.

Future production hosting: Vercel or another equivalent platform.

## Architectural rule
UI components must not directly depend on Supabase, LLM SDKs, WhatsApp SDKs, calendar SDKs, or billing providers. External services are adapters behind application interfaces.

## Planned layers

1. UI: pages, layouts, reusable components
2. Application: use cases such as create lead, qualify lead, send message, book appointment
3. Domain: types, statuses, business rules
4. Infrastructure: mock store now; Supabase/LLM/messaging/calendar/billing adapters later

## Prototype data flow

UI -> application action -> domain logic -> demo repository -> UI state

## Production data flow

UI -> authenticated server action/API -> domain/application layer -> infrastructure adapter -> Supabase/third-party service

## Security rules
- Secrets stay server-side.
- Tenant ownership must be enforced server-side.
- Production database access must use row-level security.
- Never trust client-supplied business IDs for authorization.
- Validate external input at system boundaries.
- Add rate limiting before exposing AI or messaging endpoints publicly.

## AI provider abstraction
The application must not import a specific LLM provider throughout the codebase. Use a provider interface such as `generateResponse(input)` and keep provider-specific code in infrastructure.

## Integration abstraction
Use adapters/interfaces for:
- AI provider
- messaging provider
- email provider
- calendar provider
- billing provider

## Deployment strategy
Prototype first. Validate the product flow. Add Supabase and real integrations only after the prototype is stable.
