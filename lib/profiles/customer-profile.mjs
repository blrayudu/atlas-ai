export const CUSTOMER_TYPES = [
  "FREELANCER",
  "AGENCY",
  "MANUFACTURER",
  "SUPPLIER",
  "DISTRIBUTOR",
  "CONSULTANT",
  "STARTUP",
  "ESTABLISHED_BUSINESS",
  "OTHER",
];

export const CUSTOMER_TYPE_LABELS = {
  FREELANCER: "Freelancer / independent professional",
  AGENCY: "Agency / service company",
  MANUFACTURER: "Manufacturer",
  SUPPLIER: "Supplier",
  DISTRIBUTOR: "Distributor",
  CONSULTANT: "Consultant",
  STARTUP: "Startup",
  ESTABLISHED_BUSINESS: "Established business",
  OTHER: "Other",
};

const MAX_ITEMS = 30;
const MAX_ITEM_LENGTH = 120;

function cleanText(value, maxLength = 1000) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function normalizeList(value) {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[\n,;]+/)
      : [];

  return [...new Set(raw
    .filter((item) => typeof item === "string")
    .map((item) => item.trim().slice(0, MAX_ITEM_LENGTH))
    .filter(Boolean))].slice(0, MAX_ITEMS);
}

export function createEmptyCustomerProfile(businessId = "") {
  return {
    version: 1,
    businessId: cleanText(businessId, 120),
    customerType: "OTHER",
    summary: "",
    offerings: [],
    industries: [],
    serviceAreas: [],
    customerSegments: [],
    portfolioUrls: [],
    pricing: { minimum: null, maximum: null, currency: "" },
    capacity: "",
    availability: "",
    idealCustomer: "",
    goals: [],
    updatedAt: null,
  };
}

export function normalizeCustomerProfile(input = {}, businessId = "") {
  const base = createEmptyCustomerProfile(businessId);
  const candidateType = CUSTOMER_TYPES.includes(input.customerType)
    ? input.customerType
    : base.customerType;
  const pricing = input.pricing && typeof input.pricing === "object" ? input.pricing : {};

  const numberOrNull = (value) => {
    if (value === "" || value === null || value === undefined) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  return {
    ...base,
    customerType: candidateType,
    summary: cleanText(input.summary, 2000),
    offerings: normalizeList(input.offerings),
    industries: normalizeList(input.industries),
    serviceAreas: normalizeList(input.serviceAreas),
    customerSegments: normalizeList(input.customerSegments),
    portfolioUrls: normalizeList(input.portfolioUrls).filter((url) => /^https?:\/\//i.test(url)),
    pricing: {
      minimum: numberOrNull(pricing.minimum),
      maximum: numberOrNull(pricing.maximum),
      // Preserve the supplied value so validation can reject malformed currency codes.
      currency: cleanText(pricing.currency, 12).toUpperCase(),
    },
    capacity: cleanText(input.capacity, 500),
    availability: cleanText(input.availability, 300),
    idealCustomer: cleanText(input.idealCustomer, 1000),
    goals: normalizeList(input.goals),
    businessId: cleanText(businessId || input.businessId, 120),
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : null,
  };
}

export function validateCustomerProfile(profile) {
  const errors = [];
  const { pricing } = profile;

  if (!CUSTOMER_TYPES.includes(profile.customerType)) errors.push("Choose a valid customer type.");
  if (pricing.currency && !/^[A-Z]{3}$/.test(pricing.currency)) {
    errors.push("Currency must be an explicit three-letter code, such as INR, USD or GBP.");
  }
  if (pricing.minimum !== null && pricing.maximum !== null && pricing.maximum < pricing.minimum) {
    errors.push("Maximum budget must be greater than or equal to minimum budget.");
  }
  for (const url of profile.portfolioUrls) {
    if (!/^https?:\/\//i.test(url)) errors.push("Portfolio links must use http:// or https://.");
  }

  return { valid: errors.length === 0, errors };
}

export function getProfileCompleteness(profile) {
  const checks = [
    Boolean(profile.businessId),
    profile.customerType !== "OTHER",
    profile.summary.length >= 20,
    profile.offerings.length > 0,
    profile.serviceAreas.length > 0,
    Boolean(profile.pricing.currency || profile.pricing.minimum !== null || profile.pricing.maximum !== null),
    Boolean(profile.capacity || profile.availability),
    Boolean(profile.idealCustomer),
    profile.goals.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    percentage: Math.round((completed / checks.length) * 100),
  };
}
