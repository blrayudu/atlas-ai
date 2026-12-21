import assert from "node:assert/strict";
import test from "node:test";
import { generateOutreachDraft, validateDraftEdit } from "../../lib/outreach/draft.mjs";
test("draft uses only supplied facts, no invented price/results", () => {
  const d = generateOutreachDraft({ profile:{ summary:"Video editor for music videos.", offerings:["Lyrical videos"], portfolioUrls:["https://example.com/work"] },
    lead:{ name:"Acme", service:"Video editing" }, opportunity:{ summary:"Need a lyrical video", sourceUrl:"https://example.com/job" }, tone:"FRIENDLY" });
  assert.match(d.body,/Acme/); assert.match(d.body,/Lyrical videos/); assert.match(d.body,/example\.com\/work/);
  assert.doesNotMatch(d.body,/₹|\$|guarantee|million views|years of experience/i);
  assert.equal(d.autoSend,false); assert.equal(d.requiresApproval,true); assert.equal(d.status,"DRAFT");
});
test("missing facts stay placeholders, nothing fabricated", () => {
  const d = generateOutreachDraft({});
  assert.match(d.body,/\[Your name\]/); assert.doesNotMatch(d.body,/portfolio|Relevant services/);
  assert.equal(d.factsUsed.senderName,false);
});
test("tones differ and edit validation rejects empty", () => {
  assert.notEqual(generateOutreachDraft({tone:"DIRECT"}).body, generateOutreachDraft({tone:"FRIENDLY"}).body);
  assert.equal(generateOutreachDraft({tone:"BOGUS"}).tone,"PROFESSIONAL");
  assert.equal(validateDraftEdit("  ").ok,false); assert.equal(validateDraftEdit("hi").ok,true);
});
