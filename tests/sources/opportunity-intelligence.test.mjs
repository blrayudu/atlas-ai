import assert from "node:assert/strict";
import test from "node:test";
import {
  assessEvidence,
  buildOpportunityIdentityKeys,
  classifyDemand,
  findPotentialDuplicate,
  normalizeOpportunityText,
  scoreOpportunity,
} from "../../lib/sources/opportunity-intelligence.mjs";

test("classifies explicit business demand without guessing from a company-like name", () => {
  const result = classifyDemand({ summary: "Our clinic is seeking a website agency and needs a quote." });
  assert.equal(result.demandType, "BUSINESS");
  assert.equal(result.intentType, "QUOTE_REQUEST");
});

test("classifies explicit consumer demand", () => {
  const result = classifyDemand({ summary: "Looking for a laptop for my home and personal use." });
  assert.equal(result.demandType, "CONSUMER");
  assert.equal(result.intentType, "SERVICE_REQUEST");
});

test("leaves ambiguous and conflicting demand unknown", () => {
  assert.equal(classifyDemand({ summary: "Need a website." }).demandType, "UNKNOWN");
  assert.equal(classifyDemand({ summary: "Our business needs this for my home." }).demandType, "UNKNOWN");
});

test("recognizes procurement before generic quote language", () => {
  const result = classifyDemand({ summary: "Our company published an RFP and requests quotations." });
  assert.equal(result.intentType, "PROCUREMENT");
});

test("normalizes Unicode text consistently", () => {
  assert.equal(normalizeOpportunityText("  Café—WEBSITE  "), "café website");
});

test("distinguishes first-party, user-provided and linked public evidence", () => {
  assert.equal(assessEvidence({ evidenceKind: "INBOUND_EVENT" }).quality, "FIRST_PARTY_INBOUND");
  assert.equal(assessEvidence({ evidenceKind: "USER_PROVIDED" }).quality, "USER_PROVIDED_UNVERIFIED");
  assert.equal(assessEvidence({ evidenceKind: "PUBLIC_SOURCE", sourceUrl: "https://example.org/request" }).quality, "LINKED_PUBLIC_SOURCE_UNVERIFIED");
  assert.equal(assessEvidence({ evidenceKind: "PUBLIC_SOURCE" }).quality, "PUBLIC_SOURCE_WITHOUT_LINK");\n  assert.equal(assessEvidence({ evidenceKind: "SYNTHETIC_DEMO" }).quality, "SYNTHETIC_DEMO");
});

test("scores deterministically with a fixed clock and explains every component", () => {
  const input = {
    summary: "Our business is looking for a website agency and needs a quote for a new booking website.",
    sourceReference: "request-42",
    evidenceKind: "PUBLIC_SOURCE",
    sourceUrl: "https://example.org/request",
    publishedAt: "2026-12-16T12:00:00.000Z",
  };
  const first = scoreOpportunity(input, { now: "2026-12-17T12:00:00.000Z" });
  const second = scoreOpportunity(input, { now: "2026-12-17T12:00:00.000Z" });
  assert.deepEqual(first, second);
  assert.ok(first.score >= 0 && first.score <= 100);
  assert.equal(first.demandType, "BUSINESS");
  assert.equal(first.scoreBreakdown.reduce((sum, part) => sum + part.weight, 0), 100);
  assert.equal(first.scoreBreakdown.length, 5);
});

test("unknown publication time does not receive a fresh-recency score", () => {
  const result = scoreOpportunity({ summary: "Need a quote for our business.", evidenceKind: "USER_PROVIDED" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.equal(result.scoreBreakdown.find((part) => part.key === "recency").value, 0.2);
});

test("future publication timestamps are treated as invalid", () => {
  const result = scoreOpportunity({ summary: "Need a quote for our business.", publishedAt: "2027-01-01T00:00:00.000Z" }, { now: "2026-12-17T12:00:00.000Z" });
  assert.equal(result.scoreBreakdown.find((part) => part.key === "recency").value, 0.1);
});

test("builds normalized identity keys without inventing identity", () => {
  assert.deepEqual(buildOpportunityIdentityKeys({ email: " USER@Example.COM ", phone: "+1 (415) 555-0100", sourceId: "feed-1", sourceReference: " RFQ-42 " }), [
    "email:user@example.com",
    "phone:14155550100",
    "source:feed-1:rfq 42",
  ]);
  assert.deepEqual(buildOpportunityIdentityKeys({}), []);
});

test("detects shared email or phone but scopes source references to their source", () => {
  const existing = [{ email: "buyer@example.com", sourceId: "feed-a", sourceReference: "42" }];
  assert.equal(findPotentialDuplicate({ email: "BUYER@example.com" }, existing).duplicate, true);
  assert.equal(findPotentialDuplicate({ sourceId: "feed-b", sourceReference: "42" }, existing).duplicate, false);
  assert.equal(findPotentialDuplicate({ sourceId: "feed-a", sourceReference: "42" }, existing).duplicate, true);
});

test("does not claim a phone number grants contact permission", () => {
  const result = scoreOpportunity({ phone: "+1 415 555 0100", summary: "Looking for a service for my home." });
  assert.ok(result.limitations.some((item) => item.includes("permission to contact")));
});
