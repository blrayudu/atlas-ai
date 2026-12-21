import assert from "node:assert/strict";
import test from "node:test";
import {
  createEmptyCustomerProfile,
  getProfileCompleteness,
  normalizeCustomerProfile,
  validateCustomerProfile,
} from "../../lib/profiles/customer-profile.mjs";

test("normalizes a freelancer profile without inferring geography or currency", () => {
  const profile = normalizeCustomerProfile({
    customerType: "FREELANCER",
    summary: "Independent video editor for commercial and social content.",
    offerings: "Video editing, Motion graphics",
    serviceAreas: "Remote, India",
  }, "workspace-1");

  assert.equal(profile.businessId, "workspace-1");
  assert.equal(profile.customerType, "FREELANCER");
  assert.deepEqual(profile.offerings, ["Video editing", "Motion graphics"]);
  assert.equal(profile.pricing.currency, "");
  assert.equal(profile.pricing.minimum, null);
});

test("normalizes duplicate list entries and rejects unsafe portfolio protocols", () => {
  const profile = normalizeCustomerProfile({
    offerings: ["Editing", " Editing ", "Design"],
    portfolioUrls: ["javascript:alert(1)", "https://example.com/work"],
  }, "workspace-1");

  assert.deepEqual(profile.offerings, ["Editing", "Design"]);
  assert.deepEqual(profile.portfolioUrls, ["https://example.com/work"]);
});

test("requires explicit ISO-style currency and valid pricing range", () => {
  const profile = normalizeCustomerProfile({
    pricing: { minimum: 100, maximum: 50, currency: "rupees" },
  }, "workspace-1");

  const result = validateCustomerProfile(profile);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("three-letter")));
  assert.ok(result.errors.some((error) => error.includes("greater than or equal")));
});

test("does not mark an empty profile complete", () => {
  const profile = createEmptyCustomerProfile("workspace-1");
  const completeness = getProfileCompleteness(profile);
  assert.equal(completeness.percentage, 11);
  assert.equal(completeness.completed, 1);
});

test("caps list sizes and text lengths", () => {
  const profile = normalizeCustomerProfile({
    offerings: Array.from({ length: 40 }, (_, index) => `Service ${index}`),
    summary: "x".repeat(3000),
  }, "workspace-1");

  assert.equal(profile.offerings.length, 30);
  assert.equal(profile.summary.length, 2000);
});
