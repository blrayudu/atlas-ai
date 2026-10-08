# M9.3 — WhatsApp inbound webhooks + two-way AI

## Scope
- Meta WhatsApp webhook verification (`GET`)
- `X-Hub-Signature-256` verification for inbound events (`POST`)
- Text-message parsing for the configured WhatsApp phone number
- Lead lookup/creation by normalized WhatsApp phone number
- WhatsApp conversation/message persistence through the Supabase service-role server adapter
- Existing Atlas AI receptionist used for the inbound message
- AI reply sent through the existing WhatsApp notification provider
- Inbound and outbound messages linked with WhatsApp message IDs for retry/idempotency
- Mock providers remain unchanged for non-WhatsApp environments

## Endpoint
`GET /api/webhooks/whatsapp`

Meta calls this during webhook setup. Atlas returns `hub.challenge` only when `hub.verify_token` matches `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.

`POST /api/webhooks/whatsapp`

Atlas validates `X-Hub-Signature-256` using `WHATSAPP_APP_SECRET`, parses text messages, persists the conversation, runs the receptionist, and sends the reply.

## Configuration
```text
ATLAS_NOTIFICATION_PROVIDER=whatsapp
WHATSAPP_ACCESS_TOKEN=<server-only Meta token>
WHATSAPP_PHONE_NUMBER_ID=<Meta WhatsApp phone number ID>
WHATSAPP_GRAPH_API_VERSION=<supported Graph API version>
WHATSAPP_WEBHOOK_VERIFY_TOKEN=<random server-side verification token>
WHATSAPP_APP_SECRET=<Meta app secret>
WHATSAPP_BUSINESS_ID=<Atlas business UUID>
```

`WHATSAPP_BUSINESS_ID` is intentionally a single-business mapping for M9.3. A production multi-tenant webhook registry keyed by Meta phone-number ID is a later hardening task; the webhook never trusts a client-supplied business ID.

## Security
- Webhook signature is checked before parsing inbound data.
- Meta access token, app secret, and verification token are server-only.
- Supabase service-role access is used only inside the server infrastructure adapter.
- Inbound message IDs are used to avoid duplicate AI replies when Meta retries a webhook.
- Only text messages are processed in M9.3.

## Messaging constraints
WhatsApp business-initiated messaging is subject to Meta's customer-service window and template rules. M9.3 handles the inbound customer message and immediate reply path; template messaging, full webhook status lifecycle, media handling, and outbound campaigns remain out of scope.

## Known production-hardening follow-ups
- Map multiple Meta phone-number IDs to businesses without a single-business environment variable.
- Persist business-specific receptionist settings/knowledge in production.
- Add durable webhook idempotency constraints and queue/retry handling.
- Handle delivery/read/status events and non-text messages.
- Add provider health/observability and stronger rate limiting.
- Add approved WhatsApp template support where required.
