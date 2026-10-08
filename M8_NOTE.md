# M8 — Real AI

## Scope
- Server-side AI receptionist endpoint.
- Gemini provider adapter using the Gemini REST API.
- Default model: `gemini-2.5-flash-lite`.
- Business settings and conversation history are supplied as receptionist context.
- Structured JSON response extracts a reply and lead fields.
- Deterministic receptionist remains the fallback when the Gemini key is missing or the provider fails.
- Basic per-process request limiting and request-size limits protect the public demo endpoint.

## Environment
Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`.
`GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash-lite`.

The key is server-only. It must never use a `NEXT_PUBLIC_` prefix or be committed.

## Cost
The implementation defaults to Gemini 2.5 Flash-Lite, which Google currently lists with a free tier. Production usage must still respect provider quotas and terms.

## Architecture
Browser demo → `/api/ai/receptionist` → application AI service → provider interface → Gemini adapter.

The UI does not import an AI SDK or hold a provider secret. A future provider can implement the same `AIProvider` interface without changing the demo UI.

## Intentionally deferred
- Production authenticated AI endpoint tied directly to Supabase business records.
- Persistent AI usage metering in the `usage` table.
- Production-grade distributed rate limiting.
- Tool/function calling for real calendars, messaging, or CRM actions.
- Autonomous outbound messaging.
