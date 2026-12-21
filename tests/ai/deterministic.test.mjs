import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveAIProviderKind,
  runDeterministicReceptionist,
} from "../../lib/ai/deterministic.mjs";

const business = {
  businessName: "Lokesh Edits",
  location: "Hyderabad, India",
  hours: { monday: "9 AM – 7 PM", sunday: "Closed" },
  qualificationServices: ["Video editing", "Motion graphics", "Lyrical music videos"],
};

test("deterministic is the default with no API key", () => {
  assert.equal(resolveAIProviderKind({}), "deterministic");
  assert.equal(resolveAIProviderKind({ ATLAS_AI_PROVIDER: "gemini" }), "deterministic");
});

test("gemini only when a key is present, and can be forced off", () => {
  assert.equal(resolveAIProviderKind({ GEMINI_API_KEY: "x" }), "gemini");
  assert.equal(
    resolveAIProviderKind({ GEMINI_API_KEY: "x", ATLAS_AI_PROVIDER: "deterministic" }),
    "deterministic",
  );
});

test("extracts service, name, contact and time across a conversation", () => {
  let result = runDeterministicReceptionist({
    message: "Hi, I need video editing for a reel",
    business,
  });
  assert.equal(result.lead.service, "Video editing");
  assert.match(result.reply, /name/i);

  result = runDeterministicReceptionist({
    message: "I am Priya",
    lead: result.lead,
    business,
  });
  assert.equal(result.lead.name, "Priya");
  assert.match(result.reply, /phone|email/i);

  result = runDeterministicReceptionist({
    message: "priya@example.com, tomorrow morning",
    lead: result.lead,
    business,
  });
  assert.equal(result.lead.contact, "priya@example.com");
  assert.equal(result.readyToCapture, true);
  assert.match(result.reply, /confirm/i);
});

test("never invents a price", () => {
  const result = runDeterministicReceptionist({
    message: "How much does motion graphics cost?",
    business,
  });
  assert.doesNotMatch(result.reply, /₹|\$|rs\.?\s?\d/i);
  assert.match(result.reply, /confirm/i);
});

test("answers hours and location only from supplied business facts", () => {
  const hours = runDeterministicReceptionist({ message: "What are your hours?", business });
  assert.match(hours.reply, /9 AM/);

  const noFacts = runDeterministicReceptionist({
    message: "Where are you located?",
    business: { businessName: "Lokesh Edits" },
  });
  assert.match(noFacts.reply, /don't have a confirmed address/i);
});

test("works with no business settings at all", () => {
  const result = runDeterministicReceptionist({ message: "Hello" });
  assert.ok(result.reply.length > 0);
  assert.equal(result.readyToCapture, false);
});
