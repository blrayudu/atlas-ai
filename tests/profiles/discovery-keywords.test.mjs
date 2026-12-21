import assert from "node:assert/strict";
import test from "node:test";
import {
  deriveProfileDiscoveryKeywords,
  resolveDiscoveryKeywords,
} from "../../lib/profiles/discovery-keywords.mjs";

test("seeds keywords from offerings then industries, phrases plus tokens", () => {
  const keywords = deriveProfileDiscoveryKeywords({
    offerings: ["Video editing", "Motion graphics"],
    industries: ["Music"],
  });
  assert.deepEqual(keywords.slice(0, 3), ["video editing", "video", "editing"]);
  assert.ok(keywords.includes("motion graphics"));
  assert.ok(keywords.includes("motion"));
  assert.ok(keywords.includes("music"));
});

test("derivation is deterministic, deduped and capped", () => {
  const profile = {
    offerings: ["Video editing", "video editing", "Lyrical music videos"],
    industries: Array.from({ length: 20 }, (_, i) => `Industry ${i} sector`),
  };
  const first = deriveProfileDiscoveryKeywords(profile);
  assert.deepEqual(first, deriveProfileDiscoveryKeywords(profile));
  assert.equal(new Set(first).size, first.length);
  assert.ok(first.length <= 12);
});

test("empty or missing profile seeds nothing", () => {
  assert.deepEqual(deriveProfileDiscoveryKeywords(null), []);
  assert.deepEqual(deriveProfileDiscoveryKeywords({ offerings: [], industries: [] }), []);
  assert.deepEqual(resolveDiscoveryKeywords({ profile: null }), { keywords: [], origin: "none" });
});

test("explicit source keywords override profile seeding", () => {
  const resolved = resolveDiscoveryKeywords({
    configKeywords: ["  Premiere Pro ", "reels"],
    profile: { offerings: ["Video editing"], industries: [] },
  });
  assert.deepEqual(resolved, { keywords: ["Premiere Pro", "reels"], origin: "override" });
});

test("profile seeding applies when no override, opt-out disables it", () => {
  const profile = { offerings: ["Video editing"], industries: [] };
  assert.equal(resolveDiscoveryKeywords({ configKeywords: [], profile }).origin, "profile");
  assert.deepEqual(
    resolveDiscoveryKeywords({ configKeywords: [], profile, useProfileKeywords: false }),
    { keywords: [], origin: "none" },
  );
});
