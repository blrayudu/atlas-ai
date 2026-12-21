import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeCustomerProfile,
  validateCustomerProfile,
} from "../../lib/profiles/customer-profile.mjs";
import {
  customerProfileFromRow,
  customerProfileToRow,
} from "../../lib/profiles/profile-record.mjs";

const sample = () =>
  normalizeCustomerProfile(
    {
      customerType: "FREELANCER",
      summary: "Video editor and motion graphics designer.",
      offerings: ["Video editing", "Motion graphics"],
      industries: ["Music"],
      serviceAreas: ["Remote", "India"],
      customerSegments: ["Creators"],
      portfolioUrls: ["https://example.com/work"],
      goals: ["Find recurring clients"],
      pricing: { minimum: 5000, maximum: 50000, currency: "inr" },
      capacity: "3 projects per month",
      availability: "Available immediately",
      idealCustomer: "Music artists and labels",
    },
    "business-1",
  );

test("maps a profile to a customer_profiles row", () => {
  const row = customerProfileToRow(sample());
  assert.equal(row.business_id, "business-1");
  assert.equal(row.version, 1);
  assert.equal(row.customer_type, "FREELANCER");
  assert.deepEqual(row.service_areas, ["Remote", "India"]);
  assert.equal(row.pricing_min, 5000);
  assert.equal(row.pricing_max, 50000);
  assert.equal(row.pricing_currency, "INR");
  assert.equal(row.ideal_customer, "Music artists and labels");
});

test("round-trips profile -> row -> profile", () => {
  const profile = sample();
  const restored = customerProfileFromRow(
    { ...customerProfileToRow(profile), updated_at: "2026-12-21T00:00:00.000Z" },
    "business-1",
  );
  assert.deepEqual({ ...restored, updatedAt: null }, { ...profile, updatedAt: null });
  assert.equal(restored.updatedAt, "2026-12-21T00:00:00.000Z");
  assert.equal(validateCustomerProfile(restored).valid, true);
});

test("server business id wins over a client-supplied row business id", () => {
  const row = customerProfileToRow(sample());
  const restored = customerProfileFromRow(
    { ...row, business_id: "someone-else" },
    "business-1",
  );
  assert.equal(restored.businessId, "business-1");
});

test("handles missing row and numeric strings from Postgres numeric columns", () => {
  const empty = customerProfileFromRow(null, "business-1");
  assert.equal(empty.businessId, "business-1");
  assert.equal(empty.customerType, "OTHER");

  const restored = customerProfileFromRow(
    { business_id: "business-1", pricing_min: "5000.00", pricing_max: null },
    "business-1",
  );
  assert.equal(restored.pricing.minimum, 5000);
  assert.equal(restored.pricing.maximum, null);
});

test("does not invent currency or pricing for an empty profile", () => {
  const row = customerProfileToRow(normalizeCustomerProfile({}, "business-1"));
  assert.equal(row.pricing_currency, "");
  assert.equal(row.pricing_min, null);
  assert.equal(row.pricing_max, null);
});
