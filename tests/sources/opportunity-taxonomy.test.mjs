import assert from "node:assert/strict";
import test from "node:test";
import { classifyOpportunityKind } from "../../lib/opportunities/taxonomy.mjs";

test("classifies public procurement requirements before generic project language", () => {
  assert.equal(
    classifyOpportunityKind({ title: "RFP for website redesign project" }).kind,
    "PROCUREMENT_TENDER",
  );
});

test("classifies supplier and distribution requests", () => {
  assert.equal(classifyOpportunityKind({ summary: "We are seeking a regional supplier." }).kind, "SUPPLIER_REQUEST");
  assert.equal(classifyOpportunityKind({ summary: "Appoint a distributor for our products." }).kind, "DISTRIBUTION_PARTNERSHIP");
});

test("classifies outsourcing and partnership requirements", () => {
  assert.equal(classifyOpportunityKind({ summary: "We need to outsource our software support." }).kind, "OUTSOURCING_NEED");
  assert.equal(classifyOpportunityKind({ summary: "Seeking a strategic partner for a joint venture." }).kind, "BUSINESS_PARTNERSHIP");
});

test("treats expansion as a signal, not a confirmed buying requirement", () => {
  const result = classifyOpportunityKind({ summary: "The company is expanding into a new market." });
  assert.equal(result.kind, "EXPANSION_SIGNAL");
  assert.match(result.reason, /explicit wording/i);
});

test("does not invent a category from vague text", () => {
  assert.equal(classifyOpportunityKind({ summary: "We are growing." }).kind, "UNKNOWN");
  assert.equal(classifyOpportunityKind({}).kind, "UNKNOWN");
});
