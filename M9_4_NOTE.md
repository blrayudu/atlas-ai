# M9.4 — Email notification provider

## Scope
- Add a real email notification adapter using the Resend REST API.
- Preserve the existing provider-agnostic `NotificationProvider` interface.
- Keep the mock notification provider as the default.
- Keep API credentials server-only.
- Avoid an email SDK dependency; Atlas calls the provider over HTTPS.

## Configuration
```text
ATLAS_NOTIFICATION_PROVIDER=email
RESEND_API_KEY=<server-only Resend API key>
RESEND_FROM_EMAIL=<verified sender email>
```

The recipient is supplied by the existing `NotificationRequest.recipient` field. The adapter sends plain-text email using the existing subject/message fields and returns the provider message ID.

## Guardrails
- No browser-side API keys.
- No autonomous outbound campaigns.
- No changes to the domain notification interface.
- WhatsApp and mock providers remain available.
- Email delivery is only invoked where application code explicitly calls `notifyBusiness`.

## Production follow-ups
- Verify the sending domain in the email provider.
- Add durable delivery/status webhook handling.
- Add retries/queueing and provider health monitoring.
- Add tenant-specific sender configuration.
- Add unsubscribe/compliance controls before marketing email use.
