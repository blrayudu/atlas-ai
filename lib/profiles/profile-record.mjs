import {
  createEmptyCustomerProfile,
  normalizeCustomerProfile,
} from "./customer-profile.mjs";

/**
 * Pure mapping between the domain CustomerProfile and the
 * public.customer_profiles row shape. Kept dependency-free so it can be
 * unit-tested with node --test and reused by the server repository.
 */

export function customerProfileToRow(profile) {
  const normalized = normalizeCustomerProfile(profile, profile?.businessId);
  return {
    business_id: normalized.businessId,
    version: 1,
    customer_type: normalized.customerType,
    summary: normalized.summary,
    offerings: normalized.offerings,
    industries: normalized.industries,
    service_areas: normalized.serviceAreas,
    customer_segments: normalized.customerSegments,
    portfolio_urls: normalized.portfolioUrls,
    goals: normalized.goals,
    pricing_min: normalized.pricing.minimum,
    pricing_max: normalized.pricing.maximum,
    pricing_currency: normalized.pricing.currency,
    capacity: normalized.capacity,
    availability: normalized.availability,
    ideal_customer: normalized.idealCustomer,
  };
}

export function customerProfileFromRow(row, businessId = "") {
  if (!row || typeof row !== "object") {
    return createEmptyCustomerProfile(businessId);
  }
  const numberOrNull = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };
  return normalizeCustomerProfile(
    {
      customerType: row.customer_type,
      summary: row.summary,
      offerings: row.offerings,
      industries: row.industries,
      serviceAreas: row.service_areas,
      customerSegments: row.customer_segments,
      portfolioUrls: row.portfolio_urls,
      goals: row.goals,
      pricing: {
        minimum: numberOrNull(row.pricing_min),
        maximum: numberOrNull(row.pricing_max),
        currency: row.pricing_currency ?? "",
      },
      capacity: row.capacity,
      availability: row.availability,
      idealCustomer: row.ideal_customer,
      updatedAt: typeof row.updated_at === "string" ? row.updated_at : null,
    },
    businessId || row.business_id || "",
  );
}
