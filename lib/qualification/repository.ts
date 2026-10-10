import type { IdealCustomerProfile, QualificationPolicy } from "./types";

export type QualificationConfig = {
  businessId: string;
  profile: IdealCustomerProfile;
  policy: QualificationPolicy;
  updatedAt: string;
};

const STORAGE_KEY = "atlas-qualification-config";

function readAll(): QualificationConfig[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as QualificationConfig[];
  } catch {
    return [];
  }
}

function writeAll(configs: QualificationConfig[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
  }
}

export function getQualificationConfig(businessId: string) {
  return readAll().find((config) => config.businessId === businessId) ?? null;
}

export function saveQualificationConfig(config: QualificationConfig) {
  const configs = readAll().filter((item) => item.businessId !== config.businessId);
  configs.push({ ...config, updatedAt: new Date().toISOString() });
  writeAll(configs);
  return config;
}
