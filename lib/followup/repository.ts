import type { FollowUpActionRecord, FollowUpPolicy } from "./types";

const POLICY_KEY = "atlas-followup-policies";
const RUN_KEY = "atlas-followup-actions";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(value));
}

export function listFollowUpPolicies(businessId: string) {
  return read<FollowUpPolicy>(POLICY_KEY).filter((policy) => policy.businessId === businessId);
}

export function saveFollowUpPolicy(policy: FollowUpPolicy) {
  const policies = read<FollowUpPolicy>(POLICY_KEY);
  const next = policies.filter((item) => item.id !== policy.id || item.businessId !== policy.businessId);
  next.push(policy);
  write(POLICY_KEY, next);
  return policy;
}

export function listFollowUpActions(businessId: string) {
  return read<FollowUpActionRecord>(RUN_KEY).filter((record) => record.businessId === businessId);
}

export function saveFollowUpActions(records: FollowUpActionRecord[]) {
  if (!records.length) return [];
  const existing = read<FollowUpActionRecord>(RUN_KEY);
  const keys = new Set(records.map((record) => record.id));
  const next = [...existing.filter((record) => !keys.has(record.id)), ...records];
  write(RUN_KEY, next);
  return records;
}
