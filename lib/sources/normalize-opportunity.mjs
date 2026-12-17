import { scoreOpportunity } from "./opportunity-intelligence.mjs";

function getEvidenceContext(item, source) {
  const evidence = Array.isArray(item.evidence) ? item.evidence : [];
  const first = evidence[0];
  if (!first) return {};
  if (first.kind === "INBOUND_EVENT") return { evidenceKind: "INBOUND_EVENT" };
  if (first.kind === "USER_PROVIDED") return { evidenceKind: "USER_PROVIDED" };
  if (first.kind === "API_RESULT") return { evidenceKind: "PUBLIC_SOURCE" };
  if (first.kind === "SOURCE_CONTENT" && source.kind === "MOCK") return { evidenceKind: "SYNTHETIC_DEMO" };
  if (first.kind === "SOURCE_CONTENT") return { evidenceKind: "PUBLIC_SOURCE" };
  return {};
}

export function normalizeDiscoveredOpportunity(item, source, options = {}) {
  const evidenceContext = getEvidenceContext(item, source);
  const sourceUrl = item.evidence?.find((entry) => typeof entry.sourceUrl === "string")?.sourceUrl;
  const intelligence = scoreOpportunity({
    summary: item.summary,
    serviceIntent: item.serviceIntent,
    email: item.email,
    phone: item.phone,
    sourceId: source.id,
    sourceReference: item.sourceReference,
    publishedAt: item.publishedAt,
    publishedAt: item.publishedAt,
    ...evidenceContext,
    ...(sourceUrl ? { sourceUrl } : {}),
  }, options);

  const breakdown = new Map(intelligence.scoreBreakdown.map((part) => [part.key, part]));
  const derivedSignals = [
    { type: "BUYING_INTENT", part: breakdown.get("intent") },
    { type: "RECENCY", part: breakdown.get("recency") },
    { type: "SOURCE_CONFIDENCE", part: breakdown.get("evidence") },
    { type: "IDENTITY_CONFIDENCE", part: breakdown.get("identity") },
    { type: "SERVICE_RELEVANCE", part: breakdown.get("specificity") },
  ].filter((entry) => entry.part).map(({ type, part }) => ({
    type,
    score: part.value,
    reason: part.reason,
  }));

  const replacedTypes = new Set(derivedSignals.map((signal) => signal.type));
  const signals = [
    ...(Array.isArray(item.signals) ? item.signals.filter((signal) => !replacedTypes.has(signal.type)) : []),
    ...derivedSignals,
  ];

  const isSynthetic = source.kind === "MOCK";
  const score = isSynthetic ? item.score : intelligence.score;
  const scoreExplanation = isSynthetic
    ? `Synthetic demo fixture only; this score is fixture metadata, not verified demand. Classification: ${intelligence.demandType}; intent: ${intelligence.intentType}.`
    : `Deterministic intelligence score: ${intelligence.score}/100. Demand: ${intelligence.demandType}; intent: ${intelligence.intentType}. ${intelligence.reasons.join(" ")}`;

  return { ...item, score, scoreExplanation, signals };
}
