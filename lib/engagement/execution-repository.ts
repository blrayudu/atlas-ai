import type { EngagementExecutionResult } from "./execution";

const EXECUTIONS_KEY = "atlas.engagement.executions";

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

function key(businessId: string) {
  return `${EXECUTIONS_KEY}:${businessId}`;
}

export function listEngagementExecutions(businessId: string): EngagementExecutionResult[] {
  if (!canUseStorage()) return [];
  const raw = window.localStorage.getItem(key(businessId));
  return raw ? (JSON.parse(raw) as EngagementExecutionResult[]) : [];
}

export function recordEngagementExecution(result: EngagementExecutionResult): EngagementExecutionResult {
  if (!canUseStorage()) return result;

  const existing = listEngagementExecutions(result.businessId);
  const duplicate = existing.find((item) => item.actionId === result.actionId);
  if (duplicate) return duplicate;

  window.localStorage.setItem(key(result.businessId), JSON.stringify([result, ...existing]));
  return result;
}
