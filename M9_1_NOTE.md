# M9.1 Google Calendar Integration

M9.1 adds the first real external provider adapter while preserving the M9 provider boundary and mock prototype path.

## Included
- Google Calendar REST adapter for appointment creation
- Server-only Google Calendar access token and calendar ID configuration
- Environment-selected calendar provider
- 30-minute appointment event creation
- Atlas business/lead IDs stored as private Google Calendar event properties
- Existing mock provider remains the default

## Configuration
Set these server-side environment variables:

```text
ATLAS_CALENDAR_PROVIDER=google-calendar
GOOGLE_CALENDAR_ACCESS_TOKEN=<server-only access token>
GOOGLE_CALENDAR_ID=<target calendar id>
```

The access token must have permission to create events on the configured calendar. No credentials are committed to the repository.

## Safety
- No Google SDK dependency was added.
- No browser-side credential access.
- Prototype continues to use the mock provider by default.
- WhatsApp, email, billing, and autonomous outbound messaging remain out of scope.
- The current token configuration is an infrastructure boundary; OAuth/token lifecycle management remains a later production-hardening task.
