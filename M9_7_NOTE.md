# M9.7 — Multi-tenant Authentication Foundation

## Scope
- Add Supabase email/password signup and login pages.
- Provision one initial business workspace from signup metadata.
- Add authenticated tenant context helpers that always resolve businesses through the signed-in owner.
- Protect owner workspace routes when Supabase is configured.
- Add a public widget key per business.
- Route widget receptionist requests through the server using the widget key instead of trusting client-supplied business settings.
- Support optional widget origin allowlisting.

## Security
- Business ownership remains enforced by Supabase RLS.
- Browser code no longer sends arbitrary business settings to the widget receptionist endpoint.
- Widget public keys are identifiers, not secrets; origin allowlisting and server-side validation remain mandatory.
- No service-role key is exposed to the browser.

## Signup behavior
- New users may receive an email confirmation depending on Supabase Auth settings.
- When the auth user is created, the migration trigger creates the initial business from `business_name` metadata.

## Deferred production hardening
- Multiple businesses per user with an explicit workspace switcher.
- Team membership and roles.
- Durable widget conversation/lead writes through tenant-scoped application actions.
- Widget branding stored in the database.
- Stronger distributed rate limiting and abuse detection.
- Full authenticated migration of existing local demo state.
