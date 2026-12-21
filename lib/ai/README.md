# AI module

The AI module contains provider contracts and server-side provider adapters.

- `types.ts` defines the provider contract.
- `deterministic.mjs` is the default engine: rule/template based, zero cost,
  no API key, no network calls, never invents prices or availability.
- `deterministic-provider.ts` exposes it behind the provider contract.
- `gemini.ts` implements the optional Gemini REST adapter, used only when
  `GEMINI_API_KEY` is configured (and `ATLAS_AI_PROVIDER` is not
  `deterministic`).
- `provider.ts` selects the provider; application code falls back to the
  deterministic engine if an optional provider fails.
- UI code must not import provider adapters or secrets.
