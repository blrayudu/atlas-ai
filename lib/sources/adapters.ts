import type { DiscoverySource } from "@/lib/sources/types";
import { buildFindTenderQuery, isSafeFindTenderNextUrl, parseFindTenderReleases } from "@/lib/sources/uk-procurement.mjs";
import { discoverTedNotices } from "@/lib/sources/ted-procurement.mjs";
import { discoverRemoteOkJobs, discoverRemotiveJobs, type SharedFetchCache } from "@/lib/sources/remote-jobs.mjs";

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
    sourceUrl?: string;
  }>;
  publishedAt?: string;
};

export type DiscoveryAdapterContext = {
  /** Keywords resolved by the worker (source override or profile-seeded). */
  keywords?: string[];
  /** Persisted fetch cache so rate guidance holds across instances. */
  sharedCache?: SharedFetchCache | null;
};

export type DiscoveryAdapter = {
  kind: DiscoverySource["kind"];
  discover(source: DiscoverySource, context?: DiscoveryAdapterContext): Promise<DiscoveryAdapterOpportunity[]>;
};

function resolvedKeywords(source: DiscoverySource, context?: DiscoveryAdapterContext): string[] {
  if (context?.keywords) return context.keywords;
  return Array.isArray(source.config.keywords) ? source.config.keywords as string[] : [];
}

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

export const csvDiscoveryAdapter: DiscoveryAdapter = {
  kind: "CSV",
  async discover(source) {
    const records = Array.isArray(source.config.records) ? source.config.records : [];
    const capturedAt = new Date().toISOString();
    return records.flatMap((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
      const row = entry as Record<string, unknown>;
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const email = typeof row.email === "string" ? row.email.trim() : "";
      const phone = typeof row.phone === "string" ? row.phone.trim() : "";
      if (!name || (!email && !phone)) return [];
      const serviceIntent = typeof row.serviceIntent === "string" ? row.serviceIntent.trim() : "";
      const summary = typeof row.summary === "string" && row.summary.trim()
        ? row.summary.trim()
        : "User-provided CSV record. Buying intent has not been independently verified.";
      const intentText = `${serviceIntent} ${summary}`.toLowerCase();
      const intentTerms = ["enquiry", "inquiry", "interested", "consultation", "appointment", "book", "booking", "quote", "pricing", "request", "need"];
      const intentMatches = intentTerms.filter((term) => intentText.includes(term)).length;
      const intentScore = intentMatches > 0 ? Math.min(0.85, 0.55 + intentMatches * 0.08) : 0.2;
      const identityScore = email || phone ? 0.75 : 0.2;
      const score = Math.min(85, Math.round(25 + (serviceIntent ? 20 : 0) + intentScore * 35 + identityScore * 20));
      const sourceReference = typeof row.sourceReference === "string" ? row.sourceReference : `csv-row-${index + 1}`;
      return [{
        sourceReference,
        name,
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
        ...(typeof row.location === "string" && row.location ? { location: row.location } : {}),
        ...(serviceIntent ? { serviceIntent } : {}),
        summary,
        score,
        scoreExplanation: intentMatches
          ? `Rule-based score: service context and ${intentMatches} enquiry/booking keyword(s) were found in user-provided text. This is a heuristic, not verified buying intent.`
          : "Rule-based score: identity and service context are present, but no explicit enquiry or booking language was detected.",
        contactability: "UNKNOWN" as const,
        signals: [
          { type: "SERVICE_RELEVANCE" as const, score: serviceIntent ? 0.7 : 0.35, reason: serviceIntent ? "A service or requirement was supplied in the CSV." : "No service intent column value was supplied." },
          { type: "BUYING_INTENT" as const, score: intentScore, reason: intentMatches ? `Matched ${intentMatches} enquiry/booking keyword(s) in imported text.` : "No explicit enquiry or booking language was detected." },
          { type: "IDENTITY_CONFIDENCE" as const, score: identityScore, reason: "Name and contact field were provided by the workspace owner." },
          { type: "SOURCE_CONFIDENCE" as const, score: 0.65, reason: "User-provided CSV; source authenticity has not been independently verified." },
          { type: "CONTACTABILITY" as const, score: 0, reason: "Contact permission is unknown; a phone number or email does not establish consent." },
        ],
        evidence: [{ id: `csv-evidence-${index + 1}`, kind: "USER_PROVIDED" as const, summary: "User-provided CSV row; not independently verified.", capturedAt }],
      }];
    });
  },
};


