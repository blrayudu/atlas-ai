import type { EngagementPolicy, EngagementPreparation } from "./types";

export type { EngagementPreparation } from "./types";

const POLICY_KEY = "atlas.engagement.policy";
const PREPARED_KEY = "atlas.engagement.prepared";

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

export function getEngagementPolicy(businessId: string): EngagementPolicy | null {
  if (!canUseStorage()) return null;
  const raw = window.localStorage.getItem(`${POLICY_KEY}:${businessId}`);
  return raw ? (JSON.parse(raw) as EngagementPolicy) : null;
}

export function saveEngagementPolicy(businessId: string, policy: EngagementPolicy) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(`${POLICY_KEY}:${businessId}`, JSON.stringify(policy));
}

export function listPreparedEngagements(businessId: string): EngagementPreparation[] {
  if (!canUseStorage()) return [];
  const raw = window.localStorage.getItem(`${PREPARED_KEY}:${businessId}`);
  return raw ? (JSON.parse(raw) as EngagementPreparation[]) : [];
}

export function savePreparedEngagement(preparation: EngagementPreparation) {
  if (!canUseStorage()) return;
  const existing = listPreparedEngagements(preparation.businessId).filter((item) => item.opportunityId !== preparation.opportunityId);
  window.localStorage.setItem(`${PREPARED_KEY}:${preparation.businessId}`, JSON.stringify([preparation, ...existing]));
}
