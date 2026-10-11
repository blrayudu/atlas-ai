# RE-19 communication providers

This module is the provider boundary for approved Atlas engagement actions.

## Flow

`Approved action -> execution eligibility -> explicit message content -> provider -> execution audit`

The domain does not import a provider SDK. Providers implement the `CommunicationProvider` contract and can be replaced without changing qualification or engagement policy logic.

## HTTP JSON provider

`createHttpJsonCommunicationProvider` supports legitimate HTTPS JSON communication APIs or gateways. The endpoint must be explicitly host-allowlisted. The adapter sends only the supplied approved message and records the provider response identifier when available.

Provider credentials are configuration inputs and must be supplied server-side. They are not persisted by this module and must not be hardcoded in source or exposed to browser code.

The adapter rejects browser-side execution, non-HTTPS endpoints, non-allowlisted hosts, and channel mismatches. It does not scrape websites, bypass authentication, bypass CAPTCHAs, or bypass access controls.

## Current execution safety

The existing dry-run executor remains available and remains the default boundary. The provider executor only sends when:

- the action belongs to the current business
- the action is approved
- readiness permits contact
- a recipient and supported channel exist
- explicit communication content is supplied
- the message belongs to the same business and action
- the configured provider supports the channel

A provider failure is recorded as `FAILED`; it is not silently treated as success.

This slice does not add provider credentials, purchase APIs, or enable automatic outbound campaigns. A concrete provider can be configured later using server-side secrets and the same execution/audit boundary.
