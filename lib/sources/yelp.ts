import type { DiscoveryAdapterOpportunity } from "@/lib/sources/adapters";
import type { DiscoverySource } from "@/lib/sources/types";

const YELP_SEARCH_URL = "https://api.yelp.com/v3/businesses/search";
const MAX_RESULTS = 50;
const MAX_TERM_LENGTH = 100;
const MAX_LOCATION_LENGTH = 120;

type YelpBusiness = {
  id?: string;
  alias?: string;
  name?: string;
  url?: string;
  phone?: string;
  display_phone?: string;
  rating?: number;
  review_count?: number;
  categories?: Array<{ alias?: string; title?: string }>;
  location?: { address1?: string; city?: string; state?: string; zip_code?: string };
};

type YelpResponse = { businesses?: YelpBusiness[] };

function readString(config: Record<string, unknown>, key: string, maxLength: number): string {
  const value = typeof config[key] === "string" ? config[key].trim() : "";
  return value.slice(0, maxLength);
}

export function isYelpFusionSource(source: DiscoverySource) {
  return source.kind === "API" && source.config.provider === "YELP_FUSION";
}

export async function discoverWithYelpFusion(source: DiscoverySource): Promise<DiscoveryAdapterOpportunity[]> {
  const apiKey = process.env.YELP_FUSION_API_KEY?.trim();
  if (!apiKey) throw new Error("YELP_FUSION_API_KEY is not configured on the server.");

  const location = readString(source.config, "location", MAX_LOCATION_LENGTH);
  const term = readString(source.config, "term", MAX_TERM_LENGTH);
  if (!location) throw new Error("Yelp Fusion source requires a location.");
  if (!term) throw new Error("Yelp Fusion source requires a search term.");

  const params = new URLSearchParams({ location, term, limit: String(MAX_RESULTS), sort_by: "best_match" });
  const response = await fetch(`${YELP_SEARCH_URL}?${params.toString()}`, {
    headers: { accept: "application/json", authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 429) throw new Error("Yelp Fusion rate limit reached; retry later.");
    if (response.status === 401 || response.status === 403) throw new Error("Yelp Fusion rejected the configured API key.");
    throw new Error(`Yelp Fusion request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as YelpResponse;
  const capturedAt = new Date().toISOString();

  return (payload.businesses ?? []).slice(0, MAX_RESULTS).map((business, index) => {
    const id = business.id ?? business.alias ?? `yelp-${index}`;
    const categories = (business.categories ?? []).map((item) => item.title).filter(Boolean).join(", ");
    const address = [business.location?.address1, business.location?.city, business.location?.state, business.location?.zip_code].filter(Boolean).join(", ");
    const reviewCount = Number(business.review_count ?? 0);
    const rating = Number(business.rating ?? 0);
    const score = Math.min(100, Math.round((rating / 5) * 65 + Math.min(reviewCount / 100, 1) * 20 + 15));

    return {
      sourceReference: id,
      name: business.name,
      phone: business.phone || business.display_phone,
      location: address || undefined,
      serviceIntent: categories || term,
      summary: `${business.name ?? "Business"} discovered through Yelp Fusion for “${term}” in ${location}.`,
      score,
      scoreExplanation: `Yelp rating ${rating || "n/a"} with ${reviewCount} reviews; source is an official API result.`,
      contactability: business.phone || business.display_phone ? "CONTACTABLE" : "UNKNOWN",
      signals: [
        { type: "SERVICE_RELEVANCE", score: term ? 0.8 : 0.5, reason: `Matched the configured search term “${term}”.` },
        { type: "SOURCE_CONFIDENCE", score: 0.95, reason: "Official Yelp Fusion API result." },
        { type: "CUSTOMER_FIT", score: Math.min(1, rating / 5), reason: "Derived from Yelp rating." },
        { type: "CONTACTABILITY", score: business.phone || business.display_phone ? 0.9 : 0.35, reason: business.phone || business.display_phone ? "Phone number is available." : "No phone number returned." },
      ],
      evidence: [{ id: `yelp-${id}`, kind: "API_RESULT", summary: `Yelp Fusion result ${id}${business.url ? `: ${business.url}` : ""}`, capturedAt }],
    } satisfies DiscoveryAdapterOpportunity;
  });
}
