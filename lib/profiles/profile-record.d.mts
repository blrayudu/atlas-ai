import type { CustomerProfile } from "./customer-profile.mjs";

export type CustomerProfileRow = {
  business_id: string;
  version: 1;
  customer_type: string;
  summary: string;
  offerings: string[];
  industries: string[];
  service_areas: string[];
  customer_segments: string[];
  portfolio_urls: string[];
  goals: string[];
  pricing_min: number | null;
  pricing_max: number | null;
  pricing_currency: string;
  capacity: string;
  availability: string;
  ideal_customer: string;
  created_at?: string;
  updated_at?: string;
};

export function customerProfileToRow(profile: CustomerProfile): CustomerProfileRow;
export function customerProfileFromRow(
  row: Partial<CustomerProfileRow> | null | undefined,
  businessId?: string,
): CustomerProfile;
