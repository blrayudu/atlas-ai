import assert from "node:assert/strict";
import test from "node:test";
import { canTransitionLeadStage, buildLeadFromOpportunity, isDuplicateConversion, leadDedupeKey } from "../../lib/leads/pipeline.mjs";
test("stage transitions: forward/backward ok, terminal needs reopen", () => {
  assert.equal(canTransitionLeadStage("NEW","QUALIFIED"), true);
  assert.equal(canTransitionLeadStage("HOT","QUALIFYING"), true);
  assert.equal(canTransitionLeadStage("CONVERTED","NEW"), false);
  assert.equal(canTransitionLeadStage("LOST","NEW",{reopen:true}), true);
  assert.equal(canTransitionLeadStage("NEW","BOGUS"), false);
});
test("conversion preserves evidence and contact route, invents nothing", () => {
  const lead = buildLeadFromOpportunity({ id:"o1", businessId:"b1", name:"Acme", email:null, phone:null,
    sourceUrl:"https://example.com/job", summary:"Need editor", serviceIntent:"Video editing",
    score:82, status:"HOT", evidence:[{label:"listing"}], contactability:"UNKNOWN" }, "b1");
  assert.equal(lead.status,"HOT"); assert.equal(lead.contact_route,"https://example.com/job");
  assert.equal(lead.email,null); assert.deepEqual(lead.evidence,[{label:"listing"}]);
  assert.equal(lead.opportunity_id,"o1");
});
test("conversion rejects other tenant and dedupe detects same opportunity", () => {
  assert.throws(()=>buildLeadFromOpportunity({id:"o1",businessId:"b2"},"b1"),/FORBIDDEN/);
  assert.equal(isDuplicateConversion({business_id:"b1",opportunity_id:"o1"},"b1","o1"),true);
  assert.equal(isDuplicateConversion({business_id:"b1",opportunity_id:"o2"},"b1","o1"),false);
  assert.equal(leadDedupeKey("b1",""),null);
});
