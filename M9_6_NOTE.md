# M9.6 — Website Widget

## Scope
- Add a standalone `/widget` Atlas receptionist UI suitable for iframe embedding.
- Reuse the existing server-side `/api/ai/receptionist` endpoint and business settings.
- Add `public/atlas-widget.js`, a zero-dependency embed script that creates a floating chat button and iframe.
- Keep the existing demo, WhatsApp, email, and calendar integrations unchanged.

## Embed

After Atlas is deployed, a customer site can add:

```html
<script
  src="https://YOUR-ATLAS-DOMAIN/atlas-widget.js"
  data-atlas-url="https://YOUR-ATLAS-DOMAIN"
  defer
></script>
```

The script defaults `data-atlas-url` to the script origin, so the attribute can be omitted when the script is served from the Atlas deployment.

## Guardrails
- No new dependency or SDK.
- No API keys in the browser.
- The widget talks only to Atlas's server-side receptionist endpoint.
- M9.6 remains single-business until tenant-specific widget configuration is introduced.
- Lead persistence and tenant routing remain production hardening work; the widget currently uses the existing receptionist response and client session state.

## Next production work
- Tenant/widget ID routing.
- Domain/origin allowlisting.
- Durable conversation and lead persistence for widget sessions.
- Widget branding configuration.
- Abuse/rate-limit hardening and observability.
