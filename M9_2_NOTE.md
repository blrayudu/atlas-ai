# M9.2 — WhatsApp Cloud API

## Scope

Atlas now has a real WhatsApp notification provider behind the existing notification-provider boundary.

## Provider behavior

- Uses the Meta WhatsApp Cloud API over server-side REST.
- No WhatsApp SDK dependency.
- Normalizes recipients to international digits-only format.
- Sends a text notification containing the subject and message.
- Returns the provider message ID.
- Mock notifications remain the default.
- Provider selection is controlled by `ATLAS_NOTIFICATION_PROVIDER`.

## Configuration

```text
ATLAS_NOTIFICATION_PROVIDER=whatsapp
WHATSAPP_ACCESS_TOKEN=<server-only Meta access token>
WHATSAPP_PHONE_NUMBER_ID=<WhatsApp Business phone number ID>
WHATSAPP_GRAPH_API_VERSION=<supported Meta Graph API version>
```

Real secrets must never be committed or exposed to the browser.

## WhatsApp platform constraints

This adapter sends ordinary text messages through the Cloud API. Meta's messaging rules still apply: business-initiated messages outside an active customer-service window generally require an approved WhatsApp message template. Template support and webhook-driven conversation-window handling are production-hardening work, not part of this milestone.

## Explicitly out of scope

- WhatsApp web automation
- Autonomous outbound campaigns
- Browser-side WhatsApp credentials
- WhatsApp SDK lock-in
- Billing
- Email provider
- Production webhook lifecycle
- Production OAuth/token management

The existing M9 integration boundary remains unchanged.
