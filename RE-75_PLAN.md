# RE-75 — Official API Discovery Adapter

## Goal
Move Atlas from deterministic-only discovery to one approved official API adapter without opening unrestricted web access.

## Provider
Yelp Fusion Business Search. The official endpoint supports bounded business search by location and term; Atlas will use one server-side request per discovery run, capped at 50 results. Yelp documents API-key authentication and QPS/daily rate limits.

## Scope
- Treat `API` sources with `provider: YELP_FUSION` as executable.
- Keep the Yelp API key server-side via `YELP_FUSION_API_KEY`.
- Bound search inputs and result count.
- Normalize Yelp businesses into Atlas opportunities.
- Preserve tenant isolation, duplicate protection, and discovery-run audit counts.
- Keep MOCK, CSV, PARTNER, and PUBLIC_WEB behavior stable.
- Do not send messages or perform autonomous outreach.

## Safety
- No arbitrary URL fetching.
- Only `https://api.yelp.com/v3/businesses/search` is called.
- No client-supplied credentials.
- No unrestricted scraping.
- One external provider request per run.
