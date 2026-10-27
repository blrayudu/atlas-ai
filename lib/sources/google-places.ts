import type { DiscoveryAdapterOpportunity } from "@/lib/sources/adapters";
import type { DiscoverySource } from "@/lib/sources/types";

const GOOGLE_TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const MAX_RESULTS = 20;
const MAX_QUERY_LENGTH = 140;
const MAX_LOCATION_LENGTH = 120;

function readString(config: Record<string, unknown>, key: string, maxLength: number): string {
  const value = typeof config[key] === "string" ? config[key].trim() : "";
  return value.slice(0, maxLength);
}

export function isGooglePlacesSource(source: DiscoverySource) {
  return source.kind === "API" && source.config.provider === "GOOGLE_PLACES";
}

type GooglePlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  primaryTypeDisplayName?: { text?: string };
  businessStatus?: string;
};

type GooglePlacesResponse = { places?: GooglePlace[] };

export async function discoverWithGooglePlaces(source: DiscoverySource): Promise<DiscoveryAdapterOpportunity[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is not configured on the server.");

  const location = readString(source.config, "location", MAX_LOCATION_LENGTH);
  const query = readString(source.config, "term", MAX_QUERY_LENGTH);
  if (!location) throw new Error("Google Places source requires a location.");
  if (!query) throw new Error("Google Places source requires a search term.");

  const response = await fetch(GOOGLE_TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.businessStatus",
    },
    body: JSON.stringify({
      textQuery: `${query} in ${location}`,
      pageSize: MAX_RESULTS,
      regionCode: typeof source.config.regionCode === "string" ? source.config.regionCode.trim().slice(0, 2).toUpperCase() : undefined,
      openNow: source.config.openNow === true,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 429) throw new Error("Google Places rate limit reached; retry later.");
    if (response.status === 401 || response.status === 403) throw new Error("Google Places rejected the configured API key or project configuration.");
    throw new Error(`Google Places request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as GooglePlacesResponse;
  const capturedAt = new Date().toISOString();

  return (payload.places ?? []).slice(0, MAX_RESULTS).map((place, index) => {
    const id = place.id ?? `google-place-${index}`;
    const name = place.displayName?.text ?? "Business";
    const rating = Number(place.rating ?? 0);
    const reviewCount = Number(place.userRatingCount ?? 0);
    const score = Math.min(100, Math.round((rating / 5) * 60 + Math.min(reviewCount / 100, 1) * 25 + 15));
    const phone = place.nationalPhoneNumber;

    return {
      sourceReference: id,
      name,
      phone,
      location: place.formattedAddress,
      serviceIntent: place.primaryTypeDisplayName?.text ?? query,
      summary: `${name} discovered through Google Places for “${query}” in ${location}.`,
      score,
      scoreExplanation: `Google Places rating ${rating || "n/a"} with ${reviewCount} ratings; source is an official API result.`,
      contactability: phone ? "CONTACTABLE" : "UNKNOWN",
      signals: [
        { type: "SERVICE_RELEVANCE", score: 0.8, reason: `Matched the configured search query “${query}”.` },
        { type: "SOURCE_CONFIDENCE", score: 0.95, reason: "Official Google Places API result." },
        { type: "CUSTOMER_FIT", score: Math.min(1, rating / 5), reason: "Derived from Google Places rating." },
        { type: "CONTACTABILITY", score: phone ? 0.9 : 0.35, reason: phone ? "Phone number is available." : "No phone number returned." },
      ],
      evidence: [{ id: `google-places-${id}`, kind: "API_RESULT", summary: `Google Places result ${id}${place.websiteUri ? `: ${place.websiteUri}` : ""}`, capturedAt }],
    } satisfies DiscoveryAdapterOpportunity;
  });
}
