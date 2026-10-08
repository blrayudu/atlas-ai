import { DEFAULT_BUSINESS_SETTINGS, type BusinessSettings } from "./types";

export const SETTINGS_STORAGE_KEY = "atlas-business-settings";

export function getBusinessSettings(): BusinessSettings {
  if (typeof window === "undefined") return DEFAULT_BUSINESS_SETTINGS;

  try {
    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return DEFAULT_BUSINESS_SETTINGS;
    return { ...DEFAULT_BUSINESS_SETTINGS, ...JSON.parse(stored) } as BusinessSettings;
  } catch {
    return DEFAULT_BUSINESS_SETTINGS;
  }
}

export function saveBusinessSettings(settings: BusinessSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function resetBusinessSettings(): BusinessSettings {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  }
  return DEFAULT_BUSINESS_SETTINGS;
}