export const findTenderDiscoveryAdapter: DiscoveryAdapter = {
  kind: "PUBLIC_WEB",
  async discover(source, context) {
    const lookbackDays = Number(source.config.lookbackDays ?? 7);
    const filters = {
      keywords: resolvedKeywords(source, context),
      cpvPrefixes: Array.isArray(source.config.cpvPrefixes) ? source.config.cpvPrefixes as string[] : [],
    };
    let nextUrl: URL | null = buildFindTenderQuery(new Date(), lookbackDays);
    const capturedAt = new Date().toISOString();
    const opportunities: DiscoveryAdapterOpportunity[] = [];
    const seen = new Set<string>();
    for (let page = 0; page < 3 && nextUrl; page += 1) {
      if (!isSafeFindTenderNextUrl(nextUrl.toString())) throw new Error("Find a Tender returned an unsafe pagination URL.");
      const response = await fetch(nextUrl, {
        headers: { Accept: "application/json", "User-Agent": "AtlasAI/1.0 (public procurement discovery)" },
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 429 || response.status === 503) {
        const retryAfter = response.headers.get("Retry-After");
        throw new Error(`Find a Tender rate limit/service response (${response.status}). Retry-After: ${retryAfter ?? "not supplied"}. No automatic retry was attempted.`);
      }
      if (response.status >= 300 && response.status < 400) throw new Error("Find a Tender redirected the request; redirects are not followed.");
      if (!response.ok) throw new Error(`Find a Tender request failed with HTTP ${response.status}.`);
      const body = await response.text();
      if (body.length > 5 * 1024 * 1024) throw new Error("Find a Tender response exceeded the 5 MB safety limit.");
      let payload: unknown;
      try { payload = JSON.parse(body); } catch { throw new Error("Find a Tender returned invalid JSON."); }
      for (const item of parseFindTenderReleases(payload, { capturedAt, filters })) {
        if (!seen.has(item.sourceReference)) { seen.add(item.sourceReference); opportunities.push(item as DiscoveryAdapterOpportunity); }
      }
      const next = (payload as { links?: { next?: unknown } } | null)?.links?.next;
      if (typeof next !== "string" || !next) { nextUrl = null; continue; }
      if (!isSafeFindTenderNextUrl(next)) throw new Error("Find a Tender returned a pagination link outside its official API endpoint.");
      nextUrl = new URL(next);
      if (page < 2) await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
    return opportunities;
  },
};

export const tedDiscoveryAdapter: DiscoveryAdapter = {
  kind: "PUBLIC_WEB",
  async discover(source, context) {
    const lookbackDays = Number(source.config.lookbackDays ?? 7);
    const filters = {
      keywords: resolvedKeywords(source, context),
      cpvPrefixes: Array.isArray(source.config.cpvPrefixes) ? source.config.cpvPrefixes as string[] : [],
    };
    return discoverTedNotices({ lookbackDays, filters });
  },
};

export const remotiveDiscoveryAdapter: DiscoveryAdapter = {
  kind: "PUBLIC_WEB",
  async discover(source, context) {
    const keywords = resolvedKeywords(source, context);
    return discoverRemotiveJobs({ filters: { keywords }, sharedCache: context?.sharedCache ?? null }) as Promise<DiscoveryAdapterOpportunity[]>;
  },
};

export const remoteOkDiscoveryAdapter: DiscoveryAdapter = {
  kind: "PUBLIC_WEB",
  async discover(source, context) {
    const keywords = resolvedKeywords(source, context);
    return discoverRemoteOkJobs({ filters: { keywords }, sharedCache: context?.sharedCache ?? null }) as Promise<DiscoveryAdapterOpportunity[]>;
  },
};

export function getDiscoveryAdapter(source: DiscoverySource): DiscoveryAdapter | null {
  if (source.kind === "MOCK") return mockDiscoveryAdapter;
  if (source.kind === "CSV") return csvDiscoveryAdapter;
  if (source.kind === "PUBLIC_WEB" && source.config.provider === "UK_FIND_TENDER") return findTenderDiscoveryAdapter;
  if (source.kind === "PUBLIC_WEB" && source.config.provider === "EU_TED") return tedDiscoveryAdapter;
  if (source.kind === "PUBLIC_WEB" && source.config.provider === "REMOTIVE") return remotiveDiscoveryAdapter;
  if (source.kind === "PUBLIC_WEB" && source.config.provider === "REMOTE_OK") return remoteOkDiscoveryAdapter;
  return null;
}
