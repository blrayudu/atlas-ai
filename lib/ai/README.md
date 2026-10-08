# AI module

The AI module contains provider contracts and server-side provider adapters.

- `types.ts` defines the provider contract.
- `gemini.ts` implements the Gemini REST adapter.
- Application code owns fallback behavior.
- UI code must not import provider adapters or secrets.
