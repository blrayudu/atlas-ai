# M9.5 — Resend inbound email + two-way AI

## Scope
- Add a real Resend inbound email webhook endpoint.
- Verify Resend/Svix webhook signatures before processing.
- Retrieve the received email body through the Resend Receiving API.
- Persist inbound email leads, conversations, and messages through the server-side Supabase adapter.
- Route inbound email through the existing Atlas AI receptionist.
- Reply through the existing Resend email provider.
- Preserve email threading with `In-Reply-To` and `References` when the inbound Message-ID is available.
- Prevent duplicate processing using the received Resend email ID.

## Configuration
- `ATLAS_NOTIFICATION_PROVIDER=email`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `RESEND_WEBHOOK_SIGNING_SECRET`
- `RESEND_EMAIL_BUSINESS_ID`

## Webhook
- `POST /api/webhooks/resend`
- Register this endpoint in Resend for the `email.received` event.
- Resend sends event metadata; Atlas retrieves the full received email from `/emails/receiving/{email_id}`.
- The raw request body is verified before JSON parsing.

## Guardrails
- No browser-side secrets.
- No new Resend SDK dependency; REST is used directly.
- Mock, WhatsApp, and existing calendar providers remain available.
- No autonomous outbound campaigns.
- Current M9 single-business environment mapping is explicit; tenant-specific inbound address mapping is a later hardening task.
- Attachments are not processed in M9.5.

## Production follow-ups
- Map inbound addresses/Resend domains to businesses instead of one environment-level business ID.
- Add durable webhook event/idempotency records and queue/retry processing.
- Add attachment handling and malware/content controls.
- Add provider observability and delivery/reply tracking.
- Add tenant-specific sender configuration and email compliance controls.
