# HTTP JSON Discovery Adapter

RE-17 adds a provider-neutral adapter for legitimate HTTPS JSON APIs or feeds that Atlas is explicitly configured to consume.

## Safety boundary

- HTTPS endpoints only.
- The endpoint host must be explicitly allowlisted by the adapter configuration.
- No arbitrary URL input is accepted by the adapter.
- No scraping, CAPTCHA bypass, authentication bypass, or platform restriction bypass is implemented.
- Provider credentials, when required by a future integration, must be injected through the provider/application boundary rather than stored in discovery domain code.
- The adapter only performs the configured `GET` operation and converts returned records into discovery candidates.

## Example flow

```text
Approved source/API
      ↓
HTTP JSON adapter
      ↓
DiscoveryCandidate[]
      ↓
Existing Discovery Engine
      ↓
Opportunity
      ↓
Qualification
```

The adapter is intentionally generic. A concrete provider integration should configure its official API endpoint, allowed host, authentication mechanism, and field mapping without changing the discovery domain contract.
