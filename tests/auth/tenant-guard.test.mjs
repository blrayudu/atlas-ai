import assert from "node:assert/strict";
import test from "node:test";
import {
  isBusinessOwnedBy,
  resolveTenantBusiness,
} from "../../lib/auth/tenant-guard.mjs";

// Unit tests for the pure tenant guards only. Real RLS behaviour needs a
// Supabase project with two users and is NOT faked here.

const mine = { id: "b1", owner_id: "user-1", created_at: "2026-01-02T00:00:00Z" };
const alsoMine = { id: "b2", owner_id: "user-1", created_at: "2026-01-01T00:00:00Z" };
const theirs = { id: "b3", owner_id: "user-2", created_at: "2025-12-31T00:00:00Z" };

test("isBusinessOwnedBy only accepts the exact owner", () => {
  assert.equal(isBusinessOwnedBy(mine, "user-1"), true);
  assert.equal(isBusinessOwnedBy(mine, "user-2"), false);
  assert.equal(isBusinessOwnedBy(mine, ""), false);
  assert.equal(isBusinessOwnedBy(mine, null), false);
  assert.equal(isBusinessOwnedBy(null, "user-1"), false);
  assert.equal(isBusinessOwnedBy({}, "user-1"), false);
});

test("resolveTenantBusiness never returns another tenant's business", () => {
  assert.equal(resolveTenantBusiness([theirs], "user-1"), null);
  assert.equal(resolveTenantBusiness([theirs, mine], "user-1")?.id, "b1");
});

test("resolveTenantBusiness picks the earliest owned business", () => {
  assert.equal(resolveTenantBusiness([mine, alsoMine, theirs], "user-1")?.id, "b2");
});

test("resolveTenantBusiness handles empty/invalid input", () => {
  assert.equal(resolveTenantBusiness([], "user-1"), null);
  assert.equal(resolveTenantBusiness(null, "user-1"), null);
  assert.equal(resolveTenantBusiness([mine], ""), null);
  assert.equal(resolveTenantBusiness([mine], undefined), null);
});
