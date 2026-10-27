import type { SourcePerformance } from "@/lib/sources/performance";

export type SourceRecommendation = {
  sourceId: string;
  sourceName: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  type: "SCALE" | "IMPROVE_QUALITY" | "INVESTIGATE" | "PAUSE" | "PRIORITIZE";
  title: string;
  reason: string;
  metric: string;
};

export function buildSourceRecommendations(sources: SourcePerformance[]): SourceRecommendation[] {
  const recommendations: SourceRecommendation[] = [];
  for (const source of sources) {
    if (source.status === "ERROR") {
      recommendations.push({ sourceId: source.sourceId, sourceName: source.sourceName, priority: "HIGH", type: "INVESTIGATE", title: "Investigate source health", reason: "The source is in ERROR state, so new discovery should be reviewed before it is re-enabled.", metric: `${source.runCount} runs` });
      continue;
    }
    if (source.runCount === 0) {
      recommendations.push({ sourceId: source.sourceId, sourceName: source.sourceName, priority: source.enabled ? "MEDIUM" : "LOW", type: "INVESTIGATE", title: "Run this source to establish a baseline", reason: "There is not enough execution history to judge source quality or downstream value.", metric: "0 runs" });
      continue;
    }
    if (source.acceptanceRate < 30 && source.discovered >= 10) {
      recommendations.push({ sourceId: source.sourceId, sourceName: source.sourceName, priority: "HIGH", type: "IMPROVE_QUALITY", title: "Tighten source quality", reason: "Most discovered results are being rejected. Raise the minimum quality bar or review the provider query before increasing volume.", metric: `${source.acceptanceRate}% accepted` });
    }
    if (source.netRevenue > 0 && source.converted > 0 && source.revenuePerAccepted > 0) {
      recommendations.push({ sourceId: source.sourceId, sourceName: source.sourceName, priority: "HIGH", type: "PRIORITIZE", title: "Prioritize this source", reason: "This source has produced converted opportunities and realized net revenue. Favor it when allocating manual discovery attention.", metric: `${source.converted} converted · ${source.currency} ${source.netRevenue.toLocaleString("en-IN")}` });
    } else if (source.acceptanceRate >= 70 && source.accepted >= 5) {
      recommendations.push({ sourceId: source.sourceId, sourceName: source.sourceName, priority: "MEDIUM", type: "SCALE", title: "Consider increasing discovery volume", reason: "The source is consistently producing accepted opportunities. Expansion should remain within the existing run and provider guardrails.", metric: `${source.acceptanceRate}% accepted` });
    }
  }
  return recommendations.sort((a, b) => ({ HIGH: 0, MEDIUM: 1, LOW: 2 }[a.priority] - ({ HIGH: 0, MEDIUM: 1, LOW: 2 }[b.priority])));
}
