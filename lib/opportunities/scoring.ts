import type { OpportunitySignal } from "./types";

const SIGNAL_WEIGHTS: Record<OpportunitySignal["type"], number> = {
  SERVICE_RELEVANCE: 0.2,
  GEOGRAPHIC_FIT: 0.1,
  CUSTOMER_FIT: 0.15,
  BUYING_INTENT: 0.25,
  RECENCY: 0.1,
  SOURCE_CONFIDENCE: 0.08,
  IDENTITY_CONFIDENCE: 0.07,
  CONTACTABILITY: 0.05,
};

export function scoreOpportunity(signals: OpportunitySignal[]) {
  if (signals.length === 0) {
    return { score: 0, explanation: "No opportunity signals are available yet." };
  }

  let weightedTotal = 0;
  let weightTotal = 0;

  for (const signal of signals) {
    const weight = SIGNAL_WEIGHTS[signal.type];
    weightedTotal += Math.max(0, Math.min(100, signal.score)) * weight;
    weightTotal += weight;
  }

  const score = weightTotal ? Math.round(weightedTotal / weightTotal) : 0;
  const strongest = [...signals]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((signal) => signal.reason);

  return {
    score,
    explanation:
      strongest.length > 0
        ? `Atlas selected this opportunity because ${strongest.join("; ")}.`
        : "Atlas does not yet have enough evidence to explain this opportunity.",
  };
}

export function getOpportunityPriority(score: number) {
  if (score >= 80) return "HIGH" as const;
  if (score >= 60) return "MEDIUM" as const;
  return "LOW" as const;
}
