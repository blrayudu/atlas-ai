import type { DiscoveryAcquisitionPolicy } from "./policy";

export const DISCOVERY_SCHEDULE_STATUSES = ["ACTIVE", "PAUSED", "DISABLED"] as const;
export const DISCOVERY_SCHEDULE_FREQUENCIES = ["MANUAL", "HOURLY", "DAILY", "WEEKLY"] as const;
export type DiscoveryScheduleStatus = (typeof DISCOVERY_SCHEDULE_STATUSES)[number];
export type DiscoveryScheduleFrequency = (typeof DISCOVERY_SCHEDULE_FREQUENCIES)[number];

export type DiscoverySchedule = {
  id: string;
  businessId: string;
  name: string;
  status: DiscoveryScheduleStatus;
  frequency: DiscoveryScheduleFrequency;
  query?: string;
  policy: DiscoveryAcquisitionPolicy;
  nextRunAt?: string;
  lastRunAt?: string;
  lastRunStatus?: "COMPLETED" | "FAILED";
  runsToday: number;
  maxRunsPerDay?: number;
};

const STORAGE_KEY = "atlas-discovery-schedules";

function read(): DiscoverySchedule[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as DiscoverySchedule[]; } catch { return []; }
}

function write(items: DiscoverySchedule[]) {
  if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function saveDiscoverySchedule(schedule: DiscoverySchedule): DiscoverySchedule {
  const items = read().filter((item) => item.id !== schedule.id);
  items.push(schedule);
  write(items);
  return schedule;
}

export function getDiscoverySchedule(id: string): DiscoverySchedule | undefined {
  return read().find((item) => item.id === id);
}

export function listDiscoverySchedules(businessId: string): DiscoverySchedule[] {
  return read().filter((item) => item.businessId === businessId);
}

export function pauseDiscoverySchedule(id: string, businessId: string): DiscoverySchedule | undefined {
  const schedule = getDiscoverySchedule(id);
  if (!schedule || schedule.businessId !== businessId) return undefined;
  return saveDiscoverySchedule({ ...schedule, status: "PAUSED" });
}

export function disableDiscoverySchedule(id: string, businessId: string): DiscoverySchedule | undefined {
  const schedule = getDiscoverySchedule(id);
  if (!schedule || schedule.businessId !== businessId) return undefined;
  return saveDiscoverySchedule({ ...schedule, status: "DISABLED" });
}
