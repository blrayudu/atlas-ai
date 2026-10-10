import type { AttributionRecord, RevenueEvent } from "./types";

const EVENTS_KEY = "atlas-revenue-events";
const ATTRIBUTION_KEY = "atlas-revenue-attribution";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(value));
}

export function listRevenueEvents(businessId: string): RevenueEvent[] {
  return read<RevenueEvent>(EVENTS_KEY).filter((event) => event.businessId === businessId);
}

export function saveRevenueEvent(event: RevenueEvent): RevenueEvent {
  const events = read<RevenueEvent>(EVENTS_KEY);
  const next = [...events.filter((item) => item.id !== event.id), event];
  write(EVENTS_KEY, next);
  return event;
}

export function listAttributionRecords(businessId: string): AttributionRecord[] {
  return read<AttributionRecord>(ATTRIBUTION_KEY).filter((record) => record.businessId === businessId);
}

export function saveAttributionRecords(records: AttributionRecord[]): AttributionRecord[] {
  if (records.length === 0) return records;
  const existing = read<AttributionRecord>(ATTRIBUTION_KEY);
  const ids = new Set(records.map((record) => record.id));
  const next = [...existing.filter((record) => !ids.has(record.id)), ...records];
  write(ATTRIBUTION_KEY, next);
  return records;
}

export function clearRevenuePrototypeData(businessId: string) {
  write(EVENTS_KEY, read<RevenueEvent>(EVENTS_KEY).filter((event) => event.businessId !== businessId));
  write(ATTRIBUTION_KEY, read<AttributionRecord>(ATTRIBUTION_KEY).filter((record) => record.businessId !== businessId));
}