import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDiscoveredOpportunity } from "../../lib/sources/normalize-opportunity.mjs";

const base = {
  sourceReference: "rfq-42",
  name: "Buyer",
  email: "buyer@example.org",
  serviceIntent: "Website design",
  summary: "Our business is seeking a website agency and needs a quote for a booking website.",
  score: 10,
  scoreExplanation: "Old adapter score",
  contactability: "UNKNOWN",
  signals: [{ type: "CONTACTABILITY", score: 0, reason: "Permission has not been verified." }],
  evidence: [{ id: "evidence-1", kind: "USER_PROVIDED", summary: "Imported by workspace owner.", capturedAt: "2026-12-17T00:00:00.000Z" }],
};

test("applies RE-1 classification and explainable scoring to user-provided discovery records", () => {
  const result = normalizeDiscoveredOpportunity(base, { id: "csv-source", kind: "CSV" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.ok(result.score > base.score);
  assert.match(result.scoreExplanation, /Demand: BUSINESS/);
  assert.match(result.scoreExplanation, /intent: QUOTE_REQUEST/);
  assert.equal(result.signals.find((signal) => signal.type === "SOURCE_CONFIDENCE").score, 0.55);
  assert.equal(result.signals.find((signal) => signal.type === "CONTACTABILITY").score, 0);
  assert.equal(result.contactability, "UNKNOWN");
});

test("does not treat CSV import time as publication time or fresh demand", () => {
  const result = normalizeDiscoveredOpportunity(base, { id: "csv-source", kind: "CSV" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.equal(result.signals.find((signal) => signal.type === "RECENCY").score, 0.2);
  assert.match(result.signals.find((signal) => signal.type === "RECENCY").reason, /unknown/);
});

test("keeps synthetic demo fixture scores but labels them as synthetic and unverified", () => {
  const fixture = { ...base, score: 88, summary: "Example consultation request.", evidence: [{ id: "demo-1", kind: "SOURCE_CONTENT", summary: "Synthetic fixture.", capturedAt: "2026-12-17T00:00:00.000Z" }] };
  const result = normalizeDiscoveredOpportunity(fixture, { id: "demo-source", kind: "MOCK" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.equal(result.score, 88);
  assert.match(result.scoreExplanation, /Synthetic demo fixture only/);
  assert.match(result.scoreExplanation, /not verified demand/);
  assert.equal(result.signals.find((signal) => signal.type === "SOURCE_CONFIDENCE").score, 0.1);
});

test("uses first-party evidence only when the adapter explicitly labels an inbound event", () => {
  const inbound = { ...base, evidence: [{ id: "inbound-1", kind: "INBOUND_EVENT", summary: "Website form submission.", capturedAt: "2026-12-17T00:00:00.000Z" }] };
  const result = normalizeDiscoveredOpportunity(inbound, { id: "website-source", kind: "PUBLIC_WEB" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.equal(result.signals.find((signal) => signal.type === "SOURCE_CONFIDENCE").score, 0.95);
});
