export const CUSTOMER_TYPES: readonly [
  "FREELANCER",
  "AGENCY",
  "MANUFACTURER",
  "SUPPLIER",
  "DISTRIBUTOR",
  "CONSULTANT",
  "STARTUP",
  "ESTABLISHED_BUSINESS",
  "OTHER"
];
export const CUSTOMER_TYPE_LABELS: Record<string, string>;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];
export type CustomerProfile = {
  version: 1;
  businessId: string;
  customerType: CustomerType;
  summary: string;
  offerings: string[];
  industries: string[];
  serviceAreas: string[];
  customerSegments: string[];
  portfolioUrls: string[];
  pricing: { minimum: number | null; maximum: number | null; currency: string };
  capacity: string;
  availability: string;
  idealCustomer: string;
  goals: string[];
  updatedAt: string | null;
};
export function normalizeList(value: unknown): string[];
export function createEmptyCustomerProfile(businessId?: string): CustomerProfile;
export function normalizeCustomerProfile(input?: Partial<CustomerProfile>, businessId?: string): CustomerProfile;
export function validateCustomerProfile(profile: CustomerProfile): { valid: boolean; errors: string[] };
export function getProfileCompleteness(profile: CustomerProfile): { completed: number; total: number; percentage: number };
