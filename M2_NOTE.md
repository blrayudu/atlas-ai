# M2 — AI Receptionist Demo

This milestone adds the interactive prototype receptionist using deterministic local logic.

## Prototype boundary
- No paid LLM API
- No Supabase
- No production authentication
- No WhatsApp, email, or real calendar
- Lead and appointment state are stored locally in the browser for demo continuity

## Demo flow
Greeting -> intent -> qualification -> lead capture -> simulated appointment.

The deterministic engine is isolated under `lib/demo` so a future LLM provider can replace the response implementation without coupling the UI to a provider SDK.
