import assert from "node:assert/strict";
import test from "node:test";
import {
  buildOnboardingProfile,
  parseProfileRequestBody,
} from "../../lib/profiles/profile-request.mjs";

test("server business id always wins over a client-supplied businessId", () => {
  const { profile, errors } = parseProfileRequestBody(
    { profile: { businessId: "someone-elses-business", customerType: "FREELANCER" } },
    "my-business",
  );
  assert.deepEqual(errors, []);
  assert.equal(profile.businessId, "my-business");
});

test("accepts a bare profile body as well as { profile }", () => {
  const { profile } = parseProfileRequestBody({ customerType: "AGENCY" }, "b1");
  assert.equal(profile.customerType, "AGENCY");
  assert.equal(profile.businessId, "b1");
});

test("rejects non-object bodies and profiles", () => {
  for (const body of [null, "x", 42, [], { profile: "x" }, { profile: [] }]) {
    const { profile, errors } = parseProfileRequestBody(body, "b1");
    assert.equal(profile, null);
    assert.ok(errors.length > 0);
  }
});

test("validation errors surface instead of storing bad data", () => {
  const badCurrency = parseProfileRequestBody(
    { profile: { pricing: { currency: "rupees" } } },
    "b1",
  );
  assert.equal(badCurrency.profile, null);
  assert.match(badCurrency.errors.join(" "), /three-letter/);

  const badRange = parseProfileRequestBody(
    { profile: { pricing: { minimum: 500, maximum: 100, currency: "INR" } } },
    "b1",
  );
  assert.equal(badRange.profile, null);
  assert.match(badRange.errors.join(" "), /Maximum/);
});

test("onboarding seed invents nothing beyond known workspace facts", () => {
  const seeded = buildOnboardingProfile({ id: "b1", industry: "Media" });
  assert.equal(seeded.businessId, "b1");
  assert.deepEqual(seeded.industries, ["Media"]);
  assert.equal(seeded.customerType, "OTHER");
  assert.deepEqual(seeded.offerings, []);
  assert.equal(seeded.pricing.currency, "");
  assert.equal(seeded.pricing.minimum, null);

  const bare = buildOnboardingProfile({ id: "b2", industry: null });
  assert.deepEqual(bare.industries, []);
  assert.equal(buildOnboardingProfile(null).businessId, "");
});
