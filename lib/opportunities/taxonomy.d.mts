export const OPPORTUNITY_KINDS: readonly [
  "PROJECT_CONTRACT",
  "PROCUREMENT_TENDER",
  "OUTSOURCING_NEED",
  "SUPPLIER_REQUEST",
  "DISTRIBUTION_PARTNERSHIP",
  "BUSINESS_PARTNERSHIP",
  "EXPANSION_SIGNAL",
  "EMERGING_DEMAND",
  "UNKNOWN"
];
export const OPPORTUNITY_KIND_LABELS: Record<string, string>;
export type OpportunityKind = (typeof OPPORTUNITY_KINDS)[number];
export function classifyOpportunityKind(input?: {
  title?: string;
  summary?: string;
  description?: string;
  serviceIntent?: string;
}): { kind: OpportunityKind; reason: string };
