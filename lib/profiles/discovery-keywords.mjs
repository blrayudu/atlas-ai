// Deterministic discovery-keyword derivation from the customer profile.
//
// A freelancer who filled in their profile (offerings such as "Video
// editing", industries such as "Music") should not also have to hand-write
// keywords for every discovery source. When a source has no explicit
// keywords configured, Atlas seeds them from the profile at run time.
// Explicit source keywords always win (user override), and a source can opt
// out entirely with config.useProfileKeywords === false.

const MAX_KEYWORDS = 12;
const MAX_KEYWORD_LENGTH = 60;
const STOPWORDS = new Set([
  "and", "the", "for", "with", "services", "service", "solutions",
  "professional", "expert", "quality", "best", "online", "remote",
]);

function cleanPhrase(value) {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, MAX_KEYWORD_LENGTH)
    : "";
}

function significantTokens(phrase) {
  return phrase
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((token) => token.length >= 4 && !STOPWORDS.has(token));
}

/**
 * Derive discovery keywords from a customer profile.
 * Offerings (skills/services) first, then industries. Each phrase is kept
 * whole and its significant tokens are added, so "Video editing" seeds
 * ["video editing", "video", "editing"] and matches listings that use any
 * of those forms. Deterministic: same profile in, same keywords out.
 */
export function deriveProfileDiscoveryKeywords(profile, maxKeywords = MAX_KEYWORDS) {
  if (!profile || typeof profile !== "object") return [];
  const phrases = [
    ...(Array.isArray(profile.offerings) ? profile.offerings : []),
    ...(Array.isArray(profile.industries) ? profile.industries : []),
  ];
  const seen = new Set();
  const keywords = [];
  const push = (value) => {
    const keyword = cleanPhrase(value).toLowerCase();
    if (!keyword || seen.has(keyword) || keywords.length >= maxKeywords) return;
    seen.add(keyword);
    keywords.push(keyword);
  };
  for (const raw of phrases) {
    const phrase = cleanPhrase(raw);
    if (!phrase) continue;
    push(phrase);
    for (const token of significantTokens(phrase)) push(token);
    if (keywords.length >= maxKeywords) break;
  }
  return keywords;
}

/**
 * Resolve the keywords a discovery run should use.
 * Returns { keywords, origin } where origin is:
 * - "override": explicit source-config keywords (user set them; they win)
 * - "profile": seeded from the customer profile
 * - "none": no keywords; the source runs unfiltered
 */
export function resolveDiscoveryKeywords({ configKeywords, profile, useProfileKeywords } = {}) {
  const override = (Array.isArray(configKeywords) ? configKeywords : [])
    .map(cleanPhrase)
    .filter(Boolean)
    .slice(0, MAX_KEYWORDS);
  if (override.length) return { keywords: override, origin: "override" };
  if (useProfileKeywords === false) return { keywords: [], origin: "none" };
  const seeded = deriveProfileDiscoveryKeywords(profile);
  return seeded.length
    ? { keywords: seeded, origin: "profile" }
    : { keywords: [], origin: "none" };
}
