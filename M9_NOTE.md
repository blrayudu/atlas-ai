# M9 Integration Foundation

M9 introduces the production integration boundary without forcing external provider credentials into the prototype.

## Included
- Calendar and notification provider contracts
- Server-side application actions
- Mock calendar and notification adapters for safe end-to-end testing
- Appointment API endpoint with boundary validation
- Provider metadata in appointment results

## Architecture
UI -> authenticated server/API -> application integration action -> provider adapter -> external service

The current adapter is deterministic/mock. Future Google Calendar, WhatsApp, and email implementations should satisfy the same interfaces and remain server-side.

## Not included yet
- Real Google Calendar credentials
- Real WhatsApp messaging
- Real email delivery
- Autonomous outbound messaging
- Billing

These require provider credentials, consent/tenant configuration, and production operational controls.
