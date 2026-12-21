export const OPPORTUNITY_KINDS = [
  "PROJECT_CONTRACT",
  "PROCUREMENT_TENDER",
  "OUTSOURCING_NEED",
  "SUPPLIER_REQUEST",
  "DISTRIBUTION_PARTNERSHIP",
  "BUSINESS_PARTNERSHIP",
  "EXPANSION_SIGNAL",
  "EMERGING_DEMAND",
  "UNKNOWN",
];

export const OPPORTUNITY_KIND_LABELS = {
  PROJECT_CONTRACT: "Project or contract",
  PROCUREMENT_TENDER: "Procurement or tender",
  OUTSOURCING_NEED: "Outsourcing requirement",
  SUPPLIER_REQUEST: "Supplier or vendor request",
  DISTRIBUTION_PARTNERSHIP: "Distribution opportunity",
  BUSINESS_PARTNERSHIP: "Business partnership",
  EXPANSION_SIGNAL: "Business expansion signal",
  EMERGING_DEMAND: "Emerging demand signal",
  UNKNOWN: "Unclassified opportunity",
};

const RULES = [
  ["PROCUREMENT_TENDER", /\b(rfp|rfq|tender|procurement|invitation to bid|request for proposal)\b/i],
  ["DISTRIBUTION_PARTNERSHIP", /\b(seeking|looking for|appoint)\b.{0,60}\b(distributor|distribution partner|reseller)\b/i],
  ["SUPPLIER_REQUEST", /\b(seeking|looking for|requesting|need)\b.{0,60}\b(supplier|vendor|manufacturer)\b/i],
  ["BUSINESS_PARTNERSHIP", /\b(joint venture|strategic partner|business partnership|seeking partners)\b/i],
  ["OUTSOURCING_NEED", /\b(outsourc\w*|external team|contractors?|third.party providers?|managed services?)\b/i],
  ["PROJECT_CONTRACT", /\b(project|freelance|contract work|hire a|hiring a|service provider)\b/i],
  ["EXPANSION_SIGNAL", /\b(expand(?:ing)?|new branch|new location|enter(?:ing)? a new market|market expansion)\b/i],
  ["EMERGING_DEMAND", /\b(increasing demand|growing demand|unmet need|rising demand)\b/i],
];

export function classifyOpportunityKind(input = {}) {
  const text = [input.title, input.summary, input.description, input.serviceIntent]
    .filter((value) => typeof value === "string")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return { kind: "UNKNOWN", reason: "No requirement text was provided." };

  for (const [kind, pattern] of RULES) {
    if (pattern.test(text)) {
      return {
        kind,
        reason: `Explicit wording matched the ${OPPORTUNITY_KIND_LABELS[kind].toLowerCase()} category.`,
      };
    }
  }

  return {
    kind: "UNKNOWN",
    reason: "The available text does not clearly identify an opportunity category.",
  };
}
