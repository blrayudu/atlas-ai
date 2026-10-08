# M8 Acceptance Checklist

- [x] Real AI provider adapter exists behind an application interface.
- [x] AI endpoint is server-side.
- [x] Provider key is server-only.
- [x] Business settings are included in AI context.
- [x] Conversation history is included in AI context.
- [x] Lead fields can be extracted from natural language.
- [x] Deterministic fallback preserves the demo when AI is unavailable.
- [x] Request size and basic rate limits are enforced.
- [x] No new AI SDK dependency is required; the provider uses server-side REST.
- [ ] Persistent production usage metering remains for the production-backend hardening phase.
- [ ] Real external calendar/messaging actions remain out of scope.
