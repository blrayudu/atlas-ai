const BUSINESS_MARKERS = [
  /\b(for|on behalf of) (my|our|the) (business|company|team|organization)\b/,
  /\b(business owner|small business|enterprise|procurement|supplier|vendor|wholesale|tender|rfp|rfq)\b/,
  /\b(our business|our clinic|our agency|our company|our office)\b/,
];
const CONSUMER_MARKERS = [
  /\b(for myself|for my family|for my home|personal use|household|my child|my kids)\b/,
  /\b(individual customer|personal purchase|consumer)\b/,
];
const INTENT_PATTERNS = [
  ["PROCUREMENT", /\b(rfp|rfq|tender|procurement|request for proposal|request for quotation)\b/],
  ["QUOTE_REQUEST", /\b(quote|quotation|estimate|pricing|price proposal|cost breakdown)\b/],
  ["BOOKING_REQUEST", /\b(book|booking|schedule|appointment|reserve|reservation)\b/],
  ["SERVICE_REQUEST", /\b(looking for|need|require|seeking|hiring|recommend a|requesting)\b/],
  ["PRODUCT_INTEREST", /\b(interested in|want to buy|looking to buy|purchase)\b/],
];

export function normalizeOpportunityText(value) {
  return typeof value === "string"
    ? value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ")
    : "";
}

function hasAny(text, patterns) {
  return patterns.some((pattern) => pattern.test(text));
}

export function classifyDemand(input = {}) {
  const text = normalizeOpportunityText([input.title, input.summary, input.description, input.serviceIntent].filter(Boolean).join(" "));
  const business = hasAny(text, BUSINESS_MARKERS);
  const consumer = hasAny(text, CONSUMER_MARKERS);
  const demandType = business === consumer ? "UNKNOWN" : business ? "BUSINESS" : "CONSUMER";
  let intentType = "UNSPECIFIED";
  for (const [type, pattern] of INTENT_PATTERNS) {
    if (pattern.test(text)) {
      intentType = type;
      break;
    }
  }
  return {
    demandType,
    intentType,
    classificationConfidence: demandType === "UNKNOWN" ? 0.25 : 0.75,
    intentConfidence: intentType === "UNSPECIFIED" ? 0.15 : intentType === "PROCUREMENT" ? 0.95 : 0.8,
    reasons: [
      demandType === "UNKNOWN"
        ? "No unambiguous consumer or business context was found; classification is left unknown."
        : demandType === "BUSINESS"
          ? "Explicit business or procurement context was found."
          : "Explicit personal, household, or consumer context was found.",
      intentType === "UNSPECIFIED"
        ? "No explicit request, quote, booking, procurement, or purchase-intent phrase was found."
        : `Matched an explicit ${intentType.toLowerCase().replaceAll("_", " ")} phrase.`,
    ],
  };
}

export function assessEvidence(input = {}) {
  const kind = input.evidenceKind;
  const hasSourceUrl = typeof input.sourceUrl === "string" && /^https?:\/\//i.test(input.sourceUrl);
  if (kind === "SYNTHETIC_DEMO") {\n    return { quality: "SYNTHETIC_DEMO", confidence: 0.1, reason: "Synthetic development fixture; it is not real-world demand or evidence." };\n  }\n  if (kind === "INBOUND_EVENT") {
    return { quality: "FIRST_PARTY_INBOUND", confidence: 0.95, reason: "Recorded as a first-party inbound event." };
  }
  if (kind === "USER_PROVIDED") {
    return { quality: "USER_PROVIDED_UNVERIFIED", confidence: 0.55, reason: "Provided by the workspace owner; origin and intent have not been independently verified." };
  }
  if (kind === "PUBLIC_SOURCE" && hasSourceUrl) {
    return { quality: "LINKED_PUBLIC_SOURCE_UNVERIFIED", confidence: 0.65, reason: "A public source URL is attached; source content and reuse permissions still require review." };
  }
  if (kind === "PUBLIC_SOURCE") {
    return { quality: "PUBLIC_SOURCE_WITHOUT_LINK", confidence: 0.25, reason: "Public-source evidence has no source URL for review." };
  }
  return { quality: "INSUFFICIENT", confidence: 0.1, reason: "No recognized evidence type was supplied." };
}

