export type NormalizableDiscoveryOpportunity = {
  summary: string;
  serviceIntent?: string;
  email?: string;
  phone?: string;
  sourceReference: string;
  score: number;
  scoreExplanation: string;
  signals: Array<{ type: string; score: number; reason: string }>;
  evidence: Array<{ kind: string; sourceUrl?: string; summary: string; capturedAt: string }>;
};
export function normalizeDiscoveredOpportunity<T extends NormalizableDiscoveryOpportunity>(
  item: T,
  source: { id: string; kind: string },
  options?: { now?: string },
): T;
