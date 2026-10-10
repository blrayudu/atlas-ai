import type { DiscoveryRun, DiscoveryRunStatus } from "./types";

const STORAGE_KEY = "atlas-discovery-runs";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readAll(): DiscoveryRun[] {
  if (!canUseStorage()) return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DiscoveryRun[]) : [];
  } catch {
    return [];
  }
}

function writeAll(runs: DiscoveryRun[]) {
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
  }
}

export function getDiscoveryRuns(businessId: string) {
  return readAll()
    .filter((run) => run.businessId === businessId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function getDiscoveryRun(id: string, businessId: string) {
  return getDiscoveryRuns(businessId).find((run) => run.id === id) ?? null;
}

export function saveDiscoveryRun(run: DiscoveryRun) {
  const runs = readAll();
  const index = runs.findIndex(
    (existing) => existing.id === run.id && existing.businessId === run.businessId,
  );

  if (index === -1) runs.push(run);
  else runs[index] = run;

  writeAll(runs);
  return run;
}

export function updateDiscoveryRunStatus(
  id: string,
  businessId: string,
  status: DiscoveryRunStatus,
  patch: Partial<Pick<DiscoveryRun, "completedAt" | "stats" | "error">> = {},
) {
  const run = getDiscoveryRun(id, businessId);
  if (!run) return null;

  return saveDiscoveryRun({
    ...run,
    ...patch,
    status,
  });
}

export function clearDiscoveryRuns() {
  if (canUseStorage()) window.localStorage.removeItem(STORAGE_KEY);
}