function recencyScore(publishedAt, now) {
  if (!publishedAt) return { score: 0.2, reason: "Publication time is unknown." };
  const published = Date.parse(publishedAt);
  const current = Date.parse(now);
  if (!Number.isFinite(published) || !Number.isFinite(current) || published > current + 5 * 60_000) {
    return { score: 0.1, reason: "Publication time is invalid or in the future." };
  }
  const ageDays = Math.max(0, (current - published) / 86_400_000);
  const score = ageDays <= 1 ? 1 : ageDays <= 7 ? 0.85 : ageDays <= 30 ? 0.6 : ageDays <= 90 ? 0.35 : 0.1;
  return { score, reason: `Publication age: ${Math.floor(ageDays)} day(s).` };
}

export function scoreOpportunity(input = {}, options = {}) {
  const now = options.now ?? new Date().toISOString();
  const classification = classifyDemand(input);
  const evidence = assessEvidence(input);
  const intent = classification.intentConfidence;
  const recency = recencyScore(input.publishedAt, now);
  const identity = input.email || input.phone || input.sourceReference ? 0.75 : 0.2;
  const detailText = normalizeOpportunityText([input.title, input.summary, input.description, input.serviceIntent].filter(Boolean).join(" "));
  const specificity = detailText.length >= 80 ? 1 : detailText.length >= 30 ? 0.7 : detailText.length > 0 ? 0.4 : 0.1;
  const components = [
    { key: "intent", weight: 35, value: intent, reason: classification.reasons[1] },
    { key: "recency", weight: 20, value: recency.score, reason: recency.reason },
    { key: "evidence", weight: 20, value: evidence.confidence, reason: evidence.reason },
    { key: "identity", weight: 15, value: identity, reason: identity >= 0.7 ? "A source reference or contact identifier is present." : "No stable identity field is present." },
    { key: "specificity", weight: 10, value: specificity, reason: specificity >= 0.7 ? "The request contains useful descriptive detail." : "The request contains limited descriptive detail." },
  ];
  const score = Math.round(components.reduce((total, item) => total + item.weight * item.value, 0));
  return {
    score: Math.max(0, Math.min(100, score)),
    demandType: classification.demandType,
    intentType: classification.intentType,
    evidenceQuality: evidence.quality,
    classificationConfidence: classification.classificationConfidence,
    intentConfidence: classification.intentConfidence,
    scoreBreakdown: components.map(({ key, weight, value, reason }) => ({ key, weight, value: Number(value.toFixed(2)), points: Math.round(weight * value), reason })),
    reasons: [...classification.reasons, evidence.reason, recency.reason],
    limitations: [
      "This deterministic score is a triage aid, not proof of buying intent or lead quality.",
      "A public URL does not by itself establish accuracy, permission to reuse, or permission to contact.",
      "Unknown country, currency, and location are never inferred from language or names.",
    ],
  };
}

export function buildOpportunityIdentityKeys(input = {}) {
  const keys = [];
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.replace(/\D/g, "") : "";
  const sourceId = typeof input.sourceId === "string" ? input.sourceId.trim() : "";
  const sourceReference = typeof input.sourceReference === "string" ? normalizeOpportunityText(input.sourceReference) : "";
  if (email) keys.push(`email:${email}`);
  if (phone.length >= 7) keys.push(`phone:${phone}`);
  if (sourceId && sourceReference) keys.push(`source:${sourceId}:${sourceReference}`);
  return [...new Set(keys)].sort();
}

export function findPotentialDuplicate(candidate, existing = []) {
  const keys = new Set(buildOpportunityIdentityKeys(candidate));
  if (!keys.size) return { duplicate: false, matchedBy: [] };
  for (const item of existing) {
    const matchedBy = buildOpportunityIdentityKeys(item).filter((key) => keys.has(key));
    if (matchedBy.length) return { duplicate: true, matchedBy };
  }
  return { duplicate: false, matchedBy: [] };
}
