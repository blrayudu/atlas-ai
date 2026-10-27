import type { DiscoverySource } from "@/lib/sources/types";
import { discoverWithYelpFusion, isYelpFusionSource } from "@/lib/sources/yelp";
import { discoverWithGooglePlaces, isGooglePlacesSource } from "@/lib/sources/google-places";

export type DiscoveryAdapterOpportunity = {
  sourceReference: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  serviceIntent?: string;
  summary: string;
  score: number;
  scoreExplanation: string;
  contactability: "UNKNOWN" | "CONTACTABLE" | "NOT_CONTACTABLE" | "DO_NOT_CONTACT";
  signals: Array<{
    type: "SERVICE_RELEVANCE" | "GEOGRAPHIC_FIT" | "CUSTOMER_FIT" | "BUYING_INTENT" | "RECENCY" | "SOURCE_CONFIDENCE" | "IDENTITY_CONFIDENCE" | "CONTACTABILITY";
    score: number;
    reason: string;
  }>;
  evidence: Array<{
    id: string;
    kind: "SOURCE_CONTENT" | "USER_PROVIDED" | "API_RESULT" | "INBOUND_EVENT";
    summary: string;
    capturedAt: string;
  }>;
};

export type DiscoveryAdapter = {
  kind: DiscoverySource["kind"];
  discover(source: DiscoverySource): Promise<DiscoveryAdapterOpportunity[]>;
};

const MOCK_FIXTURES: DiscoveryAdapterOpportunity[] = [
  {
    sourceReference: "mock-dental-001", name: "Priya Sharma", email: "priya@example.com", location: "Banjara Hills", serviceIntent: "Dental consultation",
    summary: "Example prospect with a recent request for a dental consultation.", score: 88,
    scoreExplanation: "Strong service relevance and recent intent from a deterministic development fixture.", contactability: "CONTACTABLE",
    signals: [{ type: "SERVICE_RELEVANCE", score: 0.95, reason: "Requested a core dental service." }, { type: "BUYING_INTENT", score: 0.9, reason: "Fixture represents an active consultation request." }, { type: "SOURCE_CONFIDENCE", score: 1, reason: "Deterministic Atlas development source." }, { type: "CONTACTABILITY", score: 0.9, reason: "Email is present in the fixture." }],
    evidence: [{ id: "mock-evidence-001", kind: "SOURCE_CONTENT", summary: "Deterministic development fixture: consultation request.", capturedAt: "" }],
  },
  {
    sourceReference: "mock-dental-002", name: "Arjun Rao", email: "arjun@example.com", location: "Jubilee Hills", serviceIntent: "Teeth whitening",
    summary: "Example prospect showing clear interest in a cosmetic dental service.", score: 79,
    scoreExplanation: "High service relevance with a strong but non-urgent intent signal.", contactability: "CONTACTABLE",
    signals: [{ type: "SERVICE_RELEVANCE", score: 0.9, reason: "Service matches a supported dental offering." }, { type: "BUYING_INTENT", score: 0.78, reason: "Fixture represents active service research." }, { type: "SOURCE_CONFIDENCE", score: 1, reason: "Deterministic Atlas development source." }, { type: "CONTACTABILITY", score: 0.9, reason: "Email is present in the fixture." }],
    evidence: [{ id: "mock-evidence-002", kind: "SOURCE_CONTENT", summary: "Deterministic development fixture: cosmetic-service interest.", capturedAt: "" }],
  },
];

export const mockDiscoveryAdapter: DiscoveryAdapter = {
  kind: "MOCK",
  async discover(source) {
    const configuredCount = Number(source.config.fixtureCount ?? MOCK_FIXTURES.length);
    const count = Number.isFinite(configuredCount) ? Math.min(Math.max(Math.floor(configuredCount), 1), MOCK_FIXTURES.length) : MOCK_FIXTURES.length;
    const capturedAt = new Date().toISOString();
    return MOCK_FIXTURES.slice(0, count).map((fixture) => ({ ...fixture, evidence: fixture.evidence.map((item) => ({ ...item, capturedAt })) }));
  },
};

export const yelpFusionDiscoveryAdapter: DiscoveryAdapter = { kind: "API", discover: discoverWithYelpFusion };
export const googlePlacesDiscoveryAdapter: DiscoveryAdapter = { kind: "API", discover: discoverWithGooglePlaces };

export function getDiscoveryAdapter(source: DiscoverySource): DiscoveryAdapter | null {
  if (source.kind === "MOCK") return mockDiscoveryAdapter;
  if (isYelpFusionSource(source)) return yelpFusionDiscoveryAdapter;
  if (isGooglePlacesSource(source)) return googlePlacesDiscoveryAdapter;
  return null;
}
